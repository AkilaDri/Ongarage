import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, DEFAULT_INBOX_FILTERS, EmptyState, FONTS, Icon, OnChatLogo, Sheet, VehicleLabel, formatTime, inInboxFilter, initialsOf, themedStyles, type InboxThread } from '@ongarage/shared';

/**
 * The garage's chat inbox: the shared one with a "පණිවිඩ" title, 44 px back button and chips, a preview that wraps to two
 * lines and a readable red unread badge (the shared one is left alone because the other apps use it).
 */
const KIND_LABEL: Record<InboxThread['kind'], string> = { garage: 'ගරාජ', customer: 'පාරිභෝගික', order: 'ඇණවුම', inquiry: 'විමසීම', direct: 'ඍජු', job: 'වැඩ', sos: 'SOS', mart: 'OnMart' };

export function GarageInbox<T extends InboxThread>({ visible, onClose, overlay, threads: all, onOpen }: { visible: boolean; onClose: () => void; overlay?: React.ReactNode; threads: T[]; onOpen: (t: T) => void }) {
  const [filter, setFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const threads = all.filter((t) => inInboxFilter(t, filter) && (!q || t.title.toLowerCase().includes(q) || (t.context ?? '').toLowerCase().includes(q) || (t.last?.text ?? '').toLowerCase().includes(q)));
  return (
    <Sheet visible={visible} title="" onClose={onClose} overlay={overlay} fullScreen bare noBar>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={onClose} hitSlop={4} accessibilityRole="button" accessibilityLabel="Back">
          <Icon name="arrow-left" size={22} color={Colors.textMain} />
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">පණිවිඩ</Text>
        <View accessibilityLabel="OnChat"><OnChatLogo height={32} /></View>
      </View>
      <ScrollView style={styles.page} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.search}>
          <Icon name="search" size={17} color={Colors.textMuted} />
          <TextInput style={styles.searchInput} value={query} onChangeText={setQuery} placeholder="සොයන්න" placeholderTextColor={Colors.textMuted} accessibilityLabel="Search chats" />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {DEFAULT_INBOX_FILTERS.map((f) => {
            const on = filter === f.id;
            const unread = all.filter((t) => inInboxFilter(t, f.id) && t.unread > 0).length;
            return (
              <Pressable key={f.id} style={[styles.chip, on && styles.chipOn]} onPress={() => setFilter(f.id)} accessibilityLabel={`Show ${f.label}`} accessibilityState={{ selected: on }}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{f.label}</Text>
                {unread > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{unread}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
        {threads.length === 0 ? (
          <EmptyState icon="💬" title="පණිවිඩ නැත" text="මෙහි පෙන්වීමට කතාබහක් නැත." />
        ) : (
          threads.map((t) => {
            const at = t.last?.at ?? t.previewAt;
            return (
              <Pressable key={t.id} style={({ pressed }) => [styles.row, t.unread > 0 && styles.rowUnread, pressed && styles.rowPressed]} onPress={() => onOpen(t)} accessibilityLabel={`Chat with ${t.title}`}>
                <View style={styles.avatar}><Text style={styles.avatarText}>{initialsOf(t.title)}</Text></View>
                <View style={styles.rowBody}>
                  <View style={styles.line}>
                    <Text style={styles.name} numberOfLines={1}>{t.title}</Text>
                    {!!at && <Text style={styles.time}>{formatTime(at)}</Text>}
                  </View>
                  {t.vehicle ? (
                    <VehicleLabel type={t.vehicle.type} style={styles.context} numberOfLines={1}>{t.context ?? t.vehicle.name} · {t.vehicle.registrationNo || t.vehicle.plate}</VehicleLabel>
                  ) : !!t.context && <Text style={styles.context} numberOfLines={2}>{t.context}</Text>}
                  <View style={styles.line}>
                    <Text style={[styles.preview, t.unread > 0 && styles.previewUnread]} numberOfLines={2}>
                      {t.last ? (t.last.deleted ? '🚫 පණිවිඩය මකා දමන ලදී' : (t.last.text ?? '📷 ඡායාරූපයක්')) : (t.preview ?? 'තවම පණිවිඩ නැත — කතා කරන්න')}
                    </Text>
                    <View style={styles.kind}><Text style={styles.kindText}>{KIND_LABEL[t.kind]}</Text></View>
                    {t.unread > 0 && (
                      <View style={styles.badge}><Text style={styles.badgeText}>{t.unread > 99 ? '99+' : t.unread}</Text></View>
                    )}
                  </View>
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </Sheet>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 44, paddingHorizontal: 12, paddingBottom: 8, backgroundColor: Colors.bgCard },
    back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    title: { flex: 1, fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.textMain },
    page: { flex: 1, backgroundColor: Colors.bgBody },
    body: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 32, gap: 8 },
    search: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, paddingHorizontal: 16, borderRadius: 24, backgroundColor: Colors.bgCard },
    searchInput: { flex: 1, height: 48, color: Colors.textMain, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyRegular },
    filters: { gap: 8, paddingVertical: 8, paddingRight: 8 },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: Colors.bgCard },
    chipOn: { backgroundColor: '#0e2a5c' },
    chipText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    chipTextOn: { color: '#ffffff' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: Colors.bgCard },
    rowUnread: { borderWidth: 1, borderColor: '#1c69d4' },
    rowPressed: { opacity: 0.7 },
    avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bgBody },
    avatarText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: '#1c69d4' },
    rowBody: { flex: 1, gap: 4 },
    line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    name: { flex: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.textMain },
    time: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    context: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: '#1c69d4' },
    preview: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    previewUnread: { color: Colors.textMain },
    kind: { paddingHorizontal: 8, height: 20, justifyContent: 'center', borderRadius: 8, backgroundColor: Colors.bgBody },
    kindText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    badge: { minWidth: 20, height: 20, paddingHorizontal: 4, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#d93025' },
    badgeText: { fontSize: 12, lineHeight: 18, fontWeight: '800', color: '#ffffff' },
  })
);
