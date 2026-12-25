import React, { useEffect, useRef, useState } from 'react';
import { earnedOf } from '../../utils/income';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, navy, softCard, themedStyles, Sheet } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';
import { useChat } from '../../context/ChatContext';
import { useHomeLayout } from '../../context/HomeLayoutContext';
import { useNotice } from '../../context/NoticeContext';
import { HOME_PRESETS, TILE_INFO, packTiles, type HomeDest, type HomeLook, type HomePresetId, type HomeSize, type HomeTileId } from '../../constants/homeLayout';

const GAP = 12;
import { chatTargetOf } from '../ChatButton';
import { SosRequestDetail } from '../sos/SosRequestDetail';
import { DirectReplySheet } from '../DirectReplySheet';
import { customerRows, isDue } from '../../utils/customers';
import { agoText, dayWord, timeOf, whenText } from '../../utils/homeWhen';
import { AssignSheet } from '../AssignSheet';
import { sosVehiclesOf, VEHICLE_CHIPS } from '../sos/sosVehicles';
import { RunningSosJobs } from './RunningSosJobs';
import { DoNow } from './DoNow';
import { SosSwitchCard } from './SosSwitchCard';
import { TeamBlock } from './TeamBlock';
import { EditBar } from './EditBar';
import { callCustomer, openDirections } from '../../utils/contact';
import type { Booking, DirectRequest, SOSRequest } from '../../types';

const UNIT = 72; // one grid row at least; a tile grows to fit its content
const rs = (n: number) => `රු. ${Math.round(n).toLocaleString('en-US')}`;
const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

