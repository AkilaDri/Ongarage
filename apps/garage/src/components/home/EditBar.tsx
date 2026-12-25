import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, softShadow, themedStyles } from '@ongarage/shared';
import { TILE_INFO, type HomeSize, type HomeTileId } from '../../constants/homeLayout';

const SIZE_CHOICES: [HomeSize, string, string][] = [['11', 'කුඩා', 'Small'], ['21', 'පළල', 'Wide'], ['22', 'ලොකු', 'Large']];

/**
 * The controls of Home's edit mode, under the grid: tap a box to select it, then move, size or remove it here. Nothing is drawn over the boxes. With nothing
 * selected it adds a box or goes back to the view's own arrangement. The last removal or reset can be undone.
 */
export const EditBar: React.FC<{
  selected?: { id: HomeTileId; size: HomeSize; first: boolean; last: boolean };
  adding: boolean;
  missing: HomeTileId[];
  undoText?: string;
  onUndo: () => void;
  onClose: () => void;
  onMove: (d: -1 | 1) => void;
  onSize: (s: HomeSize) => void;
  onRemove: () => void;
  onAddOpen: () => void;
  onAdd: (id: HomeTileId) => void;
  onReset: () => void;
}> = ({ selected, adding, missing, undoText, onUndo, onClose, onMove, onSize, onRemove, onAddOpen, onAdd, onReset }) => {
  const head = (title: string) => (
    <View style={styles.head}>
      <Text style={styles.title} accessibilityRole="header">{title}</Text>
      <Pressable style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close box controls">
        <Text style={styles.closeText}>✕</Text>
      </Pressable>
    </View>
  );
  const btn = (text: string, label: string, onPress: () => void, off?: boolean) => (
    <Pressable style={[styles.btn, off && styles.off]} onPress={onPress} disabled={off} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!off }}>
      <Text style={styles.btnText}>{text}</Text>
    </Pressable>
  );
  return (
    <View style={styles.bar}>
      {!!undoText && (
        <View style={styles.undo}>
          <Text style={styles.undoText} numberOfLines={2}>{undoText}</Text>
          <Pressable style={styles.undoBtn} onPress={onUndo} accessibilityRole="button" accessibilityLabel="Undo">
            <Text style={styles.undoBtnText}>ආපසු</Text>
          </Pressable>
        </View>
      )}
      {selected ? (
        <>
          {head(TILE_INFO[selected.id].label)}
          <View style={styles.row}>
            {btn('‹ කලින්', 'Move earlier', () => onMove(-1), selected.first)}
            {btn('පසුව ›', 'Move later', () => onMove(1), selected.last)}
          </View>
          <View style={styles.seg}>
            {SIZE_CHOICES.map(([size, text, name]) => {
              const on = selected.size === size;
              return (
                <Pressable key={size} style={[styles.segBtn, on && styles.segOn]} onPress={() => onSize(size)} accessibilityRole="button" accessibilityLabel={`Box size: ${name}`} accessibilityState={{ selected: on }}>
                  <Text style={[styles.segText, on && styles.segTextOn]}>{text}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable style={styles.remove} onPress={onRemove} accessibilityRole="button" accessibilityLabel="Remove box">
            <Text style={styles.removeText}>මෙම කොටුව ඉවත් කරන්න</Text>
          </Pressable>
        </>
      ) : adding ? (
        <>
          {head('කොටුවක් එක් කරන්න')}
          <View style={styles.chips}>
            {missing.map((id) => (
              <Pressable key={id} style={styles.chip} onPress={() => onAdd(id)} accessibilityRole="button" accessibilityLabel={`Add tile: ${TILE_INFO[id].label}`}>
                <Text style={styles.btnText}>＋ {TILE_INFO[id].label}</Text>
              </Pressable>
            ))}
            {!missing.length && <Text style={styles.hint}>සියලු කොටු දැනටමත් ඇත</Text>}
          </View>
        </>
      ) : (
        <>
          <Text style={styles.hint}>වෙනස් කිරීමට කොටුවක් තට්ටු කරන්න</Text>
          <View style={styles.row}>
            {btn('＋ කොටුවක්', 'Add a box', onAddOpen)}
            {btn('මුල් පිළිවෙළට', 'Reset the view', onReset)}
          </View>
        </>
      )}
    </View>
  );
};

const styles = themedStyles(
  () =>
    StyleSheet.create({
      bar: { backgroundColor: Colors.bgCard, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24, gap: 8, ...softShadow() },
      head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
      title: { flex: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
      closeText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMuted },
      hint: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      row: { flexDirection: 'row', gap: 8 },
      btn: { flex: 1, minHeight: 48, borderRadius: 999, backgroundColor: '#e8f0fc', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
      btnText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#1c69d4' },
      off: { opacity: 0.35 },
      seg: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 999, backgroundColor: Colors.bgBody },
      segBtn: { flex: 1, minHeight: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
      segOn: { backgroundColor: '#0e2a5c' },
      segText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
      segTextOn: { color: '#ffffff' },
      remove: { minHeight: 48, borderRadius: 999, backgroundColor: '#fdecea', alignItems: 'center', justifyContent: 'center' },
      removeText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#b42318' },
      chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
      chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: '#e8f0fc', justifyContent: 'center' },
      undo: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, paddingLeft: 16, paddingRight: 8, paddingVertical: 8, backgroundColor: '#0e2a5c' },
      undoText: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: '#ffffff' },
      undoBtn: { minHeight: 44, minWidth: 64, alignItems: 'center', justifyContent: 'center' },
      undoBtnText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#fcd535' },
    }),
  { exactType: true }
);
