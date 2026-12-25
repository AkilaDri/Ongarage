import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, Sheet, softFill, themedStyles } from '@ongarage/shared';
import { useGarage } from '../context/GarageContext';

/** Asked before the garage closes: a holiday stops SOS too; a garage that works SOS at night keeps it. */
export const CloseGarageSheet: React.FC = () => {
  const { closing, cancelClose, closeGarage, sosOn } = useGarage();
  return (
    <Sheet visible={closing} title="ගරාජය වසන්නද?" subtitle={sosOn ? 'නිවාඩු දිනවල SOS ද නවත්වන්න' : 'SOS දැනටමත් නවතා ඇත'} onClose={cancelClose} noDividers>
      <View style={styles.buttons}>
        <Pressable style={styles.primary} onPress={() => closeGarage(false)} accessibilityRole="button" accessibilityLabel="Close garage and stop SOS">
          <Text style={styles.primaryText}>{sosOn ? 'වසා SOS ද නවතන්න' : 'ගරාජය වසන්න'}</Text>
        </Pressable>
        {sosOn && (
          <Pressable style={styles.secondary} onPress={() => closeGarage(true)} accessibilityRole="button" accessibilityLabel="Close garage and keep taking SOS">
            <Text style={styles.secondaryText}>වසන්න, SOS ගන්නවා</Text>
          </Pressable>
        )}
      </View>
    </Sheet>
  );
};

const styles = themedStyles(
  () =>
    StyleSheet.create({
      buttons: { gap: 8, paddingBottom: 8 },
      primary: { minHeight: 48, borderRadius: 999, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0e2a5c' },
      primaryText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#ffffff' },
      secondary: { minHeight: 48, borderRadius: 999, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: softFill() },
      secondaryText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    }),
  { exactType: true }
);
