import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Colors, FONTS, getThemeMode, themedStyles, VEHICLE_PHOTOS } from '@ongarage/shared';
import { useClock } from '../hooks/useClock';

/*
 * A vehicle's details under its photo: points light up on the vehicle, each field slides in with its own dot, then the actions arrive.
 * From the OnGarage Animation Lab (vehicle details), without its leader lines. It goes inside a bottom sheet.
 */
const ACCENT = '#facc15';
const NAVY = '#162b63';
const STAGGER = 0.2;
// The points start once the sheet is up and the vehicle is in.
const START = 0.76;
const ROW_H = 36;
// The dot in front of each row.
const DOT_X = 18;
const PHOTO_W = 168;
const PHOTO_H = PHOTO_W * 0.75;
// Where the rows begin, below the vehicle.
const ROWS_TOP = 150;
// The point on the vehicle marked for each field, as parts of the photo.
const ANCHORS = [[0.12, 0.55], [0.26, 0.4], [0.38, 0.62], [0.5, 0.3], [0.62, 0.5], [0.74, 0.35], [0.88, 0.6]];

export type VehicleAction = { label: string; a11y: string; onPress: () => void; tone?: 'main' | 'danger' };

type Props = { type: string; rows: { label: string; value: string }[]; actions: VehicleAction[] };

const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const out = (u: number) => 1 - Math.pow(1 - u, 3);

export const VehicleDetailsDiagram: React.FC<Props> = ({ type, rows, actions }) => {
  const [width, setWidth] = useState(0);
  const actionsAt = START + rows.length * STAGGER + 0.3;
  const t = useClock(actionsAt + actions.length * 0.12 + 0.4);
  const photoX = (width - PHOTO_W) / 2;
  const photoIn = out(seg(t, 0.3, 0.8));

  const points = rows.map((_, i) => {
    const [fx, fy] = ANCHORS[i % ANCHORS.length];
    return { ax: photoX + fx * PHOTO_W, ay: fy * PHOTO_H, end: ROWS_TOP + i * ROW_H + ROW_H / 2 };
  });

  return (
    <View>
      <View style={{ height: ROWS_TOP + rows.length * ROW_H }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <View style={[styles.photo, { left: photoX, opacity: seg(t, 0.3, 0.55), transform: [{ scale: 0.85 + 0.15 * photoIn }] }]}>
          {width > 0 && <Image source={VEHICLE_PHOTOS[type] ?? VEHICLE_PHOTOS.Sedan} style={styles.image} resizeMode="contain" />}
        </View>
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
            {points.map((l, i) => {
              const at = START + i * STAGGER;
              const dot = out(seg(t, at, at + 0.25));
              const pulse = ((t - at) * 1.2) % 1;
              return (
                <React.Fragment key={i}>
                  {dot > 0 && <Circle cx={l.ax} cy={l.ay} r={4.5 * dot} fill={ACCENT} stroke={NAVY} strokeWidth={1.5} />}
                  {t > at && t < at + 1.2 && <Circle cx={l.ax} cy={l.ay} r={5 + pulse * 9} fill="none" stroke={ACCENT} strokeWidth={2} strokeOpacity={(1 - pulse) * 0.7} />}
                  {t > at + 0.4 && <Circle cx={DOT_X} cy={l.end} r={4 * out(seg(t, at + 0.4, at + 0.6))} fill={ACCENT} stroke={NAVY} strokeWidth={1.5} />}
                </React.Fragment>
              );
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
    image: { width: PHOTO_W, height: PHOTO_H },
    row: { position: 'absolute', left: 0, right: 0, height: ROW_H, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingLeft: 36, borderBottomWidth: 1, borderBottomColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e1e5eb' },
    label: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    value: { flexShrink: 1, fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.textMain },
    actions: { marginTop: 14, gap: 8 },
    btn: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, backgroundColor: Colors.subtleFill },
    btnMain: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#eff6ff' },
    btnDanger: { backgroundColor: 'transparent' },
    btnText: { fontSize: 13.5, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#1e3a8a' },
    btnTextDanger: { color: Colors.errorText },
    pressed: { opacity: 0.6 },
  })
);
