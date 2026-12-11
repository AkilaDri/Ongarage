import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, softFill, themedStyles } from '@ongarage/shared';

/** In a private chat between two owners from On Feed, where numbers may be shared: what is lost by dealing outside the app, and the one thing never to do. */
export const FeedChatNote: React.FC = () => (
  <View style={styles.box} accessibilityLabel="Safety note">
    <Text style={styles.text}>🛡️ App එකෙන් පිටත ගනුදෙනුවලට වගකීමක් හෝ OnGarage Guarantee නැත. කොටස නොබලා මුදල් නොයවන්න.</Text>
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    box: { padding: 12, borderRadius: 16, backgroundColor: softFill() },
    text: { fontSize: 12.5, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
  })
);
