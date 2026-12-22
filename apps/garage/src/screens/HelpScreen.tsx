import React, { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, FONTS, Icon, softCard, softFill, themedStyles } from '@ongarage/shared';
import { PageBand } from '../components/PageBand';
import { useChat } from '../context/ChatContext';

// Support line: PLACEHOLDER until OnGarage staff confirm the real number (owner to supply).
const SUPPORT_PHONE = '+94 11 000 0000';

type Faq = { id: string; q: string; a: string };

// Static help content for the garage owner. Answers stay general: the exact rules live in docs/marketplace.md.
const FAQ: Faq[] = [
  {
    id: 'sos',
    q: 'SOS ඉල්ලීම් වැඩ කරන්නේ කොහොමද?',
    a: 'SOS තිරයේ ඔබේ ආසන්නයේ වාහන හිමියන්ගේ ඉල්ලීම් පෙනේ. ඉල්ලීමක් තෝරා ගත් පසු, OnGarage අනුමත කළ ගමන් ගාස්තු අනුව ඔබට යාමට හැකිය. ස්ථානයට ගොස් වාහනය පරීක්ෂා කරන්න.',
  },
  {
    id: 'pay',
    q: 'ගෙවීම් සහ පසු ශේෂ වැඩ කරන්නේ කොහොමද?',
    a: 'වැඩ අවසන් වූ පසු ගනුදෙනුකරු ගාස්තුව ගෙවයි. ගෙවීමක් ප්‍රමාද වුවහොත් මුල් පිටුවේ ගෙවීම් සැමරීම් පෙනේ. ප්‍රමාද ශේෂ පියවන තෙක් නව වැඩ ලබා ගැනීම සීමා විය හැකිය.',
  },
  {
    id: 'estimate',
    q: 'ඇස්තමේන්තුව අනුමත කරන්නේ කෙසේද?',
    a: 'වාහනය පරීක්ෂා කර කොටස් සහ ශ්‍රම ගාස්තු ඇතුළත් ඇස්තමේන්තුවක් සාදා ගනුදෙනුකරුට යවන්න. ගනුදෙනුකරු අනුමත කළ පසු වැඩ ඉදිරියට යයි. වැඩ අතරේ නව කොටසක් අවශ්‍ය නම්, ගනුදෙනුකරුට දැනුම් දී නව ඇස්තමේන්තුවක් යවන්න.',
  },
  {
    id: 'mart',
    q: 'OnMart ඇණවුම් වැඩ කරන්නේ කොහොමද?',
    a: 'OnMart හි කොටස් ඇණවුම් ගනුදෙනුකරුගේ වැඩ සමඟ සම්බන්ධ වේ. ඇණවුම් තත්ත්වය OnMart තුළ ඇණවුම් කොටසේ බලන්න. කොටස් ලැබුණු පසු වැඩ ආරම්භ කරන්න.',
  },
  {
    id: 'home',
    q: 'මුල් පිටුවේ පිරිසැලසුම වෙනස් කරන්නේ කෙසේද?',
    a: 'මෙනුවේ (≡) බොත්තම ඔබා, මුල් පිටුවේ පෙනුම තෝරන්න. ඔබට අවශ්‍ය කොටස් පෙන්වීමට හෝ සැඟවීමට හැකිය.',
  },
  {
    id: 'support',
    q: 'සහාය කණ්ඩායම අමතන්නේ කෙසේද?',
    a: 'මෙම තිරයේ "පණිවිඩ යවන්න" භාවිත කර OnGarage සහාය වෙත පණිවිඩයක් යවන්න. දුරකථන සහාය ඉක්මනින් ලබා දේ. සහාය වේලාව: සතියේ දවස් 7ම 8:00 – 20:00.',
  },
];

