import React from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton, businessKindOfGarage, Colors, directionsUrl, FONTS, GoogleMap, LevelBadge, LEVELS, type Garage } from '@ongarage/shared';
import { styles } from './styles';
import { avatarColor, initialsOf, offerEnds, REVIEW_CARD_W } from './helpers';
import { MakeLogoStrip } from '../MakeLogo';
import { BusinessBlock } from '../BusinessBlock';
import { BookedTag } from '../BookedTag';
import { EmptyPage } from '../EmptyPage';
import { RatingSummary, ReviewCard, ReviewsSection } from '../ReviewCard';
import { openShopFor } from '../../utils/martBridge';
import type { GarageOffer, garageProfileContent as GPC } from '../../constants/garageProfile';

export type Content = ReturnType<typeof GPC>;
export type Tab = 'overview' | 'info' | 'media' | 'reviews';

export const InfoTab: React.FC<{ g: Garage; content: Content; allStaff: boolean; setAllStaff: React.Dispatch<React.SetStateAction<boolean>>; wantHours: React.MutableRefObject<boolean>; setScrollTarget: React.Dispatch<React.SetStateAction<{ y: number; key: number }>> }> = ({ g, content, allStaff, setAllStaff, wantHours, setScrollTarget }) => (
  <>
          <Text style={styles.sectionTitle}>✅ සහතික සහ අනුමැතිය</Text>
          <View style={styles.box}>
            {content.certifications.map((c) => (
              <View key={c.id} style={styles.certRow}>
                <Text style={styles.infoIcon}>{c.icon}</Text>
                <View style={styles.flex1}>
                  <Text style={styles.infoValue}>{c.title}</Text>
                  <Text style={styles.sub}>{c.note}</Text>
                </View>
              </View>
            ))}
          </View>
          <Text style={styles.sectionTitle}>💰 සේවා ගාස්තු</Text>
          <View style={styles.box}>
            {content.rates.map((r) => (
              <View key={r.id} style={styles.rateRow}>
                <Text style={styles.rateName} numberOfLines={1}>
                  {r.icon} {r.name}
                </Text>
                <Text style={styles.ratePrice}>LKR {r.labour.toLocaleString()} සිට</Text>
              </View>
            ))}
            <View style={styles.rateNoteBox}>
              <Text style={[styles.rateNote, styles.rateNoteMain]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>ශ්‍රම ගාස්තු පමණි · කොටස් වෙනම</Text>
              <Text style={styles.rateNote} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>නිශ්චිත මිල පරීක්ෂාවෙන් පසු</Text>
            </View>
          </View>

          <Text
            style={styles.sectionTitle}
            onLayout={(e) => {
              if (!wantHours.current) return;
              wantHours.current = false;
              const top = e.nativeEvent.layout.y;
              setScrollTarget((t) => ({ y: 250 + 4 + top - 12, key: t.key + 1 }));
            }}
          >
            🕗 සේවා කාලය
          </Text>
          <View style={styles.box}>
            {(() => {
              const todayIdx = (new Date().getDay() + 6) % 7;
              const groups: { first: string; last: string; open: string | null; today: boolean }[] = [];
              content.hours.forEach((h, i) => {
                const last = groups[groups.length - 1];
                if (last && last.open === (h.open ?? null)) {
                  last.last = h.day;
                  last.today = last.today || i === todayIdx;
                } else groups.push({ first: h.day, last: h.day, open: h.open ?? null, today: i === todayIdx });
              });
              return groups.map((gr) => (
                <View key={gr.first} style={[styles.hourRow, gr.today && styles.hourRowToday]}>
                  <Text style={[styles.hourDay, gr.today && styles.hourToday]}>
                    {gr.first === gr.last ? gr.first : `${gr.first} – ${gr.last}`}
                    {gr.today ? ' · අද' : ''}
                  </Text>
                  <Text style={[styles.hourTime, !gr.open && styles.hourClosed, gr.today && styles.hourToday]}>{gr.open ?? 'වසා ඇත'}</Text>
                </View>
              ));
            })()}
            <View style={[styles.noteBox, content.emergency24 && styles.noteBoxOn]}>
              <Text style={[styles.noteText, content.emergency24 && styles.noteTextOn]}>
                {content.emergency24 ? '🚨 ' : '🗓️ '}
                {content.holiday}
              </Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>🚗 භාරගන්නා වාහන වර්ග</Text>
          <View style={styles.chipWrap}>
            {content.vehicleTypes.map((v) => (
              <View key={v} style={styles.tagChip}>
                <Text style={styles.tagChipText}>{v}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.sectionTitle}>🔧 විශේෂඥතාව ඇති වාහන බ්‍රෑන්ඩ්</Text>
          <View style={styles.chipWrap}>
            {content.brands.map((b) => (
              <View key={b} style={styles.tagChip}>
                <Text style={styles.tagChipText}>{b}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.sectionTitle}>🏢 ගරාජයේ පහසුකම්</Text>
          <View style={styles.chipWrap}>
            {content.facilities.map((f) => (
              <View key={f} style={styles.tagChip}>
                <Text style={styles.tagChipText}>{f}</Text>
              </View>
            ))}
          </View>

          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitleBare}>👷 කාර්ය මණ්ඩලය · {content.staff.length}</Text>
            {content.staff.length > 1 && (
              <Pressable onPress={() => setAllStaff((v) => !v)} hitSlop={8} accessibilityLabel={allStaff ? 'Show fewer staff' : 'Show all staff'}>
                <Text style={styles.seeAll}>{allStaff ? 'අඩු කරන්න ‹' : 'සියල්ල ›'}</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.box}>
            {(allStaff ? content.staff : content.staff.slice(0, 1)).map((st) => (
              <View key={st.id} style={styles.staffRow}>
                <View style={[styles.staffAvatar, { backgroundColor: avatarColor(st.id + g.id) }]}>
                  <Text style={styles.staffAvatarText}>{st.name.slice(0, 1)}</Text>
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.infoValue}>{st.name}</Text>
                  <Text style={styles.sub}>
                    {st.role} · අත්දැකීම් වසර {st.years}
                  </Text>
                </View>
                <View style={styles.certPill}>
                  <Text style={styles.certPillText}>{st.cert}</Text>
                </View>
              </View>
            ))}
          </View>

          <Text style={styles.sectionTitle}>📞 සම්බන්ධතා තොරතුරු</Text>
          <View style={styles.box}>
            {!!content.contact.hotline && (
            <Pressable style={styles.infoLine} onPress={() => Linking.openURL(`tel:${content.contact.hotline.replace(/\s/g, '')}`)} accessibilityLabel="Call hotline">
              <Text style={styles.infoIcon}>☎️</Text>
              <View style={styles.flex1}>
                <Text style={styles.sub}>Hotline</Text>
                <Text style={styles.infoValue}>{content.contact.hotline}</Text>
              </View>
              <Text style={styles.infoAction}>අමතන්න ›</Text>
            </Pressable>
            )}
            <Pressable style={styles.infoLine} onPress={() => Linking.openURL(`mailto:${content.contact.email}`)} accessibilityLabel="Send email">
              <Text style={styles.infoIcon}>✉️</Text>
              <View style={styles.flex1}>
                <Text style={styles.sub}>විද්‍යුත් තැපෑල</Text>
                <Text style={styles.infoValue}>{content.contact.email}</Text>
              </View>
              <Text style={styles.infoAction}>ලියන්න ›</Text>
            </Pressable>
          </View>
  </>
);
