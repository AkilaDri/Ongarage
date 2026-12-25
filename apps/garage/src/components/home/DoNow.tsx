import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { breakdownInfo, Colors, FONTS, paymentDue, PaymentReceivedSheet, softCard, softFill, themedStyles } from '@ongarage/shared';
import { REQUEST_TTL_MS, useGarage } from '../../context/GarageContext';
import { useParts } from '../../context/PartsContext';
import { useMart } from '../../context/MartContext';
import { useChat } from '../../context/ChatContext';
import { chatTargetOf } from '../ChatButton';
import { billOf } from '../PaymentNote';
import { useHomeLayout } from '../../context/HomeLayoutContext';
import { dayWord, timeOf, whenText } from '../../utils/homeWhen';
import { firstName, freeForSos, inShop, isBusyDay } from '../../utils/today';
import { sosTimeLeft } from '../../utils/sosClock';
import { Toast } from '../Toast';
import type { HomeDest } from '../../constants/homeLayout';
import type { Booking, DirectRequest, SOSRequest } from '../../types';

const SHOWN = 3;
const UNRECORDED_MS = 48 * 60 * 60 * 1000;
const money = (n: number) => `රු. ${Math.round(n).toLocaleString('en-US')}`;

type Tone = 'sos' | 'book' | 'job' | 'pay';
type Item = { key: string; tone: Tone; tag: string; title: string; sub: string; urgent?: boolean; button: string; label: string; act: () => void };

/**
 * Everything waiting on the garage right now, most urgent first: jobs with no mechanic (team), booking requests, SOS, what a customer asked on a job, parts that arrived, money to take.
 * On a busy day bookings lead and SOS is one of the rows. On a day with no booking or workshop job, SOS leads as a large card, or the garage is asked once whether to take SOS.
 * It sits above the tiles in every layout and cannot be removed, so an urgent item is never hidden by the arrangement.
 */
