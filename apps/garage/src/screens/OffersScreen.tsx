import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { ActionButton, Sheet, softFill, Colors, EmptyState, FONTS, GlassIcon, pageHeaderBlue, softCard, themedStyles } from '@ongarage/shared';
import { HomeHeaderButtons } from '../components/HomeHeaderButtons';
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
      <View style={styles.band}>
        <HomeHeaderButtons onLight />
        <Text style={styles.title}>දීමනා සහ පැකේජ</Text>
        <Text style={styles.sub}>වාහන හිමියන්ට පෙනෙන දීමනා සහ සේවා පැකේජ</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.section}>දීමනා</Text>
        <View style={styles.list}>
          {offers.length === 0 && <View style={styles.emptyWrap}><EmptyState icon="🎁" title="දීමනා නැත" text="නව දීමනාවක් සාදන්න." /></View>}
          {offers.map((o) => (
            <Pressable key={o.id} style={styles.card} onPress={() => toggleOffer(o.id, !o.on)} onLongPress={() => removeOffer(o.id)} accessibilityRole="switch" accessibilityState={{ checked: o.on }} accessibilityLabel={`Offer ${o.title}`}>
              <GlassIcon emoji="🎁" small />
              <View style={styles.flex1}>
                <Text style={styles.cardTitle}>{o.title}</Text>
                <Text style={styles.cardSub}>{o.percent}% වට්ටම{o.note ? ` · ${o.note}` : ''}</Text>
              </View>
              <Switch value={o.on} onValueChange={(v) => toggleOffer(o.id, v)} trackColor={{ false: Colors.subtleBorder, true: Colors.success }} accessibilityLabel={`Switch ${o.title}`} />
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
              <Pressable key={p.id} style={styles.card} onPress={() => togglePackage(p.id, !p.on)} onLongPress={() => removePackage(p.id)} accessibilityRole="switch" accessibilityState={{ checked: p.on }} accessibilityLabel={`Package ${p.name}`}>
                <GlassIcon emoji="📦" small />
                <View style={styles.flex1}>
                  <Text style={styles.cardTitle}>{p.name}</Text>
                  <Text style={styles.cardSub}>රු. {p.price.toLocaleString('en-US')}{p.includes.length ? ` · ${p.includes.join(', ')}` : ''}</Text>
                </View>
                <Switch value={p.on} onValueChange={(v) => togglePackage(p.id, v)} trackColor={{ false: Colors.subtleBorder, true: Colors.success }} accessibilityLabel={`Switch ${p.name}`} />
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
    band: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20, backgroundColor: pageHeaderBlue().from },
    title: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: '#ffffff', marginTop: 8 },
    sub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#ffffff', opacity: 0.85 },
    body: { padding: 16, paddingBottom: 32, gap: 12 },
    section: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain, marginTop: 4 },
    list: { gap: 12 },
    card: { ...softCard(), flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 16, minHeight: 44 },
    cardTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    cardSub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    emptyWrap: { ...softCard(), borderRadius: 16, overflow: 'hidden' },
    newBtn: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: Colors.primary, marginTop: 8 },
    newText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#ffffff' },
  })
);
