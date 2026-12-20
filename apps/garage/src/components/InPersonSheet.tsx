import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActionButton, Colors, FONTS, Sheet, softEdge, softShadow, themedStyles, type ExtraWorkRequest } from '@ongarage/shared';
import { money } from '../utils/format';

/**
 * The owner stays with the vehicle, so no approval is asked in the app: the garage records which extra work was agreed face to face.
 * The owner sees these lines on the bill and checks them before giving the closing code.
 */
export const InPersonSheet: React.FC<{
  visible: boolean;
  onClose: () => void;
  overlay?: React.ReactNode;
  extra?: ExtraWorkRequest;
  customerName: string;
  onAgree: (approvedLineIds: string[]) => void;
}> = ({ visible, onClose, overlay, extra, customerName, onAgree }) => {
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => {
    if (visible && extra) setPicked(extra.lines.map((l) => l.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, extra?.id]);
  if (!extra) return null;
  const total = extra.lines.filter((l) => picked.includes(l.id)).reduce((s, l) => s + l.price, 0);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <Sheet
      visible={visible}
      title="මුහුණට මුහුණ එකඟ වූ දේ"
      subtitle={`${customerName} · අමතර වැඩ ${extra.lines.length} ක්`}
      onClose={onClose}
      overlay={overlay}
      footer={
        <ActionButton
          label={picked.length ? `එකඟ වූ දේ සටහන් කරන්න · ${money(total)}` : 'කිසිවක් එකඟ වී නැත'}
          icon="🤝"
          variant="success"
          compact
          disabled={!picked.length}
          onPress={() => {
            onAgree(picked);
            onClose();
          }}
        />
      }
    >
      <Text style={styles.hint}>අයිතිකරු වාහනය සමඟ රැඳී සිටින නිසා යෙදුමේ අනුමැතියක් අහන්නේ නැත. ඔහු එකඟ වූ පේළි තෝරන්න — ඒවා පමණක් අය කෙරේ. අයිතිකරු බිල්පතේ මේවා පරීක්ෂා කර කේතය දෙයි.</Text>
      {extra.lines.map((l) => {
        const on = picked.includes(l.id);
        return (
          <Pressable key={l.id} style={[styles.line, on && styles.lineOn]} onPress={() => toggle(l.id)} accessibilityLabel={`Agreed in person ${l.name}`} accessibilityState={{ checked: on }}>
            <Text style={styles.check}>{on ? '☑' : '☐'}</Text>
            <Text style={styles.lineText}>
              {l.kind === 'part' ? '🔩' : '🔧'} {l.name}
            </Text>
            <Text style={styles.price}>{money(l.price)}</Text>
          </Pressable>
        );
      })}
    </Sheet>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    hint: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    line: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 16, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: softEdge(), ...softShadow() },
    lineOn: { borderColor: Colors.primary },
    check: { fontSize: 16, color: Colors.textMain },
    lineText: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    price: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMain },
  })
);
