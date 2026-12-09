import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, Text, TextStyle, View } from 'react-native';

const Letter: React.FC<{ ch: string; style: StyleProp<TextStyle> }> = ({ ch, style }) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, stiffness: 260, damping: 14, mass: 0.6, useNativeDriver: true }).start();
  }, [v]);
  return <Animated.Text style={[style, { opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }]}>{ch === ' ' ? ' ' : ch}</Animated.Text>;
};

/**
 * Typed text whose letters pop in one by one. Sinhala and Tamil letters join their neighbours, so a word is never split: any text
 * that is not plain Latin pops in as a whole instead.
 */
export const PopText: React.FC<{ text: string; placeholder: string; style?: StyleProp<TextStyle> }> = ({ text, placeholder, style }) => {
  if (!text) return <Text style={[style, { opacity: 0.45 }]}>{placeholder}</Text>;
  if (/[^\u0000-ɏ]/.test(text)) return <Text style={style} numberOfLines={2}>{text}</Text>;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {Array.from(text).map((ch, i) => <Letter key={i} ch={ch} style={style} />)}
    </View>
  );
};
