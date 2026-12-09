import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Colors, FONTS, getThemeMode, themedStyles } from '@ongarage/shared';
import { useClock } from '../hooks/useClock';
import { ARRIVED, DrivingVehicle, useDrive } from './VehicleArrival';

/*
 * A vehicle's details under its photo: the vehicle drives in and stops, then each field slides in with its own dot, and the actions arrive.
 * From the OnGarage Animation Lab (vehicle details and the drive-in entry), without its leader lines. It goes inside a bottom sheet.
 */
const ACCENT = '#fcd535';
const NAVY = '#0e2a5c';
const STAGGER = 0.2;
// The rows start once the vehicle has stopped.
const START = ARRIVED;
const ROW_H = 36;
// The dot in front of each row.
const DOT_X = 18;
const PHOTO_W = 168;
const PHOTO_H = PHOTO_W * 0.75;
// Where the rows begin, below the vehicle.
const ROWS_TOP = 150;
export type VehicleAction = { label: string; a11y: string; onPress: () => void; tone?: 'main' | 'danger' };

type Props = { type: string; rows: { label: string; value: string }[]; actions: VehicleAction[] };

const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const out = (u: number) => 1 - Math.pow(1 - u, 3);

export const VehicleDetailsDiagram: React.FC<Props> = ({ type, rows, actions }) => {
  const [width, setWidth] = useState(0);
  const actionsAt = START + rows.length * STAGGER + 0.3;
  const t = useClock(actionsAt + actions.length * 0.12 + 0.4);
  const photoX = (width - PHOTO_W) / 2;
  const drive = useDrive(true);

  const ends = rows.map((_, i) => ROWS_TOP + i * ROW_H + ROW_H / 2);

  return (
    <View>
      <View style={{ height: ROWS_TOP + rows.length * ROW_H }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <View style={[styles.photo, { left: photoX }]}>{width > 0 && <DrivingVehicle type={type} width={PHOTO_W} t={drive} play />}</View>
        {rows.map((r, i) => {
          const at = START + i * STAGGER;
          const show = seg(t, at + 0.45, at + 0.75);
          return (
            <View key={r.label} style={[styles.row, { top: ROWS_TOP + i * ROW_H, opacity: show, transform: [{ translateX: (1 - show) * 18 }] }]}>
              <Text style={styles.label}>{r.label}</Text>
              <Text style={styles.value} numberOfLines={1}>{r.value}</Text>
            </View>
          );
        })}
        {width > 0 && (
          <Svg width={width} height={ROWS_TOP + rows.length * ROW_H} style={StyleSheet.absoluteFill} pointerEvents="none">
            {ends.map((end, i) => {
              const at = START + i * STAGGER;
              return t > at + 0.4 ? <Circle key={i} cx={DOT_X} cy={end} r={4 * out(seg(t, at + 0.4, at + 0.6))} fill={ACCENT} stroke={NAVY} strokeWidth={1.5} /> : null;
            })}
          </Svg>
        )}
      </View>
      <View style={styles.actions}>
        {actions.map((a, i) => {
          const u = out(seg(t, actionsAt + i * 0.12, actionsAt + i * 0.12 + 0.35));
          return (
            <View key={a.a11y} style={{ opacity: u, transform: [{ translateY: (1 - u) * 14 }] }}>
              <Pressable
                style={({ pressed }) => [styles.btn, a.tone === 'main' && styles.btnMain, a.tone === 'danger' && styles.btnDanger, pressed && styles.pressed]}
                onPress={a.onPress}
                disabled={u === 0}
                accessibilityRole="button"
                accessibilityLabel={a.a11y}
              >
                <Text style={[styles.btnText, a.tone === 'danger' && styles.btnTextDanger]}>{a.label}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    photo: { position: 'absolute', top: 0, width: PHOTO_W, height: PHOTO_H },
    row: { position: 'absolute', left: 0, right: 0, height: ROW_H, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingLeft: 36, borderBottomWidth: 1, borderBottomColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e1e5eb' },
    label: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    value: { flexShrink: 1, fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.textMain },
    actions: { marginTop: 14, gap: 8 },
    btn: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, backgroundColor: Colors.subtleFill },
    btnMain: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#eaf1fc' },
    btnDanger: { backgroundColor: 'transparent' },
    btnText: { fontSize: 13.5, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    btnTextDanger: { color: Colors.errorText },
    pressed: { opacity: 0.6 },
  })
);