export const DoNow: React.FC<{
  now: number;
  onSos: (r: SOSRequest) => void;
  onBook: (d: DirectRequest) => void;
  onGo: (d: HomeDest) => void;
  onOpenParts: (requestId: string) => void;
  onAssign: (b: Booking) => void;
}> = ({ now, onSos, onBook, onGo, onOpenParts, onAssign }) => {
  const { profile, requests, directs, bookings, activeJobs, team, crew, isOpen, sosOn, setSosOn, declineRequest, recordPayment, collectPayment } = useGarage();
  const { delegates, sosAskDone, dismissSosAsk } = useHomeLayout();
  const { orders, requests: partRequests } = useParts();
  const { purchases } = useMart();
  const { open: openChat } = useChat();
  const [all, setAll] = useState(false);
  const [paying, setPaying] = useState<Booking | null>(null);

  const busy = isBusyDay(bookings, directs, now);
  const items: Item[] = [];
  let toAssign = 0;
  if (delegates) {
    const tomorrowEnd = new Date(now).setHours(47, 59, 59, 999);
    bookings
      .filter((b) => b.status !== 'completed' && b.status !== 'cancelled' && !b.assignedTechId && (b.scheduledAt <= tomorrowEnd || inShop(b)))
      .sort((a, b) => a.scheduledAt - b.scheduledAt)
      .forEach((b) =>
        items.push({ key: `assign-${b.id}`, tone: 'job', tag: '!', title: b.title, sub: `කාර්මිකයෙක් නැත · ${inShop(b) ? 'ගරාජයේ' : whenText(b.scheduledAt)}`, button: 'පවරන්න', label: `Assign a mechanic: ${b.customer.name}`, act: () => onAssign(b) })
      );
    toAssign = items.length;
  }
  directs.filter((d) => d.status === 'new').sort((a, b) => a.respondBy - b.respondBy).forEach((d, i) =>
    items.push({
      key: d.id, tone: 'book', tag: timeOf(d.preferredAt),
      title: `${d.customer.name}${d.service ? ' · ' + d.service : ''}`,
      sub: `${dayWord(d.preferredAt, now)} · මිනි. ${Math.max(0, Math.round((d.respondBy - now) / 60000))} ඇතුළත පිළිතුරු දෙන්න`,
      button: 'පිළිගන්න', label: i === 0 ? 'Accept booking request' : `Accept booking request: ${d.customer.name}`, act: () => onBook(d),
    })
  );
  // The first booking request has a deadline too: it stays within the three, after one job to assign.
  if (toAssign > 1 && items.length > toAssign) items.splice(1, 0, ...items.splice(toAssign, 1));
  const sos = sosOn ? requests.filter((r) => r.requestedAt + REQUEST_TTL_MS > now && r.distanceKm <= profile.coverageKm).sort((a, b) => a.requestedAt - b.requestedAt) : [];
  const first = sos[0];
  // One request opens here; with more, the SOS page lists them all.
  const viewSos = () => (sos.length > 1 ? onGo('sos') : onSos(first));
  const free = first && delegates ? freeForSos(team, bookings, crew.onJobIds) : undefined;
  const more = sos.length > 1 ? ` · තව ${sos.length - 1}` : '';
  const sosSub = !first ? '' : delegates ? `${sosTimeLeft(first.requestedAt, now)} · ${free ? `${firstName(free)} නිදහස්` : 'කවුරුත් නිදහස් නැත'}${more}` : `පිළිතුරු දීමට ${sosTimeLeft(first.requestedAt, now)}${more}`;
  const sosTitle = first ? `${breakdownInfo(first.breakdownId).label} · ${first.distanceKm.toFixed(1)} km` : '';
  // With nothing booked today the SOS request is the day's work: a large card. Otherwise it is a row, kept within the three shown.
  const large = !!first && !busy;
  if (first && busy) items.splice(Math.min(2, items.length), 0, { key: first.id, tone: 'sos', tag: 'SOS', urgent: true, title: sosTitle, sub: sosSub, button: 'බලන්න', label: 'View SOS request', act: viewSos });
  const jobItem = (b: Booking, what: string, title: string, dest: HomeDest) =>
    items.push({ key: `${what}-${b.id}`, tone: 'job', tag: '!', title, sub: `${b.title} · ${b.customer.name}`, button: 'බලන්න', label: `View ${what}: ${b.customer.name}`, act: () => onGo(dest) });
  for (const b of bookings) {
    const p = b.progress;
    if (!p || b.status === 'cancelled') continue;
    if (p.cancelRequest?.status === 'requested') jobItem(b, 'cancel request', 'අවලංගු කිරීමේ ඉල්ලීමක්', 'schedule');
    if (p.warrantyClaim?.status === 'open') jobItem(b, 'warranty claim', 'වගකීම් ඉල්ලීමක්', 'jobs');
    if (p.fitRequests?.some((f) => f.status === 'requested')) jobItem(b, 'fit request', 'වෙනත් කොටසක් සවි කිරීමේ ඉල්ලීමක්', 'schedule');
  }
  for (const o of orders.filter((x) => x.status === 'arrived')) {
    const r = partRequests.find((x) => x.id === o.requestId);
    items.push({ key: o.id, tone: 'job', tag: '⚙', title: 'කොටස් ලැබිලා', sub: r ? `${r.lines.map((l) => l.name).join(', ')} · ${r.vehicle.plate}` : 'පරීක්ෂා කර ලබාගන්න', button: 'බලන්න', label: 'View arrived parts', act: () => onOpenParts(o.requestId) });
  }
  for (const m of purchases.filter((x) => x.stage === 'arrived' && x.delivery?.toGarage)) {
    items.push({ key: m.purchase.id, tone: 'job', tag: '⚙', title: 'OnMart කොටස ලැබිලා', sub: m.brief.name, button: 'බලන්න', label: `View arrived part: ${m.brief.name}`, act: () => onGo('parts') });
  }
  for (const b of bookings) {
    const p = b.progress;
    if (b.status !== 'completed' || p?.stage !== 'closed') continue;
    const pay = p.payment;
    if (!pay) {
      if (now - (p.closedAt ?? 0) < UNRECORDED_MS)
        items.push({ key: `record-${b.id}`, tone: 'pay', tag: 'රු.', title: `${money(billOf(b))} ගෙවීම සටහන් කරන්න`, sub: `${b.customer.name} · ${b.title}`, button: 'සටහන් කරන්න', label: `Record payment: ${b.customer.name}`, act: () => setPaying(b) });
      continue;
    }
    if (pay.balance <= 0) continue;
    const due = paymentDue(pay);
    const answer = pay.claim?.status === 'pending' || pay.newDate === 'pending';
    if (answer) {
      items.push({ key: `pay-${b.id}`, tone: 'pay', tag: 'රු.', title: 'ගෙවීම ගැන පිළිතුරක් ඕනේ', sub: `${b.customer.name} · ${money(pay.balance)}`, button: 'බලන්න', label: `View payment: ${b.customer.name}`, act: () => openChat(chatTargetOf(b)) });
    } else if ((due === 'today' || due === 'overdue') && pay.confirm !== 'disputed' && !pay.missedAt) {
      items.push({ key: `pay-${b.id}`, tone: 'pay', tag: 'රු.', title: `${money(pay.balance)} ලැබිය යුතුයි`, sub: `${b.customer.name} · ${due === 'today' ? 'අද දිනට පොරොන්දුයි' : 'පොරොන්දු දිනය ඉක්මවා ඇත'}`, button: 'ලැබුණා', label: `Payment received: ${b.customer.name}`, act: () => setPaying(b) });
    }
  }

  // What the garage is waiting for from others: shown in one quiet line.
  const approvals =
    activeJobs.filter((d) => d.priceApproval?.status === 'pending').length +
    bookings.filter((b) => b.status !== 'completed' && b.status !== 'cancelled' && (b.progress?.stage === 'awaitingApproval' || b.progress?.extras?.some((e) => !e.decision && !e.noteOnly))).length;
  const coming = orders.filter((o) => o.status === 'confirming' || o.status === 'dispatched').length;
  const waiting = [approvals ? `මිල අනුමැතිය ${approvals}` : '', coming ? `කොටස් ඇණවුම් ${coming}` : ''].filter(Boolean).join(' · ');

  const shown = all ? items : items.slice(0, SHOWN);
  const pay = paying?.progress?.payment;
  return (
    <View style={styles.zone}>
      <View style={styles.head}>
        <Text style={styles.headText} accessibilityRole="header">දැන් කරන්න</Text>
        {!!(items.length || large) && <Text style={styles.headText}>{items.length + (large ? 1 : 0)}</Text>}
      </View>
      {large && (
        <View style={styles.hero}>
          <View style={styles.row}>
            <View style={[styles.tag, styles.tagSos]}><Text style={[styles.tagText, styles.white]}>SOS</Text></View>
            <View style={styles.flex1}>
              <Text style={styles.big} numberOfLines={2}>{sosTitle}</Text>
              <Text style={styles.bigSub} numberOfLines={2}>{sosSub}</Text>
            </View>
          </View>
          <View style={styles.pair}>
            <Pressable style={[styles.btn, styles.ghost, styles.flex1]} onPress={() => declineRequest(first.id)} accessibilityRole="button" accessibilityLabel="Decline SOS request from Home">
              <Text style={[styles.btnText, styles.ghostText]}>මට බැහැ</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.btnRed, styles.wide]} onPress={viewSos} accessibilityRole="button" accessibilityLabel="View SOS request">
              <Text style={[styles.btnText, styles.white]}>බලන්න</Text>
            </Pressable>
          </View>
        </View>
      )}
      {(!!items.length || !large) && (
      <View style={styles.card}>
        {!items.length && (
          <View style={styles.row}>
            <View style={[styles.tag, styles.tagPay]}><Text style={[styles.tagText, styles.tagPayText]}>✓</Text></View>
            <View style={styles.flex1}>
              <Text style={styles.title}>{busy ? 'දැන් කරන්න දෙයක් නැත' : 'හදිසි දෙයක් නැත'}</Text>
              <Text style={styles.sub}>{busy ? 'නව ඉල්ලීම් ආවොත් මෙතැන පෙන්වයි' : 'අද Booking නැත'}</Text>
            </View>
          </View>
        )}
        {shown.map((x, i) => (
          <View key={x.key} style={[styles.row, i > 0 && styles.line]}>
            <View style={[styles.tag, x.tone === 'sos' && styles.tagSos, x.tone === 'book' && styles.tagBook, x.tone === 'pay' && styles.tagPay]}>
              <Text style={[styles.tagText, x.tone === 'sos' && styles.white, x.tone === 'book' && styles.tagBookText, x.tone === 'pay' && styles.tagPayText]} numberOfLines={1}>{x.tag}</Text>
            </View>
            <View style={styles.flex1}>
              <Text style={styles.title} numberOfLines={2}>{x.title}</Text>
              <Text style={[styles.sub, x.urgent && styles.urgent]} numberOfLines={2}>{x.sub}</Text>
            </View>
            <Pressable style={[styles.btn, x.tone === 'sos' && styles.btnRed, x.tone === 'book' && styles.btnGreen]} onPress={x.act} accessibilityRole="button" accessibilityLabel={x.label}>
              <Text style={[styles.btnText, (x.tone === 'sos' || x.tone === 'book') && styles.white]}>{x.button}</Text>
            </Pressable>
          </View>
        ))}
        {items.length > SHOWN && (
          <Pressable style={styles.more} onPress={() => setAll(!all)} accessibilityRole="button" accessibilityLabel={all ? 'Show fewer actions' : 'Show all actions'} accessibilityState={{ expanded: all }}>
            <Text style={styles.moreText}>{all ? 'අඩුවෙන් පෙන්වන්න' : `තව ${items.length - SHOWN} ක් බලන්න`}</Text>
          </Pressable>
        )}
      </View>
      )}
      {isOpen && !busy && !sosOn && !sosAskDone && (
        <View style={styles.askSos}>
          <Text style={styles.big}>අද නිදහස් වගේ</Text>
          <Text style={styles.sub}>SOS ගත්තොත් {profile.coverageKm} km ඇතුළත ඉල්ලීම් එයි</Text>
          <View style={styles.pair}>
            <Pressable style={[styles.btn, styles.ghost]} onPress={dismissSosAsk} accessibilityRole="button" accessibilityLabel="Not taking SOS today">
              <Text style={[styles.btnText, styles.ghostText]}>අද නැහැ</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.btnNavy, styles.flex1]} onPress={() => setSosOn(true)} accessibilityRole="button" accessibilityLabel="Start taking SOS">
              <Text style={[styles.btnText, styles.white]}>SOS ගන්න</Text>
            </Pressable>
          </View>
        </View>
      )}
      {!!waiting && (
        <Pressable style={styles.wait} onPress={() => onGo('schedule')} accessibilityRole="button" accessibilityLabel="View what you are waiting for">
          <Text style={styles.sub}>ඔබ බලා සිටින්නේ: {waiting} ›</Text>
        </Pressable>
      )}
      {!!paying && (
        <PaymentReceivedSheet
          visible
          onClose={() => setPaying(null)}
          overlay={<Toast topOffset={40} />}
          subject={{ title: paying.title, vehicle: `${paying.vehicle.name} · ${paying.vehicle.plate}` }}
          total={pay ? pay.balance : billOf(paying)}
          onSubmit={(r) => (pay ? collectPayment(paying.id, r.received, r.promisedAt) : recordPayment(paying.id, r))}
        />
      )}
    </View>
  );
};

