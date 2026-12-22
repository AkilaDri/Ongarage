import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { ActionButton, Sheet, softFill, Colors, EmptyState, FONTS, GlassIcon, softCard, themedStyles } from '@ongarage/shared';
import { PageBand } from '../components/PageBand';
import { useGarage } from '../context/GarageContext';

/**
 * Offers and packages the garage publishes. A switched-on offer or package is live at once. Both are kept while the app is open; the owner app does not read them yet.
 */
export const OffersScreen: React.FC = () => {
  const { offers, packages, addOffer, addPackage, toggleOffer, togglePackage, removeOffer, removePackage } = useGarage();
  const [sheet, setSheet] = useState<'offer' | 'package' | null>(null);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [num, setNum] = useState('');
  const close = () => {
    setSheet(null);
    setTitle('');
    setNote('');
    setNum('');
  };
  const ok = title.trim().length > 1 && Number(num) > 0 && (sheet !== 'offer' || Number(num) <= 50);
  const save = () => {
    if (sheet === 'offer') addOffer({ title: title.trim(), note: note.trim(), percent: Number(num) });
    else addPackage({ name: title.trim(), includes: note.split(/[,،]/).map((x) => x.trim()).filter(Boolean), price: Number(num) });
    close();
  };

  return (
    <View style={styles.flex1}>
      <PageBand title="දීමනා සහ පැකේජ" />

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.hint}>වාහන හිමියන්ට පෙනෙන දීමනා සහ සේවා පැකේජ</Text>
        <Text style={styles.section}>දීමනා</Text>
        <View style={styles.list}>
          {offers.length === 0 && <View style={styles.emptyWrap}><EmptyState icon="🎁" title="දීමනා නැත" text="නව දීමනාවක් සාදන්න." /></View>}
          {offers.map((o) => (
            <Pressable key={o.id} style={styles.card} onLongPress={() => removeOffer(o.id)} accessibilityLabel={`Offer ${o.title}`}>
              <GlassIcon emoji="🎁" small />
              <View style={styles.cardBody}>
                <Text style={styles.cardTitle}>{o.title}</Text>
                <Text style={styles.cardSub}>{o.percent}% වට්ටම{o.note ? ` · ${o.note}` : ''}</Text>
              </View>
              <View style={styles.switchBox}><Switch value={o.on} onValueChange={(v) => toggleOffer(o.id, v)} trackColor={{ false: Colors.subtleBorder, true: Colors.success }} thumbColor="#ffffff" accessibilityLabel={`Switch ${o.title}`} /></View>
            </Pressable>
          ))}
        </View>
        <Pressable style={styles.newBtn} onPress={() => setSheet('offer')} accessibilityRole="button" accessibilityLabel="New offer">
          <Text style={styles.newText}>＋ නව දීමනාවක්</Text>
        </Pressable>

        <Text style={styles.section}>පැකේජ</Text>
        {packages.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState icon="📦" title="පැකේජ තවම නැත" text="සේවා කිහිපයක් එක් මිලකට පැකේජයක් ලෙස සාදන්න." />
          </View>
        ) : (
          <View style={styles.list}>
            {packages.map((p) => (
              <Pressable key={p.id} style={styles.card} onLongPress={() => removePackage(p.id)} accessibilityLabel={`Package ${p.name}`}>
                <GlassIcon emoji="📦" small />
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle}>{p.name}</Text>
                  <Text style={styles.cardSub}>රු. {p.price.toLocaleString('en-US')}{p.includes.length ? ` · ${p.includes.join(', ')}` : ''}</Text>
                </View>
                <View style={styles.switchBox}><Switch value={p.on} onValueChange={(v) => togglePackage(p.id, v)} trackColor={{ false: Colors.subtleBorder, true: Colors.success }} thumbColor="#ffffff" accessibilityLabel={`Switch ${p.name}`} />
</View>
              </Pressable>
            ))}
          </View>
        )}
        <Pressable style={styles.newBtn} onPress={() => setSheet('package')} accessibilityRole="button" accessibilityLabel="New package">
          <Text style={styles.newText}>＋ නව පැකේජයක්</Text>
        </Pressable>
        <Text style={styles.hint}>ස්විචය ක්‍රියාත්මක දීමනා සහ පැකේජ වහාම පෙන්වයි. මකා දැමීමට දිගු ස්පර්ශයක් කරන්න.</Text>
      </ScrollView>

      <Sheet
        visible={!!sheet}
        title={sheet === 'offer' ? 'නව දීමනාවක්' : 'නව පැකේජයක්'}
        onClose={close}
        footer={<ActionButton label={sheet === 'offer' ? 'දීමනාව පළ කරන්න' : 'පැකේජය පළ කරන්න'} icon="🚀" variant="success" compact disabled={!ok} onPress={save} />}
      >
        <TextInput style={styles.input} placeholder={sheet === 'offer' ? 'දීමනාවේ නම' : 'පැකේජයේ නම (උදා: Full service)'} placeholderTextColor={Colors.textMuted} value={title} onChangeText={setTitle} accessibilityLabel="Name" />
        <TextInput style={styles.input} placeholder={sheet === 'offer' ? 'සටහන (කා සඳහාද)' : 'ඇතුළත් සේවා (කොමා වලින් වෙන් කරන්න)'} placeholderTextColor={Colors.textMuted} value={note} onChangeText={setNote} accessibilityLabel="Note" />
        <TextInput style={styles.input} placeholder={sheet === 'offer' ? 'වට්ටම % (1–50)' : 'මිල (රු.)'} placeholderTextColor={Colors.textMuted} keyboardType="number-pad" value={num} onChangeText={(t) => setNum(t.replace(/[^0-9]/g, ''))} accessibilityLabel="Amount" />
      </Sheet>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    input: { height: 44, paddingHorizontal: 12, borderRadius: 12, fontSize: 14, fontFamily: FONTS.bodyRegular, color: Colors.textMain, backgroundColor: softFill() },
    hint: { fontSize: 11.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
    flex1: { flex: 1, backgroundColor: Colors.bgBody },
    cardBody: { flex: 1 },
    body: { padding: 16, paddingBottom: 32, gap: 12 },
    section: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain, marginTop: 4 },
    list: { gap: 12 },
    card: { ...softCard(), flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 16, minHeight: 44 },
    cardTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    cardSub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    emptyWrap: { ...softCard(), borderRadius: 16, overflow: 'hidden' },
    switchBox: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    newBtn: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: Colors.primary, marginTop: 8 },
    newText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#ffffff' },
  })
);