// Tints from the approved mock-up: level navy, OnMart green.
const TINT: Partial<Record<HomeTileId, { bg: string; border: string }>> = {
  level: { bg: '#0e2a5c', border: '#0e2a5c' },
  parts: { bg: '#eefbe0', border: '#d4f0b0' },
};
/** The garage's Home: a header with the garage photo (opens the menu), what needs doing now, and a grid of tiles the garage can arrange. */
export const GarageHome: React.FC<{ onGo: (d: HomeDest) => void; onOpenDrawer: () => void; onOpenParts: (requestId: string) => void; /** True while the page is scrolling, false once it has stopped. */ onScrolling: (on: boolean) => void }> = ({ onGo, onOpenDrawer, onOpenParts, onScrolling }) => {
  // The floating chat button sits half off the edge while it would cover a box: while the page moves, and at rest anywhere but the end (which has clear space for it).
  const scrolling = useRef(false);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const size = useRef({ view: 0, content: 0, y: 0 });
  const tell = () => {
    const { view, content, y } = size.current;
    onScrolling(scrolling.current || (view > 0 && content - view - y > 24));
  };
  const onScroll = () => {
    scrolling.current = true;
    tell();
    clearTimeout(stopTimer.current);
    stopTimer.current = setTimeout(() => {
      scrolling.current = false;
      tell();
    }, 500);
  };
  useEffect(() => () => clearTimeout(stopTimer.current), []);
  const { profile, isOpen, toggleOpen, bookings, bids, level, rating, team, crew, reviews, sosOn, sosBlocked, openDispatch, declineRequest } = useGarage();
  const { totalUnread, open: openChat } = useChat();
  const { look, tiles, hasMine, askKind, delegates, setKind, editing, setEditing, choose, move, setSize, remove, add, reset, snapshot, missing } = useHomeLayout();
  const { notify } = useNotice();
  // The clock the SOS countdown is read against, and the SOS request whose detail is open.
  const [areaNow, setAreaNow] = useState(Date.now());
  const [detail, setDetail] = useState<SOSRequest | null>(null);
  // "පිළිගන්න" on the Booking tile opens the same answer sheet as the booking's own page.
  const [accepting, setAccepting] = useState<DirectRequest | null>(null);
  const [assigning, setAssigning] = useState<Booking | null>(null);
  useEffect(() => {
    const t = setInterval(() => setAreaNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  // A tile with no screen yet (dest null) is dimmed and says so; it never opens a blank page.
  const tapTile = (id: HomeTileId) => {
    const meta = TILE_INFO[id];
    if (editing) return;
    if (meta.dest) onGo(meta.dest);
    else notify({ icon: '⏳', title: meta.label, body: 'ඉක්මනින් එනවා', tone: 'primary' });
  };
  // Edit mode: the selected box, the "add a box" list, and the last removal or reset that can be undone.
  const [selected, setSelected] = useState<HomeTileId | null>(null);
  const [adding, setAdding] = useState(false);
  const [undo, setUndo] = useState<{ text: string; run: () => void } | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const [viewH, setViewH] = useState(0);
  const scrollAt = useRef(0);
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(t);
  }, [undo]);
  const startEditing = () => {
    setSelected(null);
    setAdding(false);
    setUndo(null);
    setPickLook(false);
    setEditing(true);
  };
  const stopEditing = () => {
    setEditing(false);
    if (look === 'mine') notify({ icon: '✓', title: 'ඔබේ පිළිවෙළ සුරැකුණා', body: '“මගේ පෙනුම” ලෙස තබා ඇත.', tone: 'success' });
  };
  const [width, setWidth] = useState(0);
  const [need, setNeed] = useState<Record<string, number>>({});
  const [pickLook, setPickLook] = useState(false);
  const initials = profile.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
  const now = Date.now();
  const open = bookings.filter((b) => b.status !== 'completed' && b.status !== 'cancelled').sort((a, b) => a.scheduledAt - b.scheduledAt);
  const earnedToday = bookings.filter((b) => b.status === 'completed' && b.completedAt && sameDay(b.completedAt, now)).reduce((s, b) => s + earnedOf(b), 0);
  // Today's work: booked for today, plus vehicles already in the workshop from earlier.
  const inShop = (b: (typeof open)[number]) => !!b.progress?.receivedAt && b.progress.stage !== 'closed';
  const jobsNow = open.filter((b) => sameDay(b.scheduledAt, now) || inShop(b));
  // Money customers still owe on closed jobs (the same balances as the receivables card).
  const owed = bookings.reduce((s, b) => s + (b.status === 'completed' ? b.progress?.payment?.balance ?? 0 : 0), 0);
  const unassigned = open.filter((b) => !b.assignedTechId);
  const vehiclesIn = open.filter(inShop);
  const sentBids = bids.filter((b) => b.status === 'pending').length;
  const completedToday = bookings.filter((b) => b.status === 'completed' && b.completedAt && sameDay(b.completedAt, now));
  const sosToday = completedToday.filter((b) => b.source === 'sos').length;
  const owing = bookings.filter((b) => b.status === 'completed' && (b.progress?.payment?.balance ?? 0) > 0).length;
  const week = Array.from({ length: 7 }, (_, d) => open.filter((b) => sameDay(b.scheduledAt, now + d * 86400000)).length);
  const weekMax = Math.max(1, ...week);
  const dueCustomers = customerRows(bookings).filter(isDue);

  const col = (w: number, h: number) => ({ width: w, height: h });
  const half = Math.max(0, (width - GAP) / 2);

  const Bars = ({ values, max, color, h = 40 }: { values: number[]; max: number; color: string; h?: number }) => (
    <View style={[styles.bars, { height: h }]}>
      {values.map((v, i) => (
        <View key={i} style={[styles.bar, { height: Math.max(4, (v / max) * h), backgroundColor: color }]} />
      ))}
    </View>
  );
  const Row = ({ title, sub, right }: { title: string; sub?: string; right?: string }) => (
    <View style={styles.listRow}>
      <View style={styles.flex1}>
        <Text style={styles.rowTitle} numberOfLines={1}>{title}</Text>
        {!!sub && <Text style={styles.small} numberOfLines={1}>{sub}</Text>}
      </View>
      {!!right && <Text style={styles.rowRight}>{right}</Text>}
    </View>
  );

  const body = (id: HomeTileId, size: HomeSize) => {
    const label = TILE_INFO[id].label;
    const Lbl = ({ light }: { light?: boolean }) => <Text style={[styles.label, light && styles.onNavyMuted]}>{label}</Text>;
    const wide = size[0] === '2';
    const tall = size[1] === '2';
    switch (id) {
      case 'earn':
        if (!earnedToday) return <View style={styles.body}><Lbl /><Text style={styles.small} numberOfLines={1}>තවම නැත</Text></View>;
        return (
          <View style={styles.body}>
            <Lbl />
            <Text style={size === '11' ? styles.mid : styles.big}>{rs(earnedToday)}</Text>
            <Text style={styles.small} numberOfLines={1}>අවසන් කළ රැකියා {completedToday.length}</Text>
          </View>
        );
      case 'bids':
        if (!sentBids) return <View style={styles.body}><Lbl /><Text style={styles.small} numberOfLines={1}>ලංසු නැත</Text></View>;
        return (
          <View style={styles.body}>
            <Lbl />
            <Text style={[styles.big, styles.blue]}>{sentBids}</Text>
            <Text style={styles.small} numberOfLines={1}>පිළිතුරු බලා</Text>
          </View>
        );
      case 'jobs':
        return (
          <View style={styles.body}>
            <View style={styles.between}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.link}>{jobsNow.length} ›</Text>
            </View>
            {jobsNow.slice(0, tall ? 3 : 2).map((b) => <Row key={b.id} title={b.title} sub={`${b.customer.name} · ${inShop(b) ? 'ගරාජයේ' : timeOf(b.scheduledAt)}`} />)}
            {!jobsNow.length && <Text style={styles.small} numberOfLines={1}>අද රැකියා නැත</Text>}
          </View>
        );
      case 'recv':
        if (!owed) return <View style={styles.body}><Lbl /><Text style={styles.small} numberOfLines={1}>ලැබිය යුතු මුදල් නැත</Text></View>;
        return (
          <View style={styles.body}>
            <Lbl />
            <Text style={[size === '11' ? styles.mid : styles.big, styles.amber]}>{rs(owed)}</Text>
            <Text style={styles.small} numberOfLines={1}>පාරිභෝගිකයන් {owing}</Text>
          </View>
        );
      case 'level':
        return (
          <View style={styles.body}>
            <Text style={styles.onNavyMuted}>{level.icon} {level.name} · ★ {rating.average.toFixed(1)}</Text>
            <Text style={styles.onNavyYellow}>Reviews {reviews.length}</Text>
          </View>
        );
      case 'team':
        return (
          <View style={styles.body}>
            <View style={styles.between}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.link}>{team.length}</Text>
            </View>
            {team.slice(0, tall ? 5 : 2).map((m) => {
              const current = vehiclesIn.find((x) => x.assignedTechId === m.id);
              const next = open.find((x) => x.assignedTechId === m.id);
              const busy = !!current || crew.onJobIds.includes(m.id);
              const doing = current ? `${current.title} · ${current.vehicle.plate}` : busy ? 'SOS රැකියාවක' : next ? `ඊළඟ: ${whenText(next.scheduledAt)}` : m.role;
              return (
                <View key={m.id} style={styles.listRow}>
                  <View style={styles.mini}><Text style={styles.miniText}>{m.name.slice(0, 1)}</Text></View>
                  <View style={styles.flex1}>
                    <Text style={styles.rowTitle} numberOfLines={1}>{m.name}</Text>
                    <Text style={styles.small} numberOfLines={1}>{doing}</Text>
                  </View>
                  <View style={[styles.state, busy ? styles.stateBusy : styles.stateFree]}>
                    <Text style={[styles.stateText, busy ? styles.stateBusyText : styles.stateFreeText]}>{busy ? 'වැඩක' : 'නිදහස්'}</Text>
                  </View>
                </View>
              );
            })}
            {!team.length && <Text style={styles.small}>කණ්ඩායමේ කාර්මිකයන් නැත</Text>}
          </View>
        );
      case 'unassigned':
        if (!unassigned.length) return <View style={styles.body}><Lbl /><Text style={styles.small} numberOfLines={1}>සියලු රැකියා පවරා ඇත</Text></View>;
        return (
          <View style={styles.body}>
            <View style={styles.between}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.link}>{unassigned.length}</Text>
            </View>
            {unassigned.slice(0, tall ? 3 : 1).map((x) => (
              <View key={x.id} style={styles.listRow}>
                <View style={styles.flex1}>
                  <Text style={styles.rowTitle} numberOfLines={1}>{x.title}</Text>
                  <Text style={styles.small} numberOfLines={1}>{x.customer.name} · {whenText(x.scheduledAt)}</Text>
                </View>
                <Pressable style={styles.msgPill} onPress={() => !editing && setAssigning(x)} accessibilityRole="button" accessibilityLabel={`Assign a mechanic: ${x.customer.name}`}>
                  <Text style={styles.msgText}>පවරන්න</Text>
                </Pressable>
              </View>
            ))}
          </View>
        );
      case 'inshop':
        if (!vehiclesIn.length) return <View style={styles.body}><Lbl /><Text style={styles.small} numberOfLines={1}>වාහන නැත</Text></View>;
        return (
          <View style={styles.body}>
            <Lbl />
            <Text style={styles.big}>{vehiclesIn.length}</Text>
            <Text style={styles.small} numberOfLines={1}>{vehiclesIn[0]?.title ?? 'වාහන නැත'}</Text>
          </View>
        );
      case 'sosstat': {
        const kinds = VEHICLE_CHIPS.filter((c) => sosVehiclesOf(profile).includes(c.id)).map((c) => c.label);
        const live = sosOn && !sosBlocked;
        return (
          <View style={styles.body}>
            <View style={styles.between}>
              <Text style={styles.label}>{label}</Text>
              <Text style={[styles.small, live && styles.green]}>{live ? 'සක්‍රියයි' : 'නවතා ඇත'}</Text>
            </View>
            <View style={styles.listRow}>
              <View style={styles.flex1}>
                <Text style={styles.rowTitle}>සේවා පරාසය {profile.coverageKm} km</Text>
                <Text style={styles.small} numberOfLines={2}>{kinds.length ? kinds.join(', ') : 'සියලු වාහන වර්ග'}</Text>
              </View>
              <Pressable style={styles.msgPill} onPress={() => !editing && onGo('sos')} accessibilityRole="button" accessibilityLabel="Change SOS settings">
                <Text style={styles.msgText}>වෙනස් කරන්න</Text>
              </Pressable>
            </View>
          </View>
        );
      }
      case 'sostoday':
        if (!sosToday) return <View style={styles.body}><Lbl /><Text style={styles.small} numberOfLines={1}>තවම නැත</Text></View>;
        return (
          <View style={styles.body}>
            <Lbl />
            <Text style={styles.big}>{sosToday}</Text>
            <Text style={styles.small} numberOfLines={1}>අවසන් කළ</Text>
          </View>
        );
      case 'cap':
        return (
          <View style={styles.body}>
            <Lbl />
            <View style={styles.bars}>
              {week.map((v, i) => (
                <View key={i} style={styles.day}>
                  <Text style={styles.small}>{v}</Text>
                  <View style={[styles.bar, { height: 4 + (v / weekMax) * 40 }]} />
                  <Text style={styles.small}>{dayWord(now + i * 86400000, now)}</Text>
                </View>
              ))}
            </View>
          </View>
        );
      case 'msg':
        return (
          <View style={styles.body}>
            <Lbl />
            <Text style={[styles.big, totalUnread > 0 && styles.red]}>{totalUnread}</Text>
          </View>
        );
      case 'cust':
        return (
          <View style={styles.body}>
            <View style={styles.between}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.link}>{dueCustomers.length}</Text>
            </View>
            {dueCustomers.slice(0, tall ? 3 : 2).map((c) => (
              <View key={c.name} style={styles.listRow}>
                <View style={styles.flex1}>
                  <Text style={styles.rowTitle} numberOfLines={1}>{c.name}</Text>
                  <Text style={styles.small} numberOfLines={1}>{c.latest.title} · {agoText(c.lastVisit)}</Text>
                </View>
                <Pressable style={styles.msgPill} onPress={() => !editing && openChat(chatTargetOf(c.latest))} accessibilityRole="button" accessibilityLabel={`Message ${c.name}`}>
                  <Text style={styles.msgText}>පණිවිඩය</Text>
                </Pressable>
              </View>
            ))}
            {!dueCustomers.length && <Text style={styles.small} numberOfLines={1}>දැනට කවුරුත් නැත</Text>}
          </View>
        );
      case 'next': {
        const nx = open.find((b) => b.scheduledAt >= now) ?? open[0];
        return (
          <View style={styles.body}>
            <Lbl />
            {nx ? <Row title={nx.title} sub={`${nx.customer.name} · ${nx.vehicle.name} · ${inShop(nx) ? 'ගරාජයේ' : whenText(nx.scheduledAt)}`} /> : <Text style={styles.small}>රැකියා නැත</Text>}
            {!!nx && wide && (
              <View style={styles.pair}>
                <Pressable style={[styles.msgPill, styles.flex1]} onPress={() => !editing && callCustomer(nx.customer.phone)} accessibilityRole="button" accessibilityLabel={`Call ${nx.customer.name}`}>
                  <Text style={styles.msgText}>අමතන්න</Text>
                </Pressable>
                {nx.doorstep ? (
                  <Pressable style={[styles.msgPill, styles.flex1]} onPress={() => !editing && openDirections(nx, profile)} accessibilityRole="button" accessibilityLabel={`Directions to ${nx.customer.name}`}>
                    <Text style={styles.msgText}>මග</Text>
                  </Pressable>
                ) : (
                  <Pressable style={[styles.msgPill, styles.flex1]} onPress={() => !editing && openChat(chatTargetOf(nx))} accessibilityRole="button" accessibilityLabel={`Message ${nx.customer.name}`}>
                    <Text style={styles.msgText}>පණිවිඩය</Text>
                  </Pressable>
                )}
              </View>
            )}
          </View>
        );
      }
      case 'parts':
        return (
          <View style={styles.body}>
            <Lbl />
            <Text style={[styles.big, styles.green]}>OnMart</Text>
          </View>
        );
      default:
        return (
          <View style={styles.quick}>
            {([['🚗', 'වාහනයක්', 'schedule'], ['💰', 'ගෙවීමක්', 'activity'], ['📅', 'Booking', 'schedule'], ['💬', 'පණිවිඩ', 'chat']] as [string, string, HomeDest][]).map(([e, l, d]) => (
              <Pressable key={l} style={styles.qa} onPress={() => !editing && onGo(d)} accessibilityRole="button" accessibilityLabel={`Quick action: ${l}`}>
                <View style={styles.qDisc}><Text style={styles.qEmoji}>{e}</Text></View>
                <Text style={styles.small}>{l}</Text>
              </Pressable>
            ))}
          </View>
        );
    }
  };

  // A tall tile with nothing to list shrinks to one row (not while editing, so a size change can be seen).
  const empty: Partial<Record<HomeTileId, boolean>> = { jobs: !jobsNow.length, cust: !dueCustomers.length, team: !team.length, unassigned: !unassigned.length };
  const shown = editing ? tiles : tiles.map((t) => (t.size[1] === '2' && empty[t.id] ? { ...t, size: `${t.size[0]}1` as HomeSize } : t));
  const packed = packTiles(shown);
  // Row heights follow content: a tile needs its measured height; spanning tiles share it across their rows.
  const rowH: number[] = Array.from({ length: packed.rows }, () => UNIT);
  shown.forEach((t, i) => {
    const p = packed.at[i];
    const n = need[t.id] ?? 0;
    const per = (n - (p.r - 1) * GAP) / p.r;
    for (let k = 0; k < p.r; k++) rowH[p.row + k] = Math.max(rowH[p.row + k], Math.ceil(per));
  });
  const rowTop = rowH.map((_, k) => rowH.slice(0, k).reduce((a, b) => a + b + GAP, 0));
  const tileH = (p: { row: number; r: number }) => rowH.slice(p.row, p.row + p.r).reduce((a, b) => a + b, 0) + (p.r - 1) * GAP;
  const gridH = packed.rows ? rowH.reduce((a, b) => a + b, 0) + (packed.rows - 1) * GAP : 0;
  const at = selected ? shown.findIndex((t) => t.id === selected) : -1;
  // The bar takes the bottom of the screen: keep the selected box in view above it.
  const selTop = at >= 0 ? 16 + rowTop[packed.at[at].row] : -1;
  const selH = at >= 0 ? tileH(packed.at[at]) : 0;
  useEffect(() => {
    if (!editing || selTop < 0 || !viewH) return;
    const y = scrollAt.current;
    if (selTop < y) scrollRef.current?.scrollTo({ y: selTop - 16, animated: true });
    else if (selTop + selH > y + viewH) scrollRef.current?.scrollTo({ y: selTop + selH - viewH + 16, animated: true });
  }, [editing, selTop, selH, viewH]);

  return (
    <>
    <View style={styles.root}>
      {editing ? (
        <View style={styles.band}>
          <View style={styles.flex1}>
            <Text style={styles.name} accessibilityRole="header">මුල් පිටුව සකසන්න</Text>
            <Text style={styles.hi}>“දැන් කරන්න” කොටස සැමවිටම ඉහළින් තිබේ</Text>
          </View>
          <Pressable style={styles.done} onPress={stopEditing} accessibilityRole="button" accessibilityLabel="Finish editing Home">
            <Text style={styles.doneText}>ඉවරයි</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.band}>
          <Pressable style={styles.avatar} onPress={onOpenDrawer} accessibilityRole="button" accessibilityLabel="Open menu">
            {profile.photo ? <Image source={{ uri: profile.photo }} style={styles.avatarImg} /> : <Text style={styles.avatarText}>{initials}</Text>}
            <View style={styles.burger}><Text style={styles.burgerText}>≡</Text></View>
          </Pressable>
          {/* One quiet line, so the work below is what the eye finds first. Level and rating are in the menu. */}
          <Text style={[styles.garageName, styles.flex1]} numberOfLines={2} accessibilityRole="header">{profile.name}</Text>
          <Pressable style={[styles.online, !isOpen && styles.onlineOff]} onPress={toggleOpen} accessibilityRole="switch" accessibilityLabel={isOpen ? 'Online — tap to go offline' : 'Offline — tap to go online'} accessibilityState={{ checked: isOpen }}>
            <View style={[styles.dot, !isOpen && styles.dotOff]} />
            <Text style={[styles.onlineText, !isOpen && styles.onlineTextOff]}>{isOpen ? 'විවෘතයි' : 'වසා ඇත'}</Text>
          </Pressable>
        </View>
      )}
      <View style={styles.sheet}>
        <ScrollView ref={scrollRef} contentContainerStyle={[styles.scroll, editing && styles.scrollEditing]} showsVerticalScrollIndicator={false} onLayout={(e) => { const h = e.nativeEvent.layout.height; size.current.view = h; setViewH(h); tell(); }} onContentSizeChange={(_, h) => { size.current.content = h; tell(); }} onScroll={(e) => { scrollAt.current = size.current.y = e.nativeEvent.contentOffset.y; onScroll(); }} scrollEventThrottle={16}>
          {!editing && (
            <>
              {!isOpen && <View style={styles.closed}><Text style={styles.closedText}>{sosOn ? 'ගරාජය වසා ඇත · SOS තවම ගනී' : 'ගරාජය වසා ඇත · SOS නවතා ඇත'}</Text></View>}
              <RunningSosJobs />
              <DoNow now={areaNow} onSos={setDetail} onBook={setAccepting} onGo={onGo} onOpenParts={onOpenParts} onAssign={setAssigning} />
              <SosSwitchCard />
              {delegates && <TeamBlock onOpen={() => onGo('team')} />}
              <Text style={styles.zoneHead} accessibilityRole="header">මගේ කොටස්</Text>
            </>
          )}
          <View style={{ height: gridH }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
            {width > 0 && shown.map((t, i) => {
              const p = packed.at[i];
              const tint = TINT[t.id];
              const navyTile = t.id === 'level';
              const meta = TILE_INFO[t.id];
              return (
                <View key={t.id} style={[styles.abs, { left: p.col * (half + GAP), top: rowTop[p.row] }, col(p.c === 2 ? width : half, tileH(p))]}>
                  <Pressable
                    style={[styles.tile, tint && { backgroundColor: tint.bg, borderColor: tint.border }, navyTile && styles.tileNavy, !meta.dest && styles.tileSoon, editing && styles.tileEditing, editing && selected === t.id && styles.tileSelected]}
                    onPress={() => {
                      if (!editing) return tapTile(t.id);
                      setAdding(false);
                      setSelected(selected === t.id ? null : t.id);
                    }}
                    // No button role: tiles hold their own buttons (accept, message), and on the web a button inside a button is invalid HTML.
                    accessibilityLabel={`${editing ? 'Select tile' : 'Home tile'}: ${meta.label}`}
                    accessibilityState={editing ? { selected: selected === t.id } : undefined}
                  >
                    {/* While editing, a tap anywhere on the box selects it: its own buttons are off. */}
                    <View pointerEvents={editing ? 'none' : 'auto'} onLayout={(e) => { const h = Math.ceil(e.nativeEvent.layout.height) + 24; setNeed((m) => (m[t.id] === h ? m : { ...m, [t.id]: h })); }}>{body(t.id, t.size)}</View>
                  </Pressable>
                </View>
              );
            })}
          </View>
          {!editing && (
            <>
              <View style={styles.presetRow}>
                <Pressable style={styles.look} onPress={() => setPickLook(true)} accessibilityRole="button" accessibilityLabel="Choose Home layout" accessibilityState={{ expanded: pickLook }}>
                  <Text style={styles.lookText} numberOfLines={1}>▦ පෙනුම: <Text style={styles.bold}>{look === 'mine' ? 'මගේ පෙනුම' : HOME_PRESETS[look].name}</Text></Text>
                  <Text style={styles.lookText}>⌄</Text>
                </Pressable>
                <Pressable style={styles.editBtn} onPress={() => startEditing()} accessibilityRole="button" accessibilityLabel="Edit Home">
                  <Text style={styles.chipText}>සකසන්න</Text>
                </Pressable>
              </View>
            </>
          )}
        </ScrollView>
        {editing && (
          <EditBar
            selected={at >= 0 ? { id: shown[at].id, size: shown[at].size, first: at === 0, last: at === shown.length - 1 } : undefined}
            adding={adding}
            missing={missing}
            undoText={undo?.text}
            onUndo={() => { undo?.run(); setUndo(null); }}
            onClose={() => { setSelected(null); setAdding(false); }}
            onMove={(d) => move(at, d)}
            onSize={(size) => setSize(at, size)}
            onRemove={() => {
              setUndo({ text: `${TILE_INFO[shown[at].id].label} ඉවත් කළා`, run: snapshot() });
              remove(at);
              setSelected(null);
            }}
            onAddOpen={() => setAdding(true)}
            onAdd={(id) => { add(id); setAdding(false); setSelected(id); }}
            onReset={() => { setUndo({ text: 'මුල් පිළිවෙළට ගත්තා', run: snapshot() }); reset(); }}
          />
        )}
      </View>
    </View>
      <Sheet visible={pickLook} title="මුල් පිටුවේ පෙනුම" subtitle="“දැන් කරන්න” කොටස හැම පෙනුමකම ඉහළින් තිබේ" onClose={() => setPickLook(false)} noDividers>
        <View style={styles.askList}>
          {([...Object.keys(HOME_PRESETS), ...(hasMine ? ['mine'] : [])] as HomeLook[]).map((p) => {
            const meta = p === 'mine' ? { name: 'මගේ පෙනුම', about: 'ඔබ සකසූ කොටස්' } : HOME_PRESETS[p as HomePresetId];
            return (
              <Pressable key={p} style={[styles.lookOpt, look === p && styles.lookOptOn]} onPress={() => { choose(p); setPickLook(false); }} accessibilityRole="button" accessibilityLabel={`Home layout: ${meta.name}`} accessibilityState={{ selected: look === p }}>
                <Text style={styles.rowTitle}>{meta.name}</Text>
                <Text style={styles.small}>{meta.about}</Text>
              </Pressable>
            );
          })}
        </View>
      </Sheet>
      <DirectReplySheet request={accepting} mode="accept" onClose={() => setAccepting(null)} />
      <AssignSheet booking={assigning} onClose={() => setAssigning(null)} />
      <Sheet visible={askKind} title="" onClose={() => setKind(false)} noDividers>
        {/* Three levels: the question, what answering it does, then the reassurance. (No Sheet title, so the sheet puts its ✕ in the corner.) */}
        <View style={styles.askHead}>
          <Text style={styles.askTitle} accessibilityRole="header">{'ඔබ කාර්මිකයන්ට\nමුළු රැකියා පවරනවද?'}</Text>
          <Text style={styles.askWhat}>මුල් පිටුව ඒ අනුව සැකසේ.</Text>
          <Text style={styles.small}>මෙය පසුව වෙනස් කළ හැක.</Text>
        </View>
        <View style={styles.askList}>
        {(Object.keys(HOME_PRESETS) as HomePresetId[]).map((p) => (
          <Pressable key={p} style={styles.lookOpt} onPress={() => setKind(p === 'team')} accessibilityRole="button" accessibilityLabel={`Garage kind: ${HOME_PRESETS[p].name}`}>
            <Text style={styles.rowTitle}>{HOME_PRESETS[p].ask}</Text>
          </Pressable>
        ))}
        </View>
      </Sheet>
      <SosRequestDetail
        visible={detail !== null}
        request={detail}
        now={areaNow}
        blocked={!!sosBlocked}
        blockedReason={sosBlocked}
        onAccept={(id) => { setDetail(null); openDispatch(id); }}
        onDecline={(id) => { setDetail(null); declineRequest(id); }}
        onClose={() => setDetail(null)}
      />
    </>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: navy() },
    flex1: { flex: 1 },
    body: {},
    bold: { fontFamily: FONTS.bodyBold },
    abs: { position: 'absolute' },
    band: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 24, paddingBottom: 40, backgroundColor: navy(), borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
    avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#fcd535', borderWidth: 2, borderColor: '#fcd535', alignItems: 'center', justifyContent: 'center' },
    avatarImg: { width: 44, height: 44, borderRadius: 22 },
    msgPill: { minHeight: 44, minWidth: 44, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#e8f0fc', alignItems: 'center', justifyContent: 'center' },
    msgText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#1c69d4' },
    avatarText: { fontSize: 15, fontFamily: FONTS.bodyBold, color: '#0e2a5c' },
    burger: { position: 'absolute', right: -4, bottom: -4, width: 20, height: 20, borderRadius: 10, backgroundColor: '#0e2a5c', borderWidth: 2, borderColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
    burgerText: { fontSize: 12, lineHeight: 14, color: '#ffffff', fontFamily: FONTS.bodyBold },
    hi: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: '#dbe4f5' },
    name: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    online: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255, 255, 255, 0.14)' },
    onlineOff: { backgroundColor: '#fde8c4' },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#22c55e' },
    dotOff: { backgroundColor: '#a85b00' },
    onlineText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
    onlineTextOff: { color: '#a85b00' },
    garageName: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    sheet: { flex: 1, marginTop: -20, borderTopLeftRadius: 26, borderTopRightRadius: 26, overflow: 'hidden', backgroundColor: Colors.bgBody },
    scroll: { padding: 16, paddingBottom: 120 },
    presetRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
    look: { flex: 1, height: 44, borderRadius: 22, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, ...softCard() },
    lookText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMain, flexShrink: 1 },
    askList: { gap: 8 },
    scrollEditing: { paddingBottom: 16 },
    tileEditing: { borderWidth: 2 },
    tileSelected: { borderWidth: 2, borderColor: '#1c69d4' },
    done: { minHeight: 44, paddingHorizontal: 24, borderRadius: 999, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
    doneText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#0e2a5c' },
    askHead: { paddingRight: 40, marginBottom: 8 },
    askTitle: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    askWhat: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMain, marginTop: 8 },
    lookOpt: { borderRadius: 16, padding: 12, ...softCard() },
    lookOptOn: { borderColor: '#1c69d4' },
    editBtn: { height: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', ...softCard(), borderColor: '#fcd535', borderWidth: 1.5 },
    chipText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    tile: { flex: 1, ...softCard(), borderRadius: 22, paddingHorizontal: 16, paddingVertical: 12, justifyContent: 'center' },
    tileNavy: { backgroundColor: '#0e2a5c' },
    tileSoon: { opacity: 0.55 },
    label: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    small: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    big: { fontSize: 24, lineHeight: 32, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    mid: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    red: { color: '#d92d20' },
    blue: { color: '#1c69d4' },
    amber: { color: '#a85b00' },
    green: { color: '#008254' },
    link: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: '#1c69d4' },
    onNavyMuted: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: '#dbe4f5' },
    onNavyYellow: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#fcd535', marginTop: 4 },
    between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    listRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4, borderTopWidth: 1, borderTopColor: Colors.borderColor },
    rowTitle: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    rowRight: { flexShrink: 0, fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    mini: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#e6eefb', alignItems: 'center', justifyContent: 'center' },
    miniText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#0e2a5c' },
    bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, marginTop: 8 },
    day: { flex: 1, alignItems: 'center', gap: 4 },
    bar: { alignSelf: 'stretch', borderRadius: 8, backgroundColor: '#1c69d4' },
    state: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
    stateBusy: { backgroundColor: '#fde8c4' },
    stateFree: { backgroundColor: '#dcfce7' },
    stateText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold },
    stateBusyText: { color: '#a85b00' },
    stateFreeText: { color: '#166534' },
    pair: { flexDirection: 'row', gap: 8, marginTop: 8 },
    closed: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 8, marginBottom: 12, backgroundColor: '#fff8ec' },
    closedText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: '#a85b00' },
    zoneHead: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, paddingHorizontal: 4, marginBottom: 8 },
    quick: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
    qa: { alignItems: 'center', minWidth: 44, minHeight: 44, gap: 4 },
    qDisc: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#e6eefb', alignItems: 'center', justifyContent: 'center' },
    qEmoji: { fontSize: 17, lineHeight: 24 },
  }),
  { exactType: true },
);