const styles = themedStyles(
  () =>
    StyleSheet.create({
      zone: { marginBottom: 16 },
      head: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 8 },
      headText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
      card: { borderRadius: 22, paddingHorizontal: 16, paddingVertical: 4, ...softCard() },
      row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
      line: { borderTopWidth: 1, borderTopColor: Colors.borderColor },
      flex1: { flex: 1 },
      tag: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#e6eefb', alignItems: 'center', justifyContent: 'center' },
      tagSos: { backgroundColor: '#d92d20' },
      tagBook: { backgroundColor: '#fde8c4' },
      tagPay: { backgroundColor: '#dcfce7' },
      tagText: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyBold, color: '#0e2a5c' },
      tagBookText: { color: '#a85b00' },
      tagPayText: { color: '#166534' },
      title: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
      sub: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
      urgent: { color: '#d92d20', fontFamily: FONTS.bodyBold },
      btn: { minHeight: 44, minWidth: 88, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#e8f0fc', alignItems: 'center', justifyContent: 'center' },
      btnRed: { backgroundColor: '#d92d20' },
      btnGreen: { backgroundColor: '#16a34a' },
      btnText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#1c69d4' },
      white: { color: '#ffffff' },
      hero: { borderRadius: 22, padding: 12, marginBottom: 8, ...softCard(), borderWidth: 2, borderColor: '#d92d20' },
      askSos: { borderRadius: 22, padding: 12, marginTop: 8, ...softCard(), borderWidth: 2, borderColor: '#0e2a5c' },
      big: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.textMain },
      bigSub: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: '#d92d20' },
      pair: { flexDirection: 'row', gap: 8, paddingTop: 8 },
      wide: { flex: 1.6 },
      ghost: { backgroundColor: softFill() },
      ghostText: { color: Colors.textMain },
      btnNavy: { backgroundColor: '#0e2a5c' },
      more: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
      moreText: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: '#1c69d4' },
      wait: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
    }),
  { exactType: true }
);
