import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { FONTS, OnChatPill, themedStyles } from '@ongarage/shared';

/**
 * Home's floating OnChat on an SOS job, opening this job's chat. As on Home it slides half off the right edge while `tucked`
 * (the page is moving or has more below), and its count moves to the corner that stays in sight.
 */
export const SosFloatingChat: React.FC<{ tucked: boolean; unread: number; label: string; onPress: () => void }> = ({ tucked, unread, label, onPress }) => {
  const tuck = useRef(new Animated.Value(tucked ? 1 : 0)).current;
  const width = useRef(96);
  useEffect(() => {
    Animated.timing(tuck, { toValue: tucked ? 1 : 0, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [tucked, tuck]);
  return (
    <Animated.View style={[styles.float, { transform: [{ translateX: tuck.interpolate({ inputRange: [0, 1], outputRange: [0, width.current / 2 + 16] }) }] }]} pointerEvents="box-none">
      <View onLayout={(e) => (width.current = e.nativeEvent.layout.width)}>
        <OnChatPill onPress={onPress} count={unread} label={label} />
      </View>
      {unread > 0 && (
        <Animated.View style={[styles.count, { opacity: tuck }]} pointerEvents="none">
          <Text style={styles.countText}>{unread > 9 ? '9+' : unread}</Text>
        </Animated.View>
      )}
    </Animated.View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    float: { position: 'absolute', right: 16, bottom: 12 },
    count: { position: 'absolute', left: -6, top: -6, minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffed2f', borderWidth: 1.5, borderColor: '#003089' },
    countText: { fontSize: 9, fontFamily: FONTS.bodyBold, color: '#003089' },
  })
);
