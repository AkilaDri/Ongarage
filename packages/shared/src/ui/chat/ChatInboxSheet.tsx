import { OnChatLogo } from '../OnChatLogo';
import { VehicleLabel } from '../VehicleIcon3D';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, getThemeMode, themedStyles } from '../../theme/colors';
import { FONTS } from '../../theme/fonts';
import { formatTime } from '../../utils/format';
import { initialsOf } from '../../utils/initials';
import { EmptyState } from '../Glass';
import { Icon } from '../Icons';
import { vehicleIcon } from '../../constants/vehicles';
import { Sheet } from '../Sheet';
import { FilterChips } from '../FilterChips';
import { pageHeaderBlue } from '../PageHeader';
import { SegmentTabs } from '../SegmentTabs';
import type { ChatMessage, ChatSide } from '../../types';
import { inInboxFilter } from '../../marketplace/chat';

/** One row of the inbox: a conversation, what it is about and its last message. */
export type InboxThread = {
  id: string;
  title: string;
  subtitle?: string;
  phone?: string;
  /** What the conversation is about: the owner and garage apps use direct / job / sos / mart; a parts shop garage / customer / order; a technician customer / garage / sos / job. */
  kind: 'direct' | 'job' | 'sos' | 'mart' | 'garage' | 'customer' | 'order' | 'inquiry';
  icon: string;
  last?: ChatMessage;
  unread: number;
  /** A conversation that has just begun (a job just taken) and has not been opened yet: it blinks "new" until it is. */
  isNew?: boolean;
  vehicle?: { name: string; plate: string; type: string; registrationNo?: string };
  /** The job's record, put in the chat when it first appears. */
  record?: string;
  /** The job this conversation is about is over (closed, completed or cancelled): it is kept under the "අවසන්" chip and left out of every other chip, "සියල්ල" too. */
  done?: boolean;
  /** What the row is about (the part asked for, the job): shown on its own line, with the vehicle when there is one. */
  context?: string;
  /** The line to show while nothing has been written yet (a shop's quote), and when it came. */
  preview?: string;
  previewAt?: number;
  /** Something is waiting on the reader (a report to approve, a vehicle to collect). */
  needsReply?: boolean;
};

