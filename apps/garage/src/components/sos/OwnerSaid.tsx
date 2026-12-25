import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, PhotoStrip, VoiceNotePlayer, softCard, themedStyles } from '@ongarage/shared';
import type { SOSRequest } from '../../types';
import { SOS_RED } from './SosRequestCard';

/** What the vehicle owner sent with the SOS: voice message, words and photos. Nothing when they sent nothing. */
export const OwnerSaid: React.FC<{ request: SOSRequest; title?: string }> = ({ request, title }) => {
  if (!request.note && !request.voice && !request.photos?.length) return null;
  return (
    <View style={styles.box}>
      {!!title && <Text style={styles.title}>{title}</Text>}
      {!!request.voice && <VoiceNotePlayer note={request.voice} index={0} compact />}
      {!!request.note && <Text style={styles.note}>“{request.note}”</Text>}
      {!!request.photos?.length && <PhotoStrip photos={request.photos} height={72} />}
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    box: { ...softCard(), borderRadius: 16, padding: 16, gap: 8, borderLeftWidth: 4, borderLeftColor: SOS_RED },
    title: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    note: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
  })
);
