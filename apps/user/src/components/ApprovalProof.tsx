import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, sosFeeLines, themedStyles, type DiagnosisLine } from '@ongarage/shared';
import type { OwnerWorkshop } from '../context/WorkshopContext';
import { formatDate, formatTime, money } from '../utils/format';

/** How an approval reached the garage. Anything but the app was written down by the garage, and says so. */
const HOW = { app: '📱 app එකෙන්', phone: '📞 දුරකථනයෙන් · ගරාජය සටහන් කළා', inPerson: '🤝 ගරාජයේදී · ගරාජය සටහන් කළා', other: 'ගරාජය සටහන් කළා' } as const;

/** One approval and what it put on the garage's bill. */
export type ApprovalGroup = {
  title: string;
  /** How and when; empty when the job was billed at the agreed price with no report to approve. */
  proof: string;
  items: { id: string; label: string; price: number }[];
};

/** The garage's bill split by the approval that allowed each item: the groups add up to the bill's total. */
export const approvalGroups = (w: OwnerWorkshop): ApprovalGroup[] => {
  const p = w.progress;
  const when = (t: number) => `${formatDate(t)}, ${formatTime(t)}`;
  const proof = (via: string | undefined, at: number) => `${HOW[(via ?? 'app') as keyof typeof HOW]} · ${when(at)}`;
  // A part the owner bought was paid at the shop: it is not on the garage's bill.
  const billed = (lines: DiagnosisLine[], approved: string[]) =>
    lines.filter((l) => approved.includes(l.id) && l.source !== 'owner').map((l) => ({ id: l.id, label: `${l.name}${l.qty > 1 ? ` ×${l.qty}` : ''}`, price: l.price }));

  const d = p.decision;
  const groups: ApprovalGroup[] = [
    {
      title: d ? 'ඔබ අනුමත කළා' : 'එකඟ වූ මිල',
      proof: d ? proof(d.via, d.decidedAt) : '',
      items: [...(p.sosFees ? sosFeeLines(p).map((l) => ({ id: l.name, label: l.name, price: l.amount })) : [{ id: 'agreed', label: 'එකඟ වූ වැඩ ගාස්තුව', price: w.agreedPrice }]), ...(d && p.diagnosis ? billed(p.diagnosis.lines, d.approvedLineIds) : [])],
    },
  ];
  for (const x of p.extras ?? []) {
    const items = x.decision ? billed(x.lines, x.decision.approvedLineIds) : [];
    if (items.length) groups.push({ title: `පසුව හමු වූ වැඩ: ${x.reason}`, proof: proof(x.decision!.via, x.decision!.decidedAt), items });
  }
  for (const l of p.handover?.lateLines ?? []) {
    groups.push({ title: 'භාර දීමේදී එක් වූ', proof: proof(l.via, p.handover!.readyAt), items: [{ id: l.id, label: l.name, price: l.price }] });
  }
  if (groups.length > 1) groups[0].title = 'මුලින් අනුමත කළා';
  return groups.map((g, i) => (groups.length > 1 ? { ...g, title: `${i + 1}. ${g.title}` } : g));
};

/** For the receipt, which lists labour and parts apart: one short line per approval, with what it came to. */
export const ApprovalProof: React.FC<{ workshop: OwnerWorkshop }> = ({ workshop }) => (
  <View style={styles.wrap} accessibilityLabel="Approval record">
    {approvalGroups(workshop).map((g) => (
      <Text key={g.title} style={styles.text}>
        {g.title} · {money(g.items.reduce((s, i) => s + i.price, 0))}
        {g.proof ? `\n${g.proof}` : ''}
      </Text>
    ))}
  </View>
);

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { gap: 8 },
    text: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  })
);