const KIND: Record<InboxThread['kind'], { label: string; color: () => string; bg: () => string }> = {
  garage: { label: 'ගරාජ', color: () => (getThemeMode() === 'dark' ? '#8db1ff' : '#1c69d4'), bg: () => (getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#e6eefb') },
  customer: { label: 'පාරිභෝගික', color: () => Colors.successText, bg: () => (getThemeMode() === 'dark' ? 'rgba(16, 185, 129, 0.14)' : '#e6f4ea') },
  order: { label: 'ඇණවුම', color: () => (getThemeMode() === 'dark' ? '#fdd663' : '#8a4b00'), bg: () => (getThemeMode() === 'dark' ? 'rgba(253, 214, 99, 0.16)' : '#fef7e0') },
  inquiry: { label: 'විමසීම', color: () => (getThemeMode() === 'dark' ? '#8db1ff' : '#1c69d4'), bg: () => (getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#e6eefb') },
  direct: { label: 'ඍජු', color: () => Colors.successText, bg: () => (getThemeMode() === 'dark' ? 'rgba(16, 185, 129, 0.14)' : '#e6f4ea') },
  job: { label: 'වැඩ', color: () => (getThemeMode() === 'dark' ? '#8db1ff' : '#1c69d4'), bg: () => (getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#e6eefb') },
  sos: { label: 'SOS', color: () => Colors.errorText, bg: () => (getThemeMode() === 'dark' ? 'rgba(239, 68, 68, 0.14)' : '#fce8e6') },
  mart: { label: 'OnMart', color: () => (getThemeMode() === 'dark' ? '#fdd663' : '#8a4b00'), bg: () => (getThemeMode() === 'dark' ? 'rgba(253, 214, 99, 0.16)' : '#fef7e0') },
};

type Filter = 'all' | 'done' | 'garages' | 'shops' | InboxThread['kind'];
/** A small "new" tag that blinks until the conversation is opened. */
const NewBadge: React.FC = () => {
  const blink = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 0.25, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(blink, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [blink]);
  return (
    <Animated.View style={[styles.newTag, { opacity: blink }]} accessibilityLabel="New chat">
      <Text style={styles.newTagText}>NEW</Text>
    </Animated.View>
  );
};

/** The filter chips an app shows (the owner and garage apps' by default; a parts shop and a technician pass their own). */
export type InboxFilter = {
  id: Filter;
  label: string;
  /** A chip that gathers several kinds (the finished conversations stay out of it). */
  match?: (thread: InboxThread) => boolean;
  /** What this chip says when it has nothing. */
  empty?: { icon: string; title: string; text: string };
  /** The chip's icon on the header band (`on` when it is the chosen chip). */
  icon?: (on: boolean, color?: string) => React.ReactNode;
};
/** A heading in the "all" list; each conversation goes under the first one that takes it. */
export type InboxSection = { title: string; match: (thread: InboxThread) => boolean };
/** What an empty list says, for an app that draws its own empty page. */
export type InboxEmpty = { icon: string; title: string; text: string; link?: { label: string; onPress: () => void } };
const inChip = (f: InboxFilter, t: InboxThread) => (f.match ? !t.done && f.match(t) : inInboxFilter(t, f.id));
export const DEFAULT_INBOX_FILTERS: InboxFilter[] = [
  { id: 'all', label: 'සියල්ල' },
  { id: 'direct', label: 'ඍජු' },
  { id: 'inquiry', label: 'විමසීම්' },
  { id: 'job', label: 'ලංසු' },
  { id: 'mart', label: 'OnMart' },
  { id: 'sos', label: 'SOS' },
  { id: 'done', label: 'අවසන්' },
];

/**
 * Every conversation one side has, in one list with a search box and filters (direct, bids, OnMart, SOS). The newest and the
 * unread first; tap one to chat. The same list serves the garage app and the owner app.
 * `me` is who is reading: a last message from them gets the sent tick.
 */
export function ChatInboxSheet<T extends InboxThread>({ visible, onClose, overlay, me, threads: all, onOpen, filters = DEFAULT_INBOX_FILTERS, readable, kindLabels, kindAs, sections, band, renderEmpty }: { visible: boolean; onClose: () => void; overlay?: React.ReactNode; me: ChatSide; filters?: InboxFilter[]; threads: T[]; onOpen: (thread: T) => void;
  /** Opt-in (owner app): larger row text, 13px and up for Sinhala. */
  readable?: boolean;
  /** Opt-in: an app's own names for the row tags, so they match its filter chips. */
  kindLabels?: Partial<Record<InboxThread['kind'], string>>;
  /** Opt-in: draw a kind's tag like another's (one look for kinds an app treats as one). */
  kindAs?: Partial<Record<InboxThread['kind'], InboxThread['kind']>>;
  /** Opt-in: headings in the "all" list. */
  sections?: InboxSection[];
  /** Opt-in: the app's page header (title row, current / ended tabs, icon chips on the header blue), the rows in white cards on the page grey. With it, `filters` has no "done" chip: that is the second tab. */
  band?: boolean;
  /** Opt-in: the app's own empty page (no card, centred), in place of the card with a button under it. */
  renderEmpty?: (empty: InboxEmpty) => React.ReactNode }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  // The page-header look: current and ended conversations are tabs, and search opens from its icon.
  const [tab, setTab] = useState<'current' | 'done'>('current');
  const [searching, setSearching] = useState(false);
  // The list's scroll offset, which folds the band's title row.
  const fold = useRef(new Animated.Value(0)).current;
  const ended = !!band && tab === 'done';
  const inView = (f: InboxFilter, t: InboxThread) => (band ? !!t.done === ended && (f.id === 'all' || (f.match ? f.match(t) : t.kind === f.id)) : inChip(f, t));
  const q = query.trim().toLowerCase();
  const chip = filters.find((f) => f.id === filter) ?? filters[0];
  const threads = all.filter((t) => inView(chip, t) && (!q || t.title.toLowerCase().includes(q) || (t.context ?? '').toLowerCase().includes(q) || (t.last?.text ?? '').toLowerCase().includes(q)));
  const row = (t: T, tag = true) => {
          const kind = KIND[kindAs?.[t.kind] ?? t.kind];
          const at = t.last?.at ?? t.previewAt;
          return (
            <Pressable key={t.id} style={({ pressed }) => [styles.row, t.unread > 0 && styles.rowUnread, pressed && styles.rowPressed]} onPress={() => onOpen(t)} accessibilityLabel={`Chat with ${t.title}`}>
              <View style={styles.avatar}>
                <Text style={styles.avatarEmoji}>{initialsOf(t.title)}</Text>
              </View>
              <View style={styles.body}>
                <View style={styles.line}>
                  <Text style={[styles.name, readable && styles.nameLarge, t.unread > 0 && styles.nameUnread]} numberOfLines={1}>
                    {t.title}
                  </Text>
                  {t.isNew && <NewBadge />}
                  {!!at && <Text style={[styles.time, readable && styles.timeLarge, t.unread > 0 && styles.timeUnread]}>{formatTime(at)}</Text>}
                </View>
                {t.vehicle ? (
                  <VehicleLabel type={t.vehicle.type} style={[styles.vehicle, readable && styles.contextLarge]} numberOfLines={1}>
                    {t.context ?? t.vehicle.name} · {t.vehicle.registrationNo || t.vehicle.plate}
                  </VehicleLabel>
                ) : !!t.context && (
                  <Text style={[styles.vehicle, readable && styles.contextLarge]} numberOfLines={1}>
                    {t.context}
                  </Text>
                )}
                <View style={styles.line}>
                  <View style={styles.previewRow}>
                    {t.last?.from === me && <Icon name="check-check" size={15} color={GREEN} />}
                    <Text style={[styles.preview, readable && styles.previewLarge, t.unread > 0 && styles.previewUnread]} numberOfLines={1}>
                      {t.last ? (t.last.deleted ? '🚫 පණිවිඩය මකා දමන ලදී' : (t.last.text ?? '📷 ඡායාරූපයක්')) : (t.preview ?? 'තවම පණිවිඩ නැත — කතා කරන්න')}
                    </Text>
                  </View>
                  {tag && (
                    <View style={[styles.kind, readable && styles.kindLarge, { backgroundColor: kind.bg() }]}>
                      <Text style={[styles.kindText, readable && styles.kindTextLarge, { color: kind.color() }]}>{kindLabels?.[t.kind] ?? kind.label}</Text>
                    </View>
                  )}
                  {t.unread > 0 && (
                    <View style={[styles.badge, readable && styles.badgeLarge]}>
                      <Text style={[styles.badgeText, readable && styles.badgeTextLarge]}>{t.unread > 99 ? '99+' : t.unread}</Text>
                    </View>
                  )}
                </View>
              </View>
            </Pressable>
          );
  };
  // In the card look the rows of a block share one white card, and say their kind only where kinds are mixed.
  const group = (items: T[], mixed: boolean) =>
    band ? <View style={styles.card}>{items.map((t) => row(t, mixed))}</View> : items.map((t) => row(t));
  // What an empty list says, and the next step when something narrows it (a search, or a chip other than "all").
  const nothing = (): InboxEmpty =>
    q
      ? { icon: '🔍', title: 'ගැළපෙන කතාබහක් නැත', text: `“${query.trim()}” සඳහා කිසිවක් හමු නොවීය.` }
      : ended
        ? { icon: '✅', title: 'අවසන් වූ කතාබහ නැත', text: 'රැකියාවක් අවසන් වූ පසු එහි කතාබහ මෙහි තබා ගනී.' }
        : chip.empty
          ? chip.empty
          : filter === 'done'
            ? { icon: '✅', title: 'අවසන් වූ රැකියා නැත', text: "රැකියාවක් අවසන් වූ පසු (වසා දැමූ, සම්පූර්ණ කළ හෝ අවලංගු කළ) එහි කතාබහ මෙහි තබා ගනී. එය 'සියල්ල' හි නොපෙන්වයි." }
            : { icon: '💬', title: 'පණිවිඩ නැත', text: 'ඍජු ඉල්ලීමක්, දිනූ ලංසුවක් හෝ පිළිගත් SOS එකක් ඇති විට එහි පාරිභෝගිකයා සමඟත්, OnMart හි ඔබගේ ඉල්ලීම්වලට පිළිතුරු දුන් වෙළඳසැල් සමඟත් මෙහි කතා කළ හැක.' };
  const nextStep = q ? { label: 'සෙවීම හිස් කරන්න', onPress: () => setQuery('') } : filter !== 'all' ? { label: 'සියලු කතාබහ බලන්න', onPress: () => setFilter('all') } : undefined;
  const emptyList = () => {
    const e = nothing();
    if (renderEmpty) return renderEmpty({ ...e, link: nextStep && { ...nextStep, label: `${nextStep.label} ›` } });
    return (
      <View style={styles.emptyWrap}>
        <EmptyState icon={e.icon} title={e.title} text={e.text} />
        {!!nextStep && (
          <Pressable style={styles.emptyAction} onPress={nextStep.onPress} accessibilityRole="button" accessibilityLabel={q ? 'Clear the search' : 'Show every chat'}>
            <Text style={styles.emptyActionText}>{nextStep.label}</Text>
          </Pressable>
        )}
      </View>
    );
  };
  const list = (threads.length === 0 ? (
        emptyList()
      ) : filter === 'all' && sections && !ended ? (
        sections.map((section, i) => {
          const under = threads.filter((t) => section.match(t) && !sections.slice(0, i).some((x) => x.match(t)));
          return under.length === 0 ? null : (
            <React.Fragment key={section.title}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                {section.title}
              </Text>
              {group(under, under.some((t) => t.needsReply))}
            </React.Fragment>
          );
        })
      ) : (
        group(threads, filter === 'done' || filter === 'all')
      )
  );
  const search = (
    <View style={styles.search}>
      <Icon name="search" size={17} color={Colors.textMuted} />
      <TextInput style={styles.searchInput} value={query} onChangeText={setQuery} placeholder="සොයන්න" placeholderTextColor={Colors.textMuted} accessibilityLabel="Search chats" />
    </View>
  );
  const logo = (
    <View accessibilityRole="header" accessibilityLabel="OnChat">
      <OnChatLogo height={32} />
    </View>
  );
  if (band) {
    const blue = pageHeaderBlue().from;
    const closeSearch = () => {
      setSearching(false);
      setQuery('');
    };
    const count = (done: boolean) => all.filter((t) => !!t.done === done).length;
    return (
      <Sheet visible={visible} title="" onClose={onClose} overlay={overlay} fullScreen bare noBar>
        {/* The Activity page's header, measured the same: title row, pill tabs, icon chips on one blue band. */}
        <View style={[styles.band, { backgroundColor: blue }]}>
          {/* The title row folds away as the list scrolls (Activity's header does the same); the tabs stay. */}
          <Animated.View style={{ overflow: 'hidden', height: fold.interpolate({ inputRange: [0, 58], outputRange: [58, 0], extrapolate: 'clamp' }), opacity: fold.interpolate({ inputRange: [0, 40], outputRange: [1, 0], extrapolate: 'clamp' }) }}>
          <View style={styles.titleRow}>
            <Pressable style={styles.bandIcon} onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back">
              <Icon name="arrow-left" size={22} color="#ffffff" />
            </Pressable>
            {searching ? (
              <View style={styles.searchOnBand}>
                <TextInput style={[styles.searchInput, { outlineStyle: 'none' } as object]} value={query} onChangeText={setQuery} autoFocus placeholder="සොයන්න" placeholderTextColor={Colors.textMuted} accessibilityLabel="Search chats" />
              </View>
            ) : (
              <View style={styles.titleLogo}>
                {logo}
              </View>
            )}
            <Pressable style={styles.bandIcon} onPress={() => (searching ? closeSearch() : setSearching(true))} hitSlop={8} accessibilityRole="button" accessibilityLabel={searching ? 'Close search' : 'Open search'}>
              <Icon name={searching ? 'x' : 'search'} size={22} color="#ffffff" />
            </Pressable>
          </View>
          </Animated.View>
          <View style={styles.bandNav}>
            <SegmentTabs
              pills
              equal
              radius={12}
              items={[
                { id: 'current' as const, label: 'පවතින', count: count(false) },
                { id: 'done' as const, label: 'අවසන්', count: count(true) },
              ]}
              value={tab}
              onChange={setTab}
            />
          </View>
        </View>
        <ScrollView style={styles.page} contentContainerStyle={[styles.pageBody, threads.length === 0 && !!renderEmpty && styles.pageEmpty]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} scrollEventThrottle={16} onScroll={(e) => fold.setValue(e.nativeEvent.contentOffset.y)}>
          {/* The kinds of chat sit on the page itself, under the blue band, as in Activity: soft pills, the open one navy; they scroll away with the list. */}
          <View style={styles.chipsRow}>
            <FilterChips
              pill
              scroll
              items={filters.map((f) => ({ id: f.id, label: f.label, tone: 'blue' as const, icon: f.icon, count: all.filter((t) => inView(f, t) && t.unread > 0).length }))}
              value={filter}
              onChange={(id) => setFilter(id ?? 'all')}
            />
          </View>
          {list}
        </ScrollView>
      </Sheet>
    );
  }
  return (
    <Sheet visible={visible} title="" titleIcon={<View accessibilityRole="header" accessibilityLabel="OnChat"><OnChatLogo height={32} /></View>} onClose={onClose} overlay={overlay} fullScreen>
      {search}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {filters.map((f) => {
          const on = filter === f.id;
          const unread = all.filter((t) => inChip(f, t) && t.unread > 0).length;
          return (
            <Pressable key={f.id} style={[styles.filter, on && styles.filterOn]} onPress={() => setFilter(f.id)} accessibilityLabel={`Show ${f.label}`} accessibilityState={{ selected: on }}>
              {on && <Text style={styles.filterTextOn}>✓</Text>}
              <Text style={[styles.filterText, on && styles.filterTextOn]}>{f.label}</Text>
              {unread > 0 && (
                <View style={[styles.filterBadge, on && styles.filterBadgeOn]}>
                  <Text style={[styles.filterBadgeText, on && styles.filterBadgeTextOn]}>{unread}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
      {list}
    </Sheet>
  );
}

const dark = () => getThemeMode() === 'dark';
const GREEN = '#1c69d4';

const styles = themedStyles(() =>
  StyleSheet.create({
    newTag: { paddingHorizontal: 8, height: 18, borderRadius: 9, justifyContent: 'center', backgroundColor: '#d93025' },
    newTagText: { fontSize: 10.5, fontWeight: '800', color: '#ffffff' },
    mark: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: dark() ? '#3b6fd4' : '#1c69d4' },
    search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, paddingHorizontal: 16, borderRadius: 23, backgroundColor: dark() ? '#2a2f3a' : '#f1f3f4' },
    searchIcon: { fontSize: 15 },
    searchInput: { flex: 1, height: 46, color: Colors.textMain, fontSize: 15.5, fontFamily: FONTS.bodyRegular },
    filters: { gap: 10, paddingTop: 14, paddingBottom: 8, paddingRight: 8 },
    filter: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, height: 32, borderRadius: 8, borderWidth: 1, borderColor: dark() ? '#3c4043' : '#dadce0', backgroundColor: 'transparent' },
    filterOn: { backgroundColor: dark() ? 'rgba(141, 177, 255, 0.16)' : '#e6eefb', borderColor: dark() ? 'rgba(141, 177, 255, 0.3)' : '#d2e3fc' },
    filterText: { fontSize: 14.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    filterTextOn: { color: dark() ? '#8db1ff' : GREEN },
    filterBadge: { position: 'absolute', top: -8, right: -6, minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 6, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: dark() ? '#12161c' : '#ffffff', backgroundColor: dark() ? 'rgba(141, 177, 255, 0.34)' : '#d2e3fc' },
    filterBadgeOn: { backgroundColor: dark() ? 'rgba(141, 177, 255, 0.5)' : '#aecbfa' },
    filterBadgeText: { fontSize: 10, fontWeight: '800', color: dark() ? '#8db1ff' : '#1c69d4' },
    filterBadgeTextOn: {},
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
    // A conversation with unread messages sits on a soft blue tint, so it stands out from the read ones.
    rowUnread: { paddingHorizontal: 10, marginHorizontal: -4, borderRadius: 12, backgroundColor: dark() ? 'rgba(141, 177, 255, 0.12)' : '#e6eefb' },
    rowPressed: { backgroundColor: dark() ? '#2a2f3a' : '#f1f3f4' },
    avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: dark() ? 'rgba(141, 177, 255, 0.16)' : '#e6eefb' },
    avatarEmoji: { fontSize: 15, letterSpacing: 0.5, fontFamily: FONTS.titleBold, color: dark() ? '#8db1ff' : '#1c69d4' },
    body: { flex: 1, gap: 3 },
    line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    name: { flex: 1, fontSize: 14.5, fontFamily: FONTS.titleBold, color: Colors.textMain },
    nameUnread: { fontWeight: '800' },
    time: { fontSize: 10.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    timeUnread: { color: dark() ? '#8db1ff' : GREEN, fontFamily: FONTS.bodySemiBold },
    vehicle: { fontSize: 11, fontFamily: FONTS.bodySemiBold, color: dark() ? '#8db1ff' : '#1c69d4' },
    previewRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
    tick: { fontSize: 11.5, color: GREEN, fontWeight: '700' },
    preview: { flexShrink: 1, marginLeft: 0, fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    previewUnread: { color: Colors.textMain },
    kind: { paddingHorizontal: 5, height: 16, justifyContent: 'center', borderRadius: 4 },
    kindText: { fontSize: 9, fontWeight: '800' },
    badge: { minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 6, backgroundColor: dark() ? '#8db1ff' : GREEN, alignItems: 'center', justifyContent: 'center' },
    badgeText: { fontSize: 10.5, fontWeight: '800', color: dark() ? '#0b1b3a' : '#ffffff' },
    nameLarge: { fontSize: 15.5, lineHeight: 22 },
    // Activity's numbers (top-bar-layout): band 46 / 10 / 6, title row 44 high with 14 under it, 10 under the chips.
    band: { paddingTop: 46, paddingHorizontal: 10, paddingBottom: 6 },
    titleRow: { flexDirection: 'row', alignItems: 'center', minHeight: 58, paddingHorizontal: 6, paddingBottom: 14, gap: 8 },
    titleLogo: { flex: 1, alignItems: 'flex-start' },
    titleText: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: '#ffffff' },
    chipsRow: { marginHorizontal: -10, marginTop: -2 },
    bandIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
    searchOnBand: { flex: 1, height: 40, borderRadius: 20, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: dark() ? '#2a2f3a' : '#ffffff' },
    bandNav: { marginBottom: 6 },
    // An empty page fills the space, and sits at the height Activity's does (clear of where its bottom bar would be).
    pageEmpty: { flexGrow: 1, paddingBottom: 130 },
    page: { flex: 1, backgroundColor: Colors.bgBody },
    pageBody: { paddingHorizontal: 10, paddingTop: 8, paddingBottom: 28, gap: 8 },
    card: { paddingHorizontal: 12, paddingVertical: 6, gap: 2, borderRadius: 26, borderWidth: 1, borderColor: dark() ? Colors.borderColor : '#f3f4f6', backgroundColor: Colors.bgCard, shadowColor: '#0e2a5c', shadowOffset: { width: 0, height: 10 }, shadowOpacity: dark() ? 0.6 : 0.12, shadowRadius: 22, elevation: 4 },
    sectionTitle: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: Colors.textMuted, marginTop: 8 },
    emptyWrap: { gap: 12 },
    emptyAction: { alignSelf: 'center', minHeight: 44, paddingHorizontal: 24, borderRadius: 22, justifyContent: 'center', backgroundColor: dark() ? 'rgba(141, 177, 255, 0.16)' : '#d6e4fa', borderWidth: 1.5, borderColor: '#fcd535' },
    emptyActionText: { fontSize: 14, fontFamily: FONTS.bodySemiBold, color: dark() ? '#8db1ff' : '#0e2a5c' },
    timeLarge: { fontSize: 12 },
    contextLarge: { fontSize: 13, lineHeight: 20 },
    previewLarge: { fontSize: 13.5, lineHeight: 20 },
    kindLarge: { height: 22, paddingHorizontal: 7, borderRadius: 6 },
    kindTextLarge: { fontSize: 12 },
    badgeLarge: { minWidth: 20, height: 20, borderRadius: 10 },
    badgeTextLarge: { fontSize: 12 },
  })
);
