import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { breakdownInfo, Colors, FONTS, getThemeMode, navy, softCard, themedStyles } from '@ongarage/shared';
import type { SOSRequest, TeamMember } from '../../types';
import { softBlue, SosJobSummary, SosLink } from './SosTravel';

export type AssignVan = { id: string; name: string; plate: string };

/** The make and model only; the full name is in the vehicle list. */
const short = (v: AssignVan) => (v.id === 'own' ? 'තමන්ගේ වාහනය' : v.name.split(' ').slice(0, 2).join(' '));

/**
 * Who goes to an accepted SOS: one tap on a person sends them, with a free vehicle already chosen (each free van goes to
 * the next person down, then their own vehicle). Whoever knows this kind of breakdown comes first. Another vehicle is
 * chosen behind the link, and then counts for anyone who is sent. The lists hold only who and what is free now.
 */
export const SosAssignStep: React.FC<{
  request: SOSRequest;
  min: number;
  mechanics: TeamMember[];
  vans: AssignVan[];
  /** 'owner' sends the garage owner. */
  onSend: (mechanicId: string, vanId: string) => void;
  /** The vehicle list was opened under the people. */
  onOpenVans: () => void;
}> = ({ request, min, mechanics, vans, onSend, onOpenVans }) => {
  const [picking, setPicking] = useState(false);
  const [vanId, setVanId] = useState<string | null>(null);
  const kind = breakdownInfo(request.breakdownId).label;
  const knows = (m: TeamMember) => !!m.skills?.includes(kind);
  const people = [...mechanics.filter(knows), ...mechanics.filter((m) => !knows(m))];
  const own = vans.find((v) => v.id === 'own')!;
  // A van chosen by hand can be taken by another job while this is open.
  const chosen = vans.find((v) => v.id === vanId);
  const service = vans.filter((v) => v.id !== 'own');
  const row = (id: string, name: string, sub: string, van: AssignVan, top: boolean) => (
    <View key={id} style={[styles.card, top && styles.top]}>
      <View style={styles.avatar}>
        <Text style={styles.initial}>{[...name][0]}</Text>
      </View>
      <View style={styles.flex1}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.sub}>{sub}</Text>
      </View>
      <Pressable
        style={({ pressed }) => [styles.send, top && styles.sendTop, pressed && { opacity: 0.8 }]}
        onPress={() => onSend(id, van.id)}
        accessibilityRole="button"
        accessibilityLabel={id === 'owner' ? 'Go myself' : `Send ${name}`}
      >
        <Text style={[styles.sendText, top && { color: '#ffffff' }]}>{id === 'owner' ? 'යන්න' : 'යවන්න'}</Text>
      </Pressable>
    </View>
  );
  return (
    <>
      <SosJobSummary request={request} min={min} />
      {people.map((m, i) => {
        const van = chosen ?? service[i] ?? own;
        return row(m.id, m.name, `${m.role} · ${short(van)}`, van, i === 0);
      })}
      {row('owner', 'මම යනවා', chosen && chosen.id !== 'own' ? short(chosen) : 'ඔබේම වාහනය', chosen ?? own, people.length === 0)}
      <SosLink label={picking ? 'වාහන ලැයිස්තුව වසන්න' : 'වාහනය වෙනස් කරන්න ›'} a11y="Change the vehicle" onPress={() => {
          if (!picking) onOpenVans();
          setPicking(!picking);
        }} />
      {picking &&
        vans.map((v) => {
          const on = chosen?.id === v.id;
          return (
            <Pressable key={v.id} style={[styles.van, on && styles.vanOn]} onPress={() => setVanId(on ? null : v.id)} accessibilityRole="button" accessibilityLabel={`Pick van ${v.name}`} accessibilityState={{ selected: on }}>
              <Text style={[styles.name, on && { color: '#ffffff' }]}>{v.name}</Text>
              <Text style={[styles.sub, on && { color: '#ffffff' }]}>{v.plate}</Text>
            </Pressable>
          );
        })}
    </>
  );
};

const dark = () => getThemeMode() === 'dark';

const styles = themedStyles(
  () =>
    StyleSheet.create({
      flex1: { flex: 1, minWidth: 0 },
      card: { ...softCard(), borderRadius: 22, borderWidth: 2, borderColor: 'transparent', paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
      top: { borderColor: '#15803d' },
      avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: dark() ? 'rgba(141, 177, 255, 0.16)' : '#e0e7ff' },
      initial: { fontSize: 17, lineHeight: 28, fontFamily: FONTS.bodyBold, color: dark() ? Colors.textMain : '#0e2a5c' },
      name: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
      sub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      send: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: softBlue() },
      sendTop: { backgroundColor: '#15803d' },
      sendText: { fontSize: 13, lineHeight: 22, fontFamily: FONTS.bodyBold, color: dark() ? Colors.textMain : '#1c4f9e' },
      van: { ...softCard(), borderRadius: 16, minHeight: 52, paddingHorizontal: 16, paddingVertical: 8 },
      vanOn: { backgroundColor: navy() },
    }),
  { exactType: true }
);
