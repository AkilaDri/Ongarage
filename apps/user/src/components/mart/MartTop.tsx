import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { homeTopStyles as hs } from '../home/HomeTop';
import { themedStyles } from '@ongarage/shared';
import { martSwap } from '../../utils/martInk';

/** OnMart's two actions, drawn as Home's action card (the same card, rows and discs): ask for a part first, then the rare-part wall. */
export const MartActions: React.FC<{ onAsk: () => void; onWall: () => void }> = ({ onAsk, onWall }) => (
  <View style={[hs.card, { shadowColor: martSwap('#1c69d4') }]}>
    <Pressable style={({ pressed }) => [hs.jobBtn, { backgroundColor: martSwap('#eaf1fc') }, pressed && hs.pressed]} onPress={onAsk} accessibilityLabel="Ask for a part">
      <View style={[hs.jobCircle, { backgroundColor: martSwap('#d6e4fa'), borderColor: martSwap('#bcd3f4') }]}>
        <Text style={[hs.jobCircleText, { color: martSwap('#1c69d4') }]}>+</Text>
      </View>
      <View style={hs.rowText}>
        <Text style={hs.btnTitle} numberOfLines={1}>Part <Text style={hs.sinhala}>එකක් ඕනෙද?</Text></Text>
        <Text style={hs.btnSub} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>ළඟම වෙළඳසැල් වලින් විමසන්න</Text>
      </View>
    </Pressable>
    {/* The rare-part wall is a small link under the card, not a second card. */}
    <Pressable style={({ pressed }) => [s.wallLink, pressed && hs.pressed]} onPress={onWall} accessibilityLabel="Open wall shortcut">
      <Text style={s.wallText}><Text style={hs.sinhala}>දුර්ලභ </Text>Part <Text style={hs.sinhala}>එකක්ද? ලංකාව පුරා ›</Text></Text>
    </Pressable>
  </View>
);

const s = themedStyles(() => StyleSheet.create({
  wallLink: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  wallText: { fontSize: 13, color: martSwap('#1c69d4'), textAlign: 'center' },
}));
