import { FlowButton } from '../FlowButton';
import React, { useEffect, useState } from 'react';
import { pickPhotos } from '@ongarage/shared';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { claimBlockers, claimSplit, Colors, eligibilityOf, FONTS, getThemeMode, GUARANTEE, PhotoStrip, themedStyles } from '@ongarage/shared';
import { useWorkshops, type OwnerWorkshop } from '../../context/WorkshopContext';
import { money } from '../../utils/format';
import { Sheet } from '../Sheet';

const CHECKS: { key: 'protectedJob' | 'closedWithCode' | 'documented' | 'withinWarranty'; label: string }[] = [
  { key: 'protectedJob', label: 'ප්‍රිමියර් ගරාජයක ආරක්ෂිත රැකියාවක්' },
  { key: 'closedWithCode', label: 'ඔබගේ QR / කේතයෙන් අවසන් කළා' },
  { key: 'documented', label: 'පැමිණීමේ සහ භාරදීමේ ඡායාරූප ඇත' },
  { key: 'withinWarranty', label: 'වගකීම් කාලය තුළ' },
];

/**
 * OnGarage Guarantee: when a protected job's fault comes back and the garage can't put it
 * right, OnGarage pays (capped) after the garage has had its say. Not insurance.
 */
export const GuaranteeSheet: React.FC<{ workshop: OwnerWorkshop | null; onClose: () => void }> = ({ workshop, onClose }) => {
  const { claimGuarantee } = useWorkshops();
  const [shown, setShown] = useState(workshop);
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);

  useEffect(() => {
    if (!workshop) return;
    setShown(workshop);
    setReason('');
    setAmount('');
    setPhotos([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workshop?.id]);

  const w = workshop ?? shown;
  if (!w) return null;
  const e = eligibilityOf(w.progress, Date.now());
  const blockers = claimBlockers(e);
  const value = Number(amount) || 0;
  const split = claimSplit(value);
  const valid = !blockers.length && reason.trim().length >= 10 && value > 0;

  return (
    <Sheet
      visible={!!workshop}
      title="OnGarage Guarantee ඉල්ලීම"
      subtitle={`${w.garageName} · ${w.receiptNo ?? ''}`}
      onClose={onClose}
      footer={
        <FlowButton
          label={blockers.length ? 'මෙම රැකියාවට ඉල්ලිය නොහැක' : reason.trim().length < 10 ? 'විස්තරය ලියන්න' : value <= 0 ? 'වියදම ඇතුළත් කරන්න' : 'ඉල්ලීම යවන්න'}
          variant="primary"
          disabled={!valid}
          onPress={() => {
            claimGuarantee(w.id, reason.trim(), value, photos.length ? photos : undefined);
            onClose();
          }}
        />
      }
    >
      {/* The rules, before anything is filled in. */}
      <View style={styles.rules} accessibilityLabel="Guarantee rules">
        <Text style={styles.rule}>එක් ඉල්ලීමකට උපරිම {money(GUARANTEE.capPerClaim)}</Text>
        <Text style={styles.rule}>ගරාජයට පළමුව පිළිතුරු දීමට අවස්ථාව ලැබේ</Text>
        <Text style={styles.rule}>OnGarage කණ්ඩායම ඡායාරූප සහ වාර්තා බලා තීරණය කරයි. මෙය රක්ෂණයක් නොවේ.</Text>
      </View>
      <View style={styles.box}>
        {CHECKS.map((c) => (
          <Text key={c.key} style={[styles.check, { color: e[c.key] ? Colors.successText : Colors.errorText }]}>
            {e[c.key] ? '✓' : '✕'} {c.label}
          </Text>
        ))}
      </View>

      {!!blockers.length && <Text style={styles.sub}>මෙම රැකියාව OnGarage Guarantee සඳහා සුදුසු නැත. ගැටලුව ගරාජයටම වගකීම් ඉල්ලීමක් ලෙස යවන්න.</Text>}
      {!blockers.length && (
        <>
          <Text style={styles.label}>මොකක්ද වුණේ?</Text>
          <TextInput
            style={styles.area}
            value={reason}
            onChangeText={setReason}
            placeholder="ගරාජයට එය නිවැරදි කළ නොහැකි වුණේ ඇයි?"
            placeholderTextColor={Colors.textMuted}
            multiline
            accessibilityLabel="Guarantee reason"
          />
          <Text style={styles.label}>නිවැරදි කිරීමට වියදම (LKR)</Text>
          <TextInput
            style={styles.input}
            value={amount}
            onChangeText={(t) => setAmount(t.replace(/[^0-9]/g, ''))}
            placeholder="වෙනත් ගරාජයක ඇස්තමේන්තුව"
            placeholderTextColor={Colors.textMuted}
            keyboardType="number-pad"
            accessibilityLabel="Guarantee amount"
          />
          <Text style={styles.label}>ඡායාරූප (අවශ්‍ය නැත)</Text>
          <PhotoStrip photos={photos} height={70} onAdd={photos.length < 4 ? () => void pickPhotos(4 - photos.length).then((ph) => ph.length && setPhotos((p) => [...p, ...ph])) : undefined} />
          {value > 0 && (
            <View style={styles.box}>
              <Row label="ගරාජය ගෙවයි (පළමු කොටස)" value={money(split.garagePays)} />
              <Row label="OnGarage Guarantee ගෙවයි" value={money(split.guaranteePays)} strong />
              {split.ownerUncovered > 0 && <Row label="සීමාවෙන් ඔබ්බට (ආවරණය නොවේ)" value={money(split.ownerUncovered)} />}
            </View>
          )}
        </>
      )}
    </Sheet>
  );
};

const Row: React.FC<{ label: string; value: string; strong?: boolean }> = ({ label, value, strong }) => (
  <View style={styles.row}>
    <Text style={[styles.rowLabel, strong && styles.strong]}>{label}</Text>
    <Text style={[styles.rowValue, strong && { color: Colors.success }]}>{value}</Text>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    rules: { padding: 14, borderRadius: 22, backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#f1f1f2', gap: 4 },
    rule: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.textMain, lineHeight: 22 },
    label: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    box: { padding: 14, borderRadius: 22, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.borderColor, gap: 6 },
    check: { fontSize: 14, fontFamily: FONTS.bodySemiBold },
    area: {
      minHeight: 76,
      padding: 14,
      borderRadius: 22,
      backgroundColor: Colors.bgCard,
      borderWidth: 1,
      borderColor: Colors.borderColor,
      color: Colors.textMain,
      fontSize: 14,
      fontFamily: FONTS.bodyRegular,
      textAlignVertical: 'top',
    },
    input: {
      height: 48,
      paddingHorizontal: 16,
      borderRadius: 24,
      backgroundColor: Colors.bgCard,
      borderWidth: 1,
      borderColor: Colors.borderColor,
      color: Colors.textMain,
      fontSize: 14,
      fontFamily: FONTS.bodyMedium,
    },
    row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
    rowLabel: { flex: 1, fontSize: 14, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    rowValue: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    strong: { fontFamily: FONTS.bodyBold, color: Colors.textMain },
    sub: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 20 },
  })
);
