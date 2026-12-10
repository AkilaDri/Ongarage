import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, Colors, FONTS, themedStyles } from '@ongarage/shared';
import { Sheet } from './Sheet';

/**
 * How the owner app asks before deleting or cancelling: a bottom sheet, so what is about to go stays in view behind it. The title is the question, `subject` names
 * the item, the body says what happens, and a fee belongs in the red button's label. Keeping is the second button, a swipe down or a tap outside.
 */
export const ConfirmSheet: React.FC<{
  visible: boolean;
  title: string;
  subject?: string;
  body?: string;
  confirmLabel: string;
  keepLabel?: string;
  onConfirm: () => void;
  onKeep: () => void;
  confirmA11y?: string;
  keepA11y?: string;
}> = ({ visible, title, subject, body, confirmLabel, keepLabel = 'තබා ගන්න', onConfirm, onKeep, confirmA11y, keepA11y }) => (
  <Sheet
    visible={visible}
    noClose
    title={title}
    subtitle={subject}
    onClose={onKeep}
    footer={
      <View style={styles.buttons}>
        <View accessibilityLabel={confirmA11y}>
          <ActionButton label={confirmLabel} variant="sos" onPress={onConfirm} />
        </View>
        <View accessibilityLabel={keepA11y}>
          <ActionButton label={keepLabel} variant="ghost" onPress={onKeep} />
        </View>
      </View>
    }
  >
    {body ? <Text style={styles.body}>{body}</Text> : <View />}
  </Sheet>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    buttons: { gap: 10 },
    body: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
  })
);