/** Help: a searchable FAQ (accordion), a message to support through the chat inbox, and the support phone line. */
export const HelpScreen: React.FC = () => {
  const { openInbox } = useChat();
  const [query, setQuery] = useState('');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () => (q ? FAQ.filter((f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)) : FAQ),
    [q]
  );

  const toggle = (id: string) => setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <View style={styles.flex1}>
      <PageBand title="උපකාරක සේවා" />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.search}>
          <Icon name="search" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="ප්‍රශ්නයක් සොයන්න"
            placeholderTextColor={Colors.textMuted}
            accessibilityLabel="Search help questions"
            returnKeyType="search"
          />
        </View>

        <Text style={styles.section}>නිතර අසන ප්‍රශ්න</Text>
        <View style={styles.card}>
          {shown.length === 0 ? (
            <Text style={styles.empty}>ගැළපෙන ප්‍රශ්න නැත.</Text>
          ) : (
            shown.map((f, i) => {
              const open = !!openIds[f.id];
              return (
                <View key={f.id} style={[i > 0 && styles.divider]}>
                  <Pressable
                    style={({ pressed }) => [styles.faqHead, pressed && styles.pressed]}
                    onPress={() => toggle(f.id)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    accessibilityLabel={`FAQ: ${f.id}`}
                  >
                    <Text style={styles.faqQ}>{f.q}</Text>
                    <Text style={styles.chev}>{open ? '▴' : '▾'}</Text>
                  </Pressable>
                  {open && <Text style={styles.faqA}>{f.a}</Text>}
                </View>
              );
            })
          )}
        </View>

        <Text style={styles.section}>OnGarage සහාය</Text>
        <View style={[styles.card, styles.support]}>
          <View style={styles.disc}><Text style={styles.discText}>🎧</Text></View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>OnGarage සහාය කණ්ඩායම</Text>
            <Text style={styles.rowSub}>සතියේ දවස් 7ම 8:00 – 20:00</Text>
            <Text style={styles.rowSub}>{SUPPORT_PHONE}</Text>
          </View>
          <Pressable style={styles.callBtn} onPress={() => Linking.openURL(`tel:${SUPPORT_PHONE.replace(/\s/g, '')}`)} accessibilityRole="button" accessibilityLabel="Call OnGarage support">
            <Text style={styles.callText}>📞 ඇමතුම</Text>
          </Pressable>
        </View>
        <Text style={styles.section}>පණිවිඩ</Text>
        <View style={styles.card}>
          <Pressable
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            onPress={openInbox}
            accessibilityRole="button"
            accessibilityLabel="Send a message to support"
          >
            <View style={styles.disc}><Text style={styles.discText}>💬</Text></View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>පණිවිඩ යවන්න</Text>
              <Text style={styles.rowSub}>OnGarage සහාය වෙත චැට් මගින්</Text>
            </View>
            <Text style={styles.chev}>›</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1, backgroundColor: Colors.bgBody },
    body: { padding: 16, paddingBottom: 32, gap: 8 },
    search: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 16,
      borderRadius: 22,
      backgroundColor: softFill(),
    },
    searchInput: { flex: 1, minHeight: 44, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    section: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, marginTop: 16, marginLeft: 4 },
    card: { ...softCard(), borderRadius: 16, overflow: 'hidden' },
    divider: { borderTopWidth: 1, borderTopColor: Colors.borderColor },
    faqHead: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
    faqQ: { flex: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    faqA: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, paddingHorizontal: 16, paddingBottom: 16 },
    empty: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, padding: 16 },
    row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
    support: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, flexWrap: 'wrap' },
    callBtn: { height: 44, minWidth: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: Colors.success, alignItems: 'center', justifyContent: 'center' },
    callText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    pressed: { opacity: 0.85 },
    disc: { width: 44, height: 44, borderRadius: 22, backgroundColor: softFill(), alignItems: 'center', justifyContent: 'center' },
    discText: { fontSize: 17, lineHeight: 24 },
    rowText: { flex: 1 },
    rowTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    rowSub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    chev: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMuted, minWidth: 16, textAlign: 'center' },
  })
);
