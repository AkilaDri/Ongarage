import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { breakdownInfo, Colors, FONTS, navy, softCard, themedStyles, LevelBadge } from '@ongarage/shared';
import { REQUEST_TTL_MS, useGarage } from '../../context/GarageContext';
import { useChat } from '../../context/ChatContext';
import { useHomeLayout } from '../../context/HomeLayoutContext';
import { useNotice } from '../../context/NoticeContext';
import { HOME_PRESETS, TILE_INFO, packTiles, type HomeDest, type HomePresetId, type HomeSize, type HomeTileId } from '../../constants/homeLayout';

const GAP = 12;
import { chatTargetOf } from '../ChatButton';
import { SosRequestPopup } from '../sos/SosRequestPopup';
import { SosRequestDetail } from '../sos/SosRequestDetail';
import { DirectReplySheet } from '../DirectReplySheet';
import { customerRows, isDue } from '../../utils/customers';
import type { DirectRequest, SOSRequest } from '../../types';

// The area pop-up shows once per app session (not on every visit to Home).
let areaPopupShown = false;
const UNIT = 72; // one grid row at least; a tile grows to fit its content
const greetingFor = (hour: number) => (hour < 12 ? 'සුභ උදෑසනක්' : hour < 17 ? 'සුභ දහවලක්' : hour < 20 ? 'සුභ සන්ධ්‍යාවක්' : 'සුභ රාත්‍රියක්');
const rs = (n: number) => `රු. ${Math.round(n).toLocaleString('en-US')}`;
const timeOf = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });
const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

// Tints from the approved mock-up: SOS red, Booking amber, level navy, OnMart green.
const TINT: Partial<Record<HomeTileId, { bg: string; border: string }>> = {
  sos: { bg: '#fdecea', border: '#f5b7b1' },
  book: { bg: '#fff8ec', border: '#fde8c4' },
  level: { bg: '#0e2a5c', border: '#0e2a5c' },
  parts: { bg: '#eefbe0', border: '#d4f0b0' },
};

