import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, getThemeMode, GlassIcon, themedStyles } from '@ongarage/shared';
import { FlowButton } from './FlowButton';
import { martSwap } from '../utils/martInk';

/**
 * The owner app's empty state, the same everywhere (the Bids tabs set it): no card, only the message: an icon on its disc, what is missing, and when it will appear.
 * It also gives the next step: `post` is a button for asking for something new, `link` points to where the owner's things are now.
 * `inline` is for a list inside a window or under other content: it centres in its own space instead of filling the page.
 */
export const EmptyPage: React.FC<{
  icon: string;
  title: string;
  text: string;
  post?: () => void;
  postLabel?: string;
  link?: { label: string; onPress: () => void };
  inline?: boolean;
}> = ({ icon, title, text, post, postLabel = 'ඉල්ලන්න', link, inline }) => (
  <View style={inline ? styles.inline : styles.page}>
    <GlassIcon emoji={icon} />
    <Text style={styles.title}>{title.replace(/ (\S+)$/gm, '\u00a0$1')}</Text>
    {/* The last two words stay together, so a word never wraps alone. */}
    <Text style={styles.text}>{text.replace(/ (\S+)$/gm, '\u00a0$1')}</Text>
    {!!post && (
      <View style={styles.action}>
        <FlowButton label={postLabel} icon="＋" variant="primary" onPress={post} />
      </View>
    )}
    {!!link && (
      <Pressable style={styles.link} onPress={link.onPress} accessibilityRole="button" accessibilityLabel={link.label}>
        <Text style={styles.linkText}>{link.label}</Text>
      </Pressable>
    )}
  </View>
);

/** What a page whose list is empty needs under it: it fills the page, clear of the bottom bar, so the message sits at the same height as on Bids. */
export const emptyPageBody = { flexGrow: 1, paddingBottom: 144 } as const;

const styles = themedStyles(() =>
  StyleSheet.create({
    page: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 32, minHeight: 320 },
    inline: { alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 32, paddingVertical: 32 },
    title: { fontSize: 16, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain, textAlign: 'center', marginTop: 6 },
    text: { maxWidth: 270, fontSize: 13.5, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center' },
    action: { alignSelf: 'stretch', gap: 8, marginTop: 12 },
    link: { minHeight: 44, justifyContent: 'center', marginTop: 4 },
    linkText: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : martSwap('#0e2a5c') },
  })
);
