import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { BusinessTag, businessKindOfShop, businessMeaning, Colors, FONTS, softShadow, softEdge, themedStyles } from '@ongarage/shared';
import { useShop } from '../context/ShopContext';

export const ShopProfileHero: React.FC<{ onOpenCard: () => void }> = ({ onOpenCard }) => {
  const { profile, rating, notify } = useShop();
  const kind = businessKindOfShop(profile);
  // A business that is also a garage runs its repair side in the OnGarage Garage app (the same login); this opens it.
  const openGarage = () => Linking.openURL('ongaragegarage://').catch(() => notify({ icon: '🔧', title: 'OnGarage Garage යෙදුම නැත', body: 'ගරාජ පැත්ත පාලනය කිරීමට එම යෙදුම ස්ථාපනය කරන්න.', tone: 'danger' }));
  const initials = profile.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
  return (
    <View style={styles.wrap}>
      <Pressable style={styles.top} onPress={onOpenCard} accessibilityLabel="Open shop profile card">
        <View style={styles.avatarWrap}>
          <View style={styles.avatar}>
            <Text style={styles.initials}>{initials}</Text>
          </View>
        </View>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {profile.name}
          </Text>
          <Text style={styles.arrow}>›</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.rating}>★ {rating.average}</Text>
        </View>
        <Text style={styles.address} numberOfLines={1}>
          📍 {profile.address}
        </Text>
      </Pressable>
      {/* What kind of business this is, as owners see it in OnMart, and what that means. */}
      <View style={styles.kind}>
        <BusinessTag kind={kind} size="md" />
        <Text style={styles.kindText}>{businessMeaning(kind)}</Text>
        {!!profile.garageId && (
          <Pressable style={styles.kindLink} onPress={openGarage} hitSlop={6} accessibilityRole="button" accessibilityLabel="Open the garage app">
            <Text style={styles.kindLinkText}>ගරාජ පැත්ත — OnGarage Garage යෙදුම ›</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { alignItems: 'center', gap: 12, paddingTop: 6 },
    top: { alignItems: 'center', gap: 6, width: '100%' },
    avatarWrap: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center' },
    avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: Colors.bgCard, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: softEdge(), ...softShadow() },
    initials: { fontSize: 22, fontWeight: '900', color: Colors.primary, letterSpacing: 0.5 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '92%' },
    name: { fontSize: 20, fontFamily: FONTS.titleBold, color: Colors.textMain, flexShrink: 1 },
    arrow: { fontSize: 22, color: Colors.textMuted },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    rating: { fontSize: 13, fontFamily: FONTS.titleBold, color: Colors.warning },
    kind: { alignItems: 'center', gap: 6, paddingHorizontal: 20 },
    kindText: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
    kindLink: { minHeight: 36, justifyContent: 'center' },
    kindLinkText: { fontSize: 13.5, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    address: { fontSize: 11.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, maxWidth: '92%' },
  })
);
