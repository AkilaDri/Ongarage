import React, { useEffect, useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { FONTS, themedStyles } from '@ongarage/shared';

/** One photo of the viewer. Each keeps its own scroll views, so zooming can go into the middle of the photo (where the part usually is). */
const Page: React.FC<{ uri: string; width: number; height: number; big: boolean; onPress: () => void }> = ({ uri, width, height, big, onPress }) => {
  const down = useRef<ScrollView>(null);
  const across = useRef<ScrollView>(null);
  useEffect(() => {
    if (!big) return;
    const id = setTimeout(() => {
      down.current?.scrollTo({ y: height / 2, animated: false });
      across.current?.scrollTo({ x: width / 2, animated: false });
    }, 50);
    return () => clearTimeout(id);
  }, [big, width, height]);
  return (
    <ScrollView ref={down} style={{ width, height }} scrollEnabled={big} showsVerticalScrollIndicator={false}>
      <ScrollView ref={across} horizontal scrollEnabled={big} showsHorizontalScrollIndicator={false}>
        <Pressable onPress={onPress} accessibilityLabel={big ? 'Zoom out' : 'Zoom in'}>
          <Image source={{ uri }} style={{ width: width * (big ? 2 : 1), height: height * (big ? 2 : 1) }} resizeMode="contain" />
        </Pressable>
      </ScrollView>
    </ScrollView>
  );
};

/**
 * A post's photos full screen, to judge a part's condition and fit: swipe (or the arrows) between them,
 * tap a photo to see it twice as large and drag around it, tap again to go back.
 */
export const PhotoViewer: React.FC<{ photos: string[]; title: string; open: boolean; onClose: () => void }> = ({ photos, title, open, onClose }) => {
  const { width, height } = useWindowDimensions();
  const [at, setAt] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const pager = useRef<ScrollView>(null);
  const stage = Math.round(height * 0.72);

  useEffect(() => {
    if (open) {
      setAt(0);
      setZoomed(false);
    }
  }, [open]);

  const go = (i: number) => {
    setZoomed(false);
    setAt(i);
    pager.current?.scrollTo({ x: i * width, animated: true });
  };

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.back}>
        <ScrollView
          ref={pager}
          horizontal
          pagingEnabled
          scrollEnabled={!zoomed}
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={64}
          onScroll={(e) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / width);
            if (i !== at) setAt(i);
          }}
          style={{ flexGrow: 0, height: stage }}
        >
          {photos.map((uri, i) => (
            <Page key={uri + i} uri={uri} width={width} height={stage} big={zoomed && i === at} onPress={() => setZoomed((z) => !z)} />
          ))}
        </ScrollView>
        <Text style={styles.title} numberOfLines={2}>{title}</Text>
        <Text style={styles.hint}>{zoomed ? 'නැවත කුඩා කිරීමට ඔබන්න' : 'විශාල කිරීමට ඡායාරූපය ඔබන්න'}</Text>
        {photos.length > 1 && (
          <View style={styles.nav}>
            <Pressable style={styles.round} onPress={() => go((at + photos.length - 1) % photos.length)} accessibilityLabel="Previous photo">
              <Text style={styles.roundText}>‹</Text>
            </Pressable>
            <Text style={styles.count}>{at + 1}/{photos.length}</Text>
            <Pressable style={styles.round} onPress={() => go((at + 1) % photos.length)} accessibilityLabel="Next photo">
              <Text style={styles.roundText}>›</Text>
            </Pressable>
          </View>
        )}
        <Pressable style={[styles.round, styles.close]} onPress={onClose} accessibilityLabel="Close photo">
          <Text style={styles.roundText}>✕</Text>
        </Pressable>
      </View>
    </Modal>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    // The viewer is always dark, like a photo app.
    back: { flex: 1, backgroundColor: '#000000', justifyContent: 'center' },
    title: { marginTop: 12, paddingHorizontal: 20, textAlign: 'center', fontSize: 15, fontFamily: FONTS.titleBold, color: '#ffffff' },
    hint: { marginTop: 4, textAlign: 'center', fontSize: 12, fontFamily: FONTS.bodyRegular, color: 'rgba(255, 255, 255, 0.7)' },
    nav: { marginTop: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 24 },
    count: { fontSize: 13, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255, 255, 255, 0.18)' },
    roundText: { fontSize: 20, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    close: { position: 'absolute', top: 40, right: 16 },
  })
);