/** The garage's Home: a header with the garage photo (opens the menu) and a grid of tiles the garage can arrange. */
export const GarageHome: React.FC<{ onGo: (d: HomeDest) => void; onOpenDrawer: () => void }> = ({ onGo, onOpenDrawer }) => {
  const { profile, isOpen, setOpen, requests, bookings, directs, bids, level, rating, team, reviews, sosBlocked, openDispatch, declineRequest } = useGarage();
  const { totalUnread, open: openChat } = useChat();
  const { preset, tiles, editing, setEditing, choosePreset, move, resize, remove, add, missing } = useHomeLayout();
  const { notify } = useNotice();
  // SOS: the requests in the garage's area pop up here, and a request opens its detail from the pop-up.
  const [areaNow, setAreaNow] = useState(Date.now());
  const [areaOpen, setAreaOpen] = useState(false);
  const [detail, setDetail] = useState<SOSRequest | null>(null);
  // "පිළිගන්න" on the Booking tile opens the same answer sheet as the booking's own page.
  const [accepting, setAccepting] = useState<DirectRequest | null>(null);
  // A request past its answer time is gone, even before the context's sweep removes it.
  const liveSos = requests.filter((r) => r.requestedAt + REQUEST_TTL_MS > Date.now());
  const inArea = liveSos.filter((r) => r.distanceKm <= profile.coverageKm);
  useEffect(() => {
    const t = setInterval(() => setAreaNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!areaPopupShown && inArea.length > 0) {
      areaPopupShown = true;
      setAreaOpen(true);
    }
  }, [inArea.length]);
  // A tile with no screen yet (dest null) is dimmed and says so; it never opens a blank page.
  const tapTile = (id: HomeTileId) => {
    const meta = TILE_INFO[id];
    if (editing) return;
    if (meta.dest) onGo(meta.dest);
    else notify({ icon: '⏳', title: meta.label, body: 'ඉක්මනින් එනවා', tone: 'primary' });
  };
  const [width, setWidth] = useState(0);
  const [need, setNeed] = useState<Record<string, number>>({});
  const [pickLook, setPickLook] = useState(false);
  const initials = profile.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
  const now = Date.now();
  const open = bookings.filter((b) => b.status !== 'completed' && b.status !== 'cancelled').sort((a, b) => a.scheduledAt - b.scheduledAt);
  const earnedToday = bookings.filter((b) => b.status === 'completed' && b.completedAt && sameDay(b.completedAt, now)).reduce((s, b) => s + b.price, 0);
  // Today's work: booked for today, plus vehicles already in the workshop from earlier.
  const inShop = (b: (typeof open)[number]) => !!b.progress?.receivedAt && b.progress.stage !== 'closed';
  const jobsNow = open.filter((b) => sameDay(b.scheduledAt, now) || inShop(b));
  // Money customers still owe on closed jobs (the same balances as the receivables card).
  const owed = bookings.reduce((s, b) => s + (b.status === 'completed' ? b.progress?.payment?.balance ?? 0 : 0), 0);
  const newDirects = directs.filter((d) => d.status === 'new');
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
      case 'sos': {
        const byTime = [...liveSos].sort((x, y) => x.requestedAt - y.requestedAt);
        const left = (r: SOSRequest) => Math.max(0, Math.round((r.requestedAt + REQUEST_TTL_MS - now) / 1000));
        const clock = (r: SOSRequest) => `${Math.floor(left(r) / 60)}:${String(left(r) % 60).padStart(2, '0')}`;
        const rowsN = tall ? 2 : wide ? 1 : 0;
        return (
          <View style={styles.body}>
            <View style={styles.rowC}>
              <View style={styles.sosDisc}><Text style={styles.sosDiscText}>SOS</Text></View>
              <View style={styles.flex1}>
                <Text style={styles.h3} numberOfLines={2}>{liveSos.length ? `ඉල්ලීම් ${liveSos.length}` : isOpen ? 'ඉල්ලීම් නැත' : 'Offline'}</Text>
                <Text style={styles.small} numberOfLines={2}>{liveSos.length ? 'ඔබට ළඟම ඒවා' : isOpen ? 'බලාපොරොත්තුවෙන්' : 'වසා ඇත'}</Text>
              </View>
              {liveSos.length > 0 && rowsN === 0 && <View style={styles.redPill}><Text style={styles.redPillText}>{clock(byTime[0])}</Text></View>}
            </View>
            {byTime.slice(0, rowsN).map((r) => (
              <View key={r.id} style={styles.listRow}>
                <View style={styles.flex1}>
                  <Text style={styles.rowTitle} numberOfLines={2}>{breakdownInfo(r.breakdownId).label} <Text style={styles.small}>{r.distanceKm.toFixed(1)} km</Text></Text>
                </View>
                <View style={styles.redPill}><Text style={styles.redPillText}>{clock(r)}</Text></View>
              </View>
            ))}
          </View>
        );
      }
      case 'earn':
        return (
          <View style={styles.body}>
            <Lbl />
            <Text style={size === '11' ? styles.mid : styles.big}>{rs(earnedToday)}</Text>
            {tall && earnedToday > 0 && <Bars values={week.map((_, i) => (i === 0 ? earnedToday : 0))} max={Math.max(1, earnedToday)} color="#1c69d4" h={56} />}
          </View>
        );
      case 'bids':
        return (
          <View style={styles.body}>
            <Lbl />
            <Text style={[styles.big, styles.blue]}>{bids.length}</Text>
          </View>
        );
      case 'book': {
        const rowsN = tall ? 2 : wide ? 1 : 0;
        const soon = newDirects.length ? Math.max(0, Math.round((newDirects[0].respondBy - now) / 60000)) : 0;
        return (
          <View style={styles.body}>
            <View style={styles.between}>
              <Text style={styles.h3}>{wide || tall ? 'Booking ඉල්ලීම්' : 'Booking'}</Text>
              <Text style={[styles.big, styles.amber]}>{newDirects.length}</Text>
            </View>
            {newDirects.slice(0, rowsN).map((d, i) => (
              <View key={d.id} style={styles.listRow}>
                <View style={styles.flex1}>
                  <Text style={styles.rowTitle} numberOfLines={2}>{d.customer.name}{d.service ? ' · ' + d.service : ''}</Text>
                  <Text style={styles.small} numberOfLines={1}>{timeOf(d.preferredAt)}</Text>
                </View>
                <View style={styles.amberPill}><Text style={styles.amberPillText}>{`මිනි. ${Math.max(0, Math.round((d.respondBy - now) / 60000))}`}</Text></View>
                <Pressable style={styles.acceptPill} onPress={() => !editing && setAccepting(d)} accessibilityRole="button" accessibilityLabel={i === 0 ? 'Accept booking request' : `Accept booking request: ${d.customer.name}`}>
                  <Text style={styles.acceptText}>පිළිගන්න</Text>
                </Pressable>
              </View>
            ))}
            {rowsN === 0 && !!newDirects.length && (
              <Pressable style={styles.acceptBtn} onPress={() => !editing && setAccepting(newDirects[0])} accessibilityRole="button" accessibilityLabel="Accept booking request">
                <Text style={styles.acceptText}>පිළිගන්න</Text>
              </Pressable>
            )}
            {rowsN === 0 && <Text style={[styles.small, { marginTop: 8 }]} numberOfLines={2}>{newDirects.length ? `මිනි. ${soon} ඇතුළත පිළිතුරු දෙන්න` : 'නව Booking නැත'}</Text>}
          </View>
        );
      }
      case 'jobs':
        return (
          <View style={styles.body}>
            <View style={styles.between}>
              <Text style={styles.h3}>{label}</Text>
              <Text style={styles.link}>{jobsNow.length} ›</Text>
            </View>
            {jobsNow.slice(0, tall ? 3 : 2).map((b) => <Row key={b.id} title={b.title} sub={`${b.customer.name} · ${inShop(b) ? 'ගරාජයේ' : timeOf(b.scheduledAt)}`} />)}
            {!jobsNow.length && <Text style={styles.small} numberOfLines={1}>අද රැකියා නැත</Text>}
          </View>
        );
      case 'recv':
        return (
          <View style={styles.body}>
            <Lbl />
            <Text style={[size === '11' ? styles.mid : styles.big, styles.amber]}>{rs(owed)}</Text>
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
              <Text style={styles.h3}>{label}</Text>
              <Text style={styles.link}>{team.length}</Text>
            </View>
            {team.slice(0, tall ? 3 : 2).map((m) => (
              <View key={m.id} style={styles.listRow}>
                <View style={styles.mini}><Text style={styles.miniText}>{m.name.slice(0, 1)}</Text></View>
                <Text style={[styles.rowTitle, styles.flex1]} numberOfLines={1}>{m.name}</Text>
                <Text style={styles.small} numberOfLines={1}>{m.role}</Text>
              </View>
            ))}
          </View>
        );
      case 'cap':
        return (
          <View style={styles.body}>
            <Lbl />
            <Bars values={week} max={weekMax} color="#1c69d4" />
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
              <Text style={styles.h3}>{label}</Text>
              <Text style={styles.link}>{dueCustomers.length}</Text>
            </View>
            {dueCustomers.slice(0, tall ? 3 : 2).map((c) => (
              <View key={c.name} style={styles.listRow}>
                <Text style={[styles.rowTitle, styles.flex1]} numberOfLines={1}>{c.name}</Text>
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
            {nx ? <Row title={nx.title} sub={`${nx.customer.name} · ${timeOf(nx.scheduledAt)}`} /> : <Text style={styles.small}>රැකියා නැත</Text>}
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
  const empty: Partial<Record<HomeTileId, boolean>> = { sos: !liveSos.length, book: !newDirects.length, jobs: !jobsNow.length, cust: !dueCustomers.length, team: !team.length, earn: !earnedToday };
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

  return (
    <>
    <View style={styles.root}>
      <View style={styles.band}>
        <Pressable style={styles.avatar} onPress={onOpenDrawer} accessibilityRole="button" accessibilityLabel="Open menu">
          {profile.photo ? <Image source={{ uri: profile.photo }} style={styles.avatarImg} /> : <Text style={styles.avatarText}>{initials}</Text>}
          {liveSos.length > 0 && <View style={styles.redDot} />}
          <View style={styles.burger}><Text style={styles.burgerText}>≡</Text></View>
        </Pressable>
        <View style={styles.flex1}>
          <Text style={styles.hi} numberOfLines={1}>{greetingFor(new Date().getHours())}</Text>
          <Text style={styles.name} numberOfLines={1}>{profile.name}</Text>
          <LevelBadge level={level.id} compact />
        </View>
        <Pressable style={styles.online} onPress={() => setOpen(!isOpen)} accessibilityRole="switch" accessibilityLabel={isOpen ? 'Online — tap to go offline' : 'Offline — tap to go online'} accessibilityState={{ checked: isOpen }}>
          <View style={[styles.sw, isOpen && styles.swOn]}><View style={[styles.knob, isOpen && styles.knobOn]} /></View>
          <Text style={styles.onlineText}>{isOpen ? 'විවෘතයි' : 'වසා ඇත'}</Text>
        </Pressable>
      </View>
      <View style={styles.sheet}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={{ height: gridH }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
            {width > 0 && shown.map((t, i) => {
              const p = packed.at[i];
              const tint = TINT[t.id];
              const navyTile = t.id === 'level';
              const meta = TILE_INFO[t.id];
              return (
                <View key={t.id} style={[styles.abs, { left: p.col * (half + GAP), top: rowTop[p.row] }, col(p.c === 2 ? width : half, tileH(p))]}>
                  <Pressable
                    style={[styles.tile, tint && { backgroundColor: tint.bg, borderColor: tint.border }, navyTile && styles.tileNavy, !meta.dest && styles.tileSoon]}
                    onPress={() => tapTile(t.id)}
                    // No button role: tiles hold their own buttons (accept, message), and on the web a button inside a button is invalid HTML.
                    accessibilityLabel={`Home tile: ${meta.label}`}
                  >
                    <View style={editing ? styles.editPad : undefined} onLayout={(e) => { const h = Math.ceil(e.nativeEvent.layout.height) + 24; setNeed((m) => (m[t.id] === h ? m : { ...m, [t.id]: h })); }}>{body(t.id, t.size)}</View>
                  </Pressable>
                  {editing && (
                    <View style={styles.tools}>
                      {([['‹', 'Move earlier', () => move(i, -1)], ['›', 'Move later', () => move(i, 1)], ['⤢', 'Change size', () => resize(i)], ['✕', 'Remove tile', () => remove(i)]] as [string, string, () => void][]).map(([g, l, fn]) => (
                        <Pressable key={l} style={styles.tool} hitSlop={4} onPress={fn} accessibilityRole="button" accessibilityLabel={`${l}: ${meta.label}`}>
                          <Text style={[styles.toolText, g === '✕' && styles.red]}>{g}</Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
          {pickLook && (
            <View style={styles.looks}>
              {(Object.keys(HOME_PRESETS) as HomePresetId[]).map((p) => (
                <Pressable key={p} style={[styles.lookOpt, preset === p && styles.lookOptOn]} onPress={() => { choosePreset(p); setPickLook(false); }} accessibilityRole="button" accessibilityLabel={`Home layout: ${HOME_PRESETS[p].name}`} accessibilityState={{ selected: preset === p }}>
                  <Text style={styles.rowTitle}>{HOME_PRESETS[p].name}</Text>
                  <Text style={styles.small}>{HOME_PRESETS[p].about}</Text>
                </Pressable>
              ))}
            </View>
          )}
          <View style={styles.presetRow}>
            <Pressable style={styles.look} onPress={() => setPickLook(!pickLook)} accessibilityRole="button" accessibilityLabel="Choose Home layout" accessibilityState={{ expanded: pickLook }}>
              <Text style={styles.lookText} numberOfLines={1}>▦ පෙනුම: <Text style={styles.bold}>{HOME_PRESETS[preset].name}</Text></Text>
              <Text style={styles.lookText}>{pickLook ? '⌃' : '⌄'}</Text>
            </Pressable>
            <Pressable style={[styles.editBtn, editing && styles.chipOn]} onPress={() => setEditing(!editing)} accessibilityRole="button" accessibilityLabel={editing ? 'Finish editing Home' : 'Edit Home'}>
              <Text style={[styles.chipText, editing && styles.chipTextOn]}>{editing ? 'ඉවරයි' : 'සකසන්න'}</Text>
            </Pressable>
          </View>
          <Pressable style={styles.addTile} onPress={() => setEditing(true)} accessibilityRole="button" accessibilityLabel="Add or rearrange tiles">
            <Text style={styles.addTileText}>＋ ටයිල් එක් කරන්න · තැන් මාරු කරන්න</Text>
          </Pressable>
          {editing && missing.length > 0 && (
            <View style={styles.addRow}>
              {missing.map((id) => (
                <Pressable key={id} style={styles.chip} onPress={() => add(id)} accessibilityRole="button" accessibilityLabel={`Add tile: ${TILE_INFO[id].label}`}>
                  <Text style={styles.chipText}>+ {TILE_INFO[id].label}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    </View>
      <DirectReplySheet request={accepting} mode="accept" onClose={() => setAccepting(null)} />
      <SosRequestPopup
        visible={areaOpen}
        requests={inArea}
        now={areaNow}
        rangeKm={profile.coverageKm}
        onPick={(r) => { setAreaOpen(false); setTimeout(() => setDetail(r), 350); }}
        onClose={() => setAreaOpen(false)}
      />
      <SosRequestDetail
        visible={detail !== null}
        request={detail}
        now={areaNow}
        blocked={!!sosBlocked}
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
    editPad: { paddingTop: 40 },
    bold: { fontFamily: FONTS.bodyBold },
    abs: { position: 'absolute' },
    band: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32, backgroundColor: navy(), borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
    avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fcd535', borderWidth: 2, borderColor: '#fcd535', alignItems: 'center', justifyContent: 'center' },
    avatarImg: { width: 52, height: 52, borderRadius: 26 },
    acceptBtn: { minHeight: 44, borderRadius: 999, backgroundColor: '#16a34a', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
    acceptText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    redPill: { minHeight: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#d92d20', alignItems: 'center', justifyContent: 'center' },
    redPillText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    amberPill: { minHeight: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#fde8c4', alignItems: 'center', justifyContent: 'center' },
    amberPillText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: '#a85b00' },
    acceptPill: { minHeight: 44, minWidth: 44, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#16a34a', alignItems: 'center', justifyContent: 'center' },
    msgPill: { minHeight: 44, minWidth: 44, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#e8f0fc', alignItems: 'center', justifyContent: 'center' },
    msgText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#1c69d4' },
    avatarText: { fontSize: 15, fontFamily: FONTS.bodyBold, color: '#0e2a5c' },
    redDot: { position: 'absolute', top: -2, right: -2, width: 14, height: 14, borderRadius: 7, backgroundColor: '#d92d20', borderWidth: 2, borderColor: '#ffffff' },
    burger: { position: 'absolute', right: -4, bottom: -4, width: 20, height: 20, borderRadius: 10, backgroundColor: '#0e2a5c', borderWidth: 2, borderColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
    burgerText: { fontSize: 12, lineHeight: 14, color: '#ffffff', fontFamily: FONTS.bodyBold },
    hi: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: '#dbe4f5' },
    name: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    online: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center', gap: 4 },
    sw: { width: 40, height: 24, borderRadius: 12, backgroundColor: '#64748b', padding: 2, justifyContent: 'center' },
    swOn: { backgroundColor: '#22c55e' },
    knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#ffffff' },
    knobOn: { alignSelf: 'flex-end' },
    onlineText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
    sheet: { flex: 1, marginTop: -20, borderTopLeftRadius: 26, borderTopRightRadius: 26, overflow: 'hidden', backgroundColor: Colors.bgBody },
    scroll: { padding: 16, paddingBottom: 120 },
    presetRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
    look: { flex: 1, height: 44, borderRadius: 22, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, ...softCard() },
    lookText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMain, flexShrink: 1 },
    looks: { gap: 8, marginTop: 12 },
    lookOpt: { borderRadius: 16, padding: 12, ...softCard() },
    lookOptOn: { borderColor: '#1c69d4' },
    chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', ...softCard() },
    editBtn: { height: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', ...softCard(), borderColor: '#fcd535', borderWidth: 1.5 },
    chipOn: { backgroundColor: '#0e2a5c', borderColor: '#0e2a5c' },
    chipText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    chipTextOn: { color: '#ffffff' },
    tile: { flex: 1, ...softCard(), borderRadius: 22, paddingHorizontal: 16, paddingVertical: 12, justifyContent: 'center' },
    tileNavy: { backgroundColor: '#0e2a5c' },
    tileSoon: { opacity: 0.55 },
    label: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    small: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    h3: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    big: { fontSize: 24, lineHeight: 32, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    mid: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    red: { color: '#d92d20' },
    blue: { color: '#1c69d4' },
    amber: { color: '#a85b00' },
    green: { color: '#008254' },
    link: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: '#1c69d4' },
    onNavyMuted: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: '#dbe4f5' },
    onNavyYellow: { fontSize: 17, lineHeight: 24, fontFamily: FONTS.bodyBold, color: '#fcd535', marginTop: 4 },
    rowC: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 4 },
    between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    sosDisc: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#d92d20', alignItems: 'center', justifyContent: 'center' },
    sosDiscText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    listRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4, borderTopWidth: 1, borderTopColor: Colors.borderColor },
    rowTitle: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    rowRight: { flexShrink: 0, fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    mini: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#e6eefb', alignItems: 'center', justifyContent: 'center' },
    miniText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#0e2a5c' },
    bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, marginTop: 8 },
    bar: { flex: 1, borderRadius: 4 },
    quick: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
    qa: { alignItems: 'center', minWidth: 44, minHeight: 44, gap: 4 },
    qDisc: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#e6eefb', alignItems: 'center', justifyContent: 'center' },
    qEmoji: { fontSize: 17, lineHeight: 24 },
    tools: { position: 'absolute', top: 4, right: 4, flexDirection: 'row', gap: 4 },
    tool: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.borderColor, alignItems: 'center', justifyContent: 'center' },
    toolText: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    addTile: { marginTop: 12, minHeight: 48, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#94a3b8', alignItems: 'center', justifyContent: 'center' },
    addTileText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: '#1c69d4' },
    addRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  }),
  { exactType: true },
);
