import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActionButton, Colors, FONTS, softFill, themedStyles } from '@ongarage/shared';
import { Sheet } from '../Sheet';

const KEY = 'ongarage.owner.feedRules';
const RULES = [
  'ආචාරශීලී වන්න. අසභ්‍ය හෝ අපහාස වචන එපා.',
  'පොදු පෝස්ට් සහ comments වල දුරකථන අංක එපා; පෞද්ගලික chat එකේ දෙන්න. පිටත ගෙවීම් ඉල්ලන්න එපා.',
  'ඔබට අවශ්‍ය හෝ ඔබ ළඟ ඇත්තටම ඇති කොටස් පමණක් දමන්න.',
  'දැන්වීම් හෝ අදාළ නොවන පෝස්ට් එපා.',
  'පුද්ගලයන්ගේ හෝ අංක තහඩුවල ඡායාරූප එපා.',
];

let accepted = false;

const RulesSheet: React.FC<{ visible: boolean; onClose: () => void; onAccept?: () => void }> = ({ visible, onClose, onAccept }) => (
  <Sheet
    visible={visible}
    title="On Feed නීති"
    onClose={onClose}
    footer={<View accessibilityLabel={onAccept ? 'Accept feed rules' : 'Close feed rules'}><ActionButton label={onAccept ? 'එකඟයි' : 'හරි'} variant="primary" onPress={onAccept ?? onClose} /></View>}
  >
    {RULES.map((r, i) => (
      <Text key={r} style={styles.rule}>{`${i + 1}. ${r}`}</Text>
    ))}
  </Sheet>
);

/** `run` does the action at once when the rules were accepted before; otherwise it shows them first. Render `sheet` once beside the action. */
export const useFeedRulesGate = () => {
  const [open, setOpen] = useState(false);
  const pending = useRef<(() => void) | null>(null);
  // Read when a screen is up, never when the file loads: the web server renders with no storage.
  useEffect(() => {
    void AsyncStorage.getItem(KEY).then((v) => {
      if (v) accepted = true;
    });
  }, []);
  return {
    run: (action: () => void) => {
      if (accepted) return action();
      pending.current = action;
      setOpen(true);
    },
    sheet: open ? (
      <RulesSheet
        visible
        onClose={() => setOpen(false)}
        onAccept={() => {
          accepted = true;
          void AsyncStorage.setItem(KEY, '1');
          setOpen(false);
          pending.current?.();
        }}
      />
    ) : null,
  };
};

/** Opens the rules to read: the last chip of the feed's filters, and a link in the post window. */
export const FeedRulesChip: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable style={styles.chip} onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="Feed rules">
        <Text style={styles.chipText}>ⓘ නීති</Text>
      </Pressable>
      {open && <RulesSheet visible onClose={() => setOpen(false)} />}
    </>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    chip: { height: 36, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 18, backgroundColor: softFill() },
    chipText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    rule: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
  })
);
