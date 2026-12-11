import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BusinessTag, Colors, FONTS, themedStyles, type BusinessKind } from '@ongarage/shared';
import { businessMeaning } from '@ongarage/shared';

/**
 * Under a business's name on its profile: what kind it is (the tag), for a parts shop one line on what that means, and, for a garage that also sells
 * parts, one link to its other side ("see its parts shop" on the garage, "book a repair" on the shop). One business, two storefronts.
 */
export const BusinessBlock: React.FC<{ kind: BusinessKind; /** Label and action of the link to the other storefront, when there is one. */ other?: { label: string; onPress: () => void } }> = ({ kind, other }) => (
  <View style={styles.box}>
    {/* In its own box: the tag aligns itself to the top, which would leave it above the link. */}
    <View>
      <BusinessTag kind={kind} size="md" />
    </View>
    {/* A garage's tag says enough (with or without parts); only a parts shop says it does no repairs. */}
    {kind === 'parts-shop' && <Text style={styles.meaning}>{businessMeaning(kind)}</Text>}
    {!!other && (
      <Pressable style={({ pressed }) => [styles.link, pressed && styles.pressed]} onPress={other.onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={other.label}>
        <Text style={styles.linkText}>{other.label} ›</Text>
      </Pressable>
    )}
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    // The tag and the link share one line; a parts shop's sentence takes a line of its own between them.
    box: { marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4 },
    meaning: { width: '100%', fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    link: { minHeight: 44, justifyContent: 'center' },
    linkText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    pressed: { opacity: 0.7 },
  })
);
