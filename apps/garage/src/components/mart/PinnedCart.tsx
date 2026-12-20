import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { cartLeftMin, Colors, FONTS, money, Sheet, themedStyles } from '@ongarage/shared';
import { useMart } from '../../context/MartContext';
import { pageBg } from '../../utils/material';
import { CartPanel } from './CartSheet';
import { MART_FOREST, MART_PANEL } from './martPalette';

/**
 * OnMart's cart: one bar above the bottom tabs while anything waits in it, however far the page is scrolled (the hour's timer runs on every tab).
 * The sheet it opens stays mounted with the bar hidden, so confirming the last shop does not close the chat that opens over it.
 * `bottomInset` is the height of the bottom tabs lying over the screen.
 */
export const PinnedCart: React.FC<{ open: boolean; onOpen: () => void; onClose: () => void; bottomInset?: number }> = ({ open, onOpen, onClose, bottomInset = 0 }) => {
  const { cart, offers, enquiries } = useMart();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, [cart]);

  // One shop per part: picking another shop replaces the earlier one, and the bar says so for a few seconds.
  const [swapped, setSwapped] = useState('');
  const before = useRef(cart);
  useEffect(() => {
    let text = '';
    for (const line of cart) {
      const old = before.current.find((l) => l.enquiryId === line.enquiryId);
      if (old && old.shopId !== line.shopId) text = 'Shop එක මාරු\u00a0කළා';
    }
    before.current = cart;
    if (text) setSwapped(text);
  }, [cart]);
  useEffect(() => {
    if (!swapped) return;
    const t = setTimeout(() => setSwapped(''), 5000);
    return () => clearTimeout(t);
  }, [swapped]);

  const total = cart.reduce((t, l) => t + (offers.find((o) => o.id === l.offerId)?.total ?? 0), 0);
  const left = cart.length ? Math.min(...cart.map((l) => cartLeftMin(l.addedAt, now))) : 0;

  return (
    <>
      {cart.length > 0 && (
        <View style={[styles.dock, { marginBottom: bottomInset }]}>
          <Pressable style={styles.bar} onPress={onOpen} accessibilityRole="button" accessibilityLabel="Open the cart">
            <View style={styles.flex1}>
              <Text style={styles.title} numberOfLines={1}>
                {total ? money(total) : 'කවුන්ටරයේදී'} · කොටස් {cart.length}
              </Text>
              <Text style={styles.sub} numberOfLines={2} accessibilityLiveRegion="polite">
                {swapped || `⏳\u00a0මිනි.\u00a0${left} · වෙන්\u00a0කර\u00a0නැත`}
              </Text>
            </View>
            <View style={styles.go}>
              <Text style={styles.goText}>{'තහවුරු කරන්න ›'}</Text>
            </View>
          </Pressable>
        </View>
      )}
      <Sheet visible={open} title="Cart" onClose={onClose}>
        <CartPanel items={enquiries.filter((m) => cart.some((l) => l.enquiryId === m.enquiry.id))} />
      </Sheet>
    </>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    dock: { paddingHorizontal: 8, paddingTop: 6, paddingBottom: 6, backgroundColor: pageBg() },
    bar: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 60, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, backgroundColor: MART_FOREST, borderWidth: 1, borderColor: Colors.subtleBorder },
    flex1: { flex: 1, minWidth: 0 },
    title: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    sub: { fontSize: 12.5, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: MART_PANEL },
    go: { height: 44, paddingHorizontal: 10, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: MART_PANEL },
    goText: { fontSize: 13, fontFamily: FONTS.bodyBold, color: MART_FOREST },
  })
);
