import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, LkPlate, themedStyles } from '@ongarage/shared';
import { useClock } from '../hooks/useClock';
import { ARRIVED, DrivingVehicle, useDrive } from './VehicleArrival';

/*
 * A service reminder arriving with its urgency: rings spread from the vehicle, the days count to their number, a status pill slides in and
 * a border breathes in the state's colour, then the last visit and the button follow. "5 · Alert pulse" from the OnGarage Animation Lab
 * (service due). Reached by a swipe, the frame stays where it is and the vehicle drives in first. The pulsing stops after a few seconds and rests, so it is not a thing that blinks for as long as the pop-up is open.
 */
const T0 = 0.32;
const COUNT = 1.2;
const END = T0 + COUNT + 3;
const TONE = { over: '#ef4444', due: '#ef4444', soon: '#e07b00', ok: '#10b981', booked: '#0e2a5c' };

export type DueState = keyof typeof TONE;

type Props = {
  /** Set when the vehicle was swiped to: 1 drives it in from the right, -1 from the left. */
  from?: 1 | -1;
  type: string;
  name: string;
  plate: string;
  /** The row of dots saying which vehicle this is, kept inside the frame. */
  position?: React.ReactNode;
  state: DueState;
  /** Days to the service (negative once it is late); with none, or once booked, `word` is shown as it is. */
  days?: number;
  word: string;
  pill: string;
  service?: string;
  when?: string;
  /** What happened last time. */
  facts?: React.ReactNode;
  /** The button. */
  children?: React.ReactNode;
};

const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const out = (u: number) => 1 - Math.pow(1 - u, 3);
/** Goes a little past and settles. */
const back = (u: number) => 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);

export const ServiceDueAlert: React.FC<Props> = ({ from, type, name, plate, position, state, days, word, pill, service, when, facts, children }) => {
  const play = !!from;
  const drive = useDrive(play);
  // After a swipe the reminder starts once the vehicle is standing.
  const wait = play ? ARRIVED : 0;
  const clock = useClock(END + wait);
  const t = Math.max(0, clock - wait);
  const arriving = clock < wait;
  const color = TONE[state];
  const urgent = state === 'over' || state === 'due' || state === 'soon';
  const fast = state === 'over' ? 1.4 : 0.9;
  const live = urgent && t < END;
  const pulse = live ? 0.5 + 0.5 * Math.sin(t * (state === 'over' ? 9 : 5)) : 0;
  const counted = t >= T0 + COUNT;
  const shake = state === 'over' && counted ? Math.sin(t * 50) * 4 * (1 - seg(t, T0 + COUNT, T0 + COUNT + 0.9)) : 0;

  const u = out(seg(t, T0, T0 + COUNT));
  const n = days === undefined ? 0 : Math.round(days < 0 ? -days * u : (days + 30) * (1 - u) + days * u);
  const headline = days === undefined || state === 'booked' || counted ? word : days < 0 ? `දින ${n}ක් ප්‍රමාදයි` : `තව දින ${n}යි`;

  const pillIn = back(seg(t, T0 + 0.2, T0 + 0.6));
  const factsAt = T0 + COUNT * 0.6;
  const factsIn = play ? seg(clock, 0, 0.35) : seg(t, factsAt, factsAt + 0.4);
  const buttonAt = factsAt + 0.5;

  return (
    <View style={styles.body}>
      {/* The frame is always there; it takes the vehicle's colour once the vehicle has arrived, and breathes only when a service is near. */}
      <View pointerEvents="none" style={[styles.ring, arriving ? styles.ringWaiting : { borderColor: color, borderWidth: 1.5 + pulse * 2.5, shadowColor: color, shadowOpacity: urgent ? 0.3 + pulse * 0.5 : 0, opacity: play ? 1 : seg(t, T0, T0 + 0.4) }]} />
      {position}
      <View style={[styles.hero, styles.heroRoom]}>
        <View>
        <View style={[styles.photo, { opacity: play ? 1 : seg(t, T0, T0 + 0.3) }]}>
          {live &&
            t > T0 + 0.3 &&
            [0, 1, 2].map((i) => {
              const ph = ((t - T0 - 0.3) * fast + i / 3) % 1;
              return <View key={i} style={[styles.ripple, { borderColor: color, opacity: (1 - ph) * 0.7, transform: [{ scale: 1 + ph * 6 }] }]} />;
            })}
          <DrivingVehicle type={type} width={124} t={drive} play={play} from={from} />
        </View>
          {/* Which vehicle it is, under it, as on the Account card; after a swipe it appears once the vehicle has stopped. */}
          <View style={[styles.who, { opacity: play ? seg(t, 0, 0.4) : seg(t, T0, T0 + 0.3) }]}>
            <Text style={styles.name} numberOfLines={1}>{name}</Text>
            <View>
              <LkPlate plate={plate} small />
            </View>
          </View>
        </View>
        <View style={styles.flex1}>
          <View style={[styles.pill, { backgroundColor: color, opacity: seg(t, T0 + 0.2, T0 + 0.4), transform: [{ translateX: (1 - pillIn) * 40 }] }]}>
            <Text style={styles.pillText}>{pill}</Text>
          </View>
          <View style={[styles.wordBox, { opacity: seg(t, T0, T0 + 0.25), transform: [{ translateX: shake }, { scale: 0.6 + 0.4 * back(seg(t, T0, T0 + 0.5)) }] }]}>
            <Text style={[styles.big, { color }]} numberOfLines={1} adjustsFontSizeToFit>{headline}</Text>
          </View>
          <View style={{ opacity: seg(t, T0 + 0.2, T0 + 0.6) }}>
            {!!service && <Text style={styles.service} numberOfLines={1}>{service}</Text>}
            {!!when && <Text style={styles.when} numberOfLines={1}>{when}</Text>}
          </View>
        </View>
      </View>
      <View style={[styles.grow, { opacity: factsIn, transform: [{ translateY: play ? 0 : (1 - factsIn) * 14 }] }]}>{facts}</View>
      <View style={{ opacity: play ? 1 : seg(t, buttonAt, buttonAt + 0.2), transform: [{ scale: (play ? 1 : 0.9 + 0.1 * back(seg(t, buttonAt, buttonAt + 0.45))) + (counted ? pulse * 0.025 : 0) }] }}>{children}</View>
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    body: { gap: 14, flexGrow: 1, marginTop: 4 },
    who: { width: 124, alignItems: 'center', gap: 4 },
    name: { fontSize: 16, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain, textAlign: 'center' },
    ringWaiting: { borderWidth: 1.5, borderColor: Colors.subtleBorder, shadowOpacity: 0 },
    grow: { flexGrow: 1 },
    flex1: { flex: 1 },
    ring: { position: 'absolute', left: -10, right: -10, top: -10, bottom: -10, borderRadius: 22, shadowOffset: { width: 0, height: 0 }, shadowRadius: 14 },
    // Clipped, so a swiped-to vehicle drives in from the frame's edge.
    hero: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 128, overflow: 'hidden' },
    // Room above the vehicle for the rings, which the clipping would otherwise cut.
    heroRoom: { paddingTop: 16 },
    photo: { width: 124, alignItems: 'center', justifyContent: 'center' },
    ripple: { position: 'absolute', width: 20, height: 20, borderRadius: 10, borderWidth: 1.5 },
    pill: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 2, borderRadius: 16 },
    pillText: { fontSize: 12, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    wordBox: { alignSelf: 'flex-start', transformOrigin: 'left center', marginTop: 4 },
    big: { fontSize: 23, lineHeight: 34, fontFamily: FONTS.titleBold },
    service: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    when: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  })
);
