import React, { useState } from 'react';
import { Linking, Platform, StyleSheet, Text, View, type TextProps } from 'react-native';
import { MART_SHOPS, martShop, type Garage } from '@ongarage/shared';
import { MOCK_GARAGES } from '../constants/mockData';
import { openShopFor } from '../utils/martBridge';
import { GarageReviewsSheet } from './GarageReviewsSheet';
import { ShopSheet } from './mart/ShopSheet';

type Props = TextProps & {
  /** The garage behind the name: the garage itself, or its id or name. */
  garage?: Garage | string;
  /** The parts shop behind the name: its id or name. */
  shop?: string;
};

/**
 * A garage's or shop's name as a heading: tapping it opens that profile, the same everywhere. It takes the place of the
 * `Text` that showed the name, so the layout does not change; a business with no profile stays plain text.
 */
export const ProfileName: React.FC<Props> = ({ garage, shop, onPress, children, ...text }) => {
  const [open, setOpen] = useState(false);
  const found = typeof garage === 'string' ? MOCK_GARAGES.find((g) => g.id === garage || g.name === garage) : garage;
  const listing = shop ? martShop(shop) ?? martShop(MART_SHOPS.find((s) => s.name === shop)?.id ?? '') : undefined;
  const known = !!(found || listing);
  const close = () => setOpen(false);
  return (
    <>
      <Text
        {...text}
        onPress={onPress ?? (known ? () => setOpen(true) : undefined)}
        accessibilityRole={known || onPress ? 'button' : undefined}
        accessibilityLabel={known || onPress ? `Profile of ${found?.name ?? listing?.name}` : undefined}
      >
        {children}
      </Text>
      {open && (
        // The profile sits inside the card that was tapped: its touches must not reach that card.
        <View style={styles.hold} onStartShouldSetResponder={() => true} {...(Platform.OS === 'web' ? ({ onClick: (e: { stopPropagation: () => void }) => e.stopPropagation() } as object) : null)}>
          {found ? (
            <GarageReviewsSheet garage={found} onClose={close} onCall={found.phone ? () => Linking.openURL(`tel:${found.phone.replace(/\s/g, '')}`) : undefined} />
          ) : listing ? (
            <ShopSheet shop={listing} onClose={close} onAsk={() => { close(); openShopFor(listing.id, true); }} />
          ) : null}
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({ hold: { position: 'absolute' } });
