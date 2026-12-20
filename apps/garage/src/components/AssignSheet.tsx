import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Colors, FONTS, Sheet, softFill, themedStyles } from '@ongarage/shared';
import { useGarage } from '../context/GarageContext';
import type { Booking } from '../types';

/** Give a workshop job to a mechanic of the team: the list of the team, the chosen one marked. */
export const AssignSheet: React.FC<{ booking: Booking | null; onClose: () => void }> = ({ booking, onClose }) => {
  const { team, assignTech, notify } = useGarage();
  return (
    <Sheet visible={!!booking} title="කාර්මිකයා පවරන්න" subtitle={booking ? `${booking.title} · ${booking.vehicle.plate}` : undefined} onClose={onClose}>
      {team.length === 0 && <Text style={styles.empty}>කණ්ඩායමේ කාර්මිකයන් නැත. කණ්ඩායම් පිටුවෙන් එක් කරන්න.</Text>}
      {team.map((m) => {
        const on = booking?.assignedTechId === m.id;
        return (
          <Pressable
            key={m.id}
            style={[styles.row, on && styles.rowOn]}
            onPress={() => {
              if (!booking) return;
              assignTech(booking.id, m.id);
              notify({ icon: '👷', title: 'රැකියාව පැවරුවා', body: `${m.name} · ${booking.title}`, tone: 'primary' });
              onClose();
            }}
            accessibilityLabel={`Assign ${m.name}`}
          >
            <Text style={[styles.name, on && styles.nameOn]}>{on ? '✓ ' : ''}{m.name}</Text>
            <Text style={[styles.role, on && styles.nameOn]}>{m.role}</Text>
          </Pressable>
        );
      })}
    </Sheet>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    empty: { fontSize: 13, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    row: { padding: 14, borderRadius: 12, gap: 2, backgroundColor: softFill() },
    rowOn: { backgroundColor: '#0e2a5c' },
    name: { fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.textMain },
    role: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    nameOn: { color: '#ffffff' },
  })
);
