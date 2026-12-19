import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Colors, EmptyState, FONTS, GlassIcon, pageHeaderBlue, softCard, themedStyles } from '@ongarage/shared';
import { HomeHeaderButtons } from '../components/HomeHeaderButtons';
import { useNotice } from '../context/NoticeContext';

type Offer = { id: string; title: string; note: string; on: boolean };

// NOT SAVED YET: the garage context has no offers state or setter, so these three start from the mock-up and their
// switches live only in this screen. Replace with the context's offers (and its setter) once the backend or context has them.
const INITIAL_OFFERS: Offer[] = [
  { id: 'first-service', title: 'පළමු සේවාවට 10% වට්ටම', note: 'නව ගනුදෙනුකරුවන්ට', on: true },
  { id: 'weekend-wash', title: 'සතියේ අන්තයේ Wash නොමිලේ', note: 'Full service සමඟ', on: false },
  { id: 'ac-check', title: 'A/C පරීක්ෂාව රු. 500', note: 'මාර්තු මාසය', on: true },
];

/**
 * Offers and packages: the garage's discounts (switches) and its packages. The app has no packages data yet, so the
 * packages section shows an empty state. The "new offer" action is dimmed until offers can be created.
 */
export const OffersScreen: React.FC = () => {
  const { notify } = useNotice();
  const [offers, setOffers] = useState<Offer[]>(INITIAL_OFFERS);
  const packages: { id: string; name: string; price: string }[] = [];

  const toggle = (id: string, on: boolean) => setOffers((prev) => prev.map((o) => (o.id === id ? { ...o, on } : o)));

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
          {offers.map((o) => (
            <Pressable
              key={o.id}
              style={styles.card}
              onPress={() => toggle(o.id, !o.on)}
              accessibilityRole="switch"
              accessibilityState={{ checked: o.on }}
              accessibilityLabel={`Offer ${o.title}`}
            >
              <GlassIcon emoji="🎁" small />
              <View style={styles.flex1}>
                <Text style={styles.cardTitle}>{o.title}</Text>
                <Text style={styles.cardSub}>{o.note}</Text>
              </View>
              <Switch
                value={o.on}
                onValueChange={(v) => toggle(o.id, v)}
                trackColor={{ false: Colors.subtleBorder, true: Colors.success }}
                accessibilityLabel={`Switch ${o.title}`}
              />
            </Pressable>
          ))}
        </View>

        <Text style={styles.section}>පැකේජ</Text>
        {packages.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState icon="📦" title="පැකේජ තවම නැත" text="සේවා එකතු කර පැකේජයක් සාදන විට මෙහි පෙන්වයි." />
          </View>
        ) : (
          <View style={styles.list}>
            {packages.map((p) => (
              <View key={p.id} style={styles.card}>
                <View style={styles.flex1}>
                  <Text style={styles.cardTitle}>{p.name}</Text>
                  <Text style={styles.cardSub}>{p.price}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Dimmed until offers can be created; it still tells the owner it is coming. */}
        <Pressable
          style={styles.newBtn}
          onPress={() => notify({ icon: '🎁', title: 'නව දීමනා', body: 'නව දීමනා සෑදීම ඉක්මනින් එනවා', tone: 'primary' })}
          accessibilityRole="button"
          accessibilityLabel="New offer, coming soon"
        >
          <Text style={styles.newText}>නව දීමනාවක් — ඉක්මනින්</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1, backgroundColor: Colors.bgBody },
    band: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20, backgroundColor: pageHeaderBlue().from },
    title: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: '#ffffff', marginTop: 8 },
    sub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#ffffff', opacity: 0.85 },
    body: { padding: 16, paddingBottom: 32, gap: 12 },
    section: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.titleBold, color: Colors.textMain, marginTop: 4 },
    list: { gap: 12 },
    card: { ...softCard(), flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 16, minHeight: 44 },
    flex1: { flex: 1 },
    cardTitle: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    cardSub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    emptyWrap: { ...softCard(), borderRadius: 16, overflow: 'hidden' },
    newBtn: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: Colors.primary, opacity: 0.4, marginTop: 8 },
    newText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#ffffff' },
  })
);
