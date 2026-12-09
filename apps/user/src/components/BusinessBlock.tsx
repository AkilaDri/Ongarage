import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BusinessTag, Colors, FONTS, themedStyles, type BusinessKind } from '@ongarage/shared';
import { businessMeaning } from '@ongarage/shared';

/**
 * Under a business's name on its profile: what kind it is (the tag), what that means for the owner in one line, and, for a garage that also sells
 * parts, one link to its other side ("see its parts shop" on the garage, "book a repair" on the shop). One business, two storefronts.
 */
export const BusinessBlock: React.FC<{ kind: BusinessKind; /** Label and action of the link to the other storefront, when there is one. */ other?: { label: string; onPress: () => void } }> = ({ kind, other }) => (
  <View style={styles.box}>
    <BusinessTag kind={kind} size="md" />
    <Text style={styles.meaning}>{businessMeaning(kind)}</Text>
    {!!other && (
      <Pressable style={({ pressed }) => [styles.link, pressed && styles.pressed]} onPress={other.onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={other.label}>
        <Text style={styles.linkText}>{other.label} ›</Text>
      </Pressable>
    )}
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    box: { marginTop: 10, gap: 6, alignItems: 'flex-start' },
    meaning: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    link: { minHeight: 36, justifyContent: 'center' },
    linkText: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    pressed: { opacity: 0.7 },
  })
);
