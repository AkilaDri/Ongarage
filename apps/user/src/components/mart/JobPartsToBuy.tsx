import { elevation1, outline } from '../../utils/material';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActionButton, availabilityAt, Colors, FONTS, linesOwnerBuys, martShop, money, themedStyles, softEdge, softFill, softShadow, type DiagnosisLine } from '@ongarage/shared';
import { useWorkshops } from '../../context/WorkshopContext';
import { useChat } from '../../context/ChatContext';
import { useJobPartStatuses } from '../../utils/jobParts';
import { partStatusText } from '../workshop/partStatusText';
import { PartBuySheet } from '../workshop/PartBuySheet';

export type JobPartItem = {
  workshopId: string;
  garageName: string;
  vehicleId?: string;
  line: DiagnosisLine;
  bought?: { shopName: string; amount: number };
};

/** Parts a garage told the owner to buy themselves for a booked job, and the shops it recommended. */
export const useJobPartsToBuy = (): JobPartItem[] => {
  const { workshops } = useWorkshops();
  return Object.values(workshops)
    .filter((w) => w.progress.stage !== 'closed' && w.progress.stage !== 'declined' && !w.progress.cancelled && !w.progress.cancelRequest)
    .flatMap((w) => linesOwnerBuys(w.progress).map((line) => ({ workshopId: w.id, garageName: w.garageName, vehicleId: w.vehicleId, line, bought: w.partsBought?.[line.id] })));
};

/**
 * "Parts to buy for this job": what the garage approved but wants the owner to buy, with the shops it recommended.
 * Compact: a one-line prompt (used outside OnMart) that opens OnMart.
 */
/** The job parts that ask something of the owner now: to ask for, to choose a shop for, to give to the garage, or a wrong one to take back. Once a part is reserved its order card carries it. */
export const useJobPartsNeedingAction = (): JobPartItem[] => {
  const items = useJobPartsToBuy();
  const { workshops } = useWorkshops();
  const statusesOf = useJobPartStatuses();
  return items.filter((i) => {
    const s = statusesOf(workshops[i.workshopId]).find((x) => x.line.id === i.line.id)?.state;
    return s === 'toAsk' || s === 'offers' || s === 'toGive' || s === 'wrong';
  });
};

export const JobPartsToBuy: React.FC<{ onBuy?: (item: JobPartItem) => void; onOpenMart?: () => void; compact?: boolean; /** Only the parts that need the owner now (the Orders page, where a reserved part already has its card). */ needsAction?: boolean }> = ({ onBuy, onOpenMart, compact, needsAction }) => {
  const all = useJobPartsToBuy();
  const needing = useJobPartsNeedingAction();
  const items = needsAction ? needing : all;
  const { openBasket } = useChat();
  const { workshops } = useWorkshops();
  const statusesOf = useJobPartStatuses();
  const statusOf = (i: JobPartItem) => statusesOf(workshops[i.workshopId]).find((s) => s.line.id === i.line.id);
  // The part whose pop-up is open: the same one as on the job card.
  const [openPart, setOpenPart] = useState<{ workshopId: string; lineId: string } | null>(null);
  if (items.length === 0) return null;
  const todo = items.filter((i) => !i.bought && statusOf(i)?.state !== 'held');
  const toAsk = todo.filter((i) => statusOf(i)?.state === 'toAsk');
  // A job with several parts still to buy: one button asks them all of OnMart together.
  const jobsWithMany = [...new Set(toAsk.map((i) => i.workshopId))].filter((wid) => toAsk.filter((i) => i.workshopId === wid).length > 1);

  if (compact) {
    // The warning is only for parts still to be ordered: once one is reserved its order card carries it.
    const toOrder = needing.filter((i) => !i.bought);
    if (toOrder.length === 0) return null;
    return (
      <Pressable style={styles.prompt} onPress={onOpenMart} accessibilityLabel="Parts to buy for your job">
        <Text style={styles.promptText}>⚠️ ඔබ OnMart හි මිලදී ගත යුතුය - {toOrder.map((i) => i.line.name).join(', ')} ›</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>⚠️ ඔබ OnMart හි මිලදී ගත යුතුය{todo.length ? ` - ${todo.map((i) => i.line.name).join(', ')}` : ''}</Text>
      <Text style={styles.sub}>ගරාජය මෙම කොටස් ඔබම මිලදී ගන්න කියා ඇත — නැත්නම් අලුත්වැඩියාව ප්‍රමාද වේ. ඔවුන් නිර්දේශ කළ වෙළඳසැල් පහත තියෙනවා.</Text>
      {!!onBuy && jobsWithMany.map((wid) => (
        <ActionButton key={wid} label={`${toAsk.find((i) => i.workshopId === wid)!.garageName} · කොටස් ${toAsk.filter((i) => i.workshopId === wid).length} ම මිල ඉල්ලන්න`} icon="🛍️" variant="primary" compact onPress={() => openBasket(wid)} />
      ))}
      {items.map((i) => (
        <View key={`${i.workshopId}:${i.line.id}`} style={styles.item}>
          <View style={styles.rowBetween}>
            <Text style={styles.name} numberOfLines={1}>
              🔩 {i.line.name} ×{i.line.qty} · {i.line.partType}
            </Text>
            <Text style={styles.sub}>{i.garageName}</Text>
          </View>
          {!!i.line.partNo && <Text style={styles.sub}>කොටස් අංකය: {i.line.partNo}</Text>}
          {statusOf(i)?.state === 'done' && i.bought ? (
            <Text style={styles.done}>
              ✓ {i.bought.shopName} වෙතින් මිලදී ගත්තා · {money(i.bought.amount)}
            </Text>
          ) : (
            <>
              {(i.line.recommendedShopIds ?? []).map((id) => {
                const shop = martShop(id);
                const a = shop?.liveStock ? availabilityAt(id, i.line.name, i.line.partType ?? 'GarageChoice') : undefined;
                return (
                  <Text key={id} style={styles.shop} numberOfLines={1}>
                    🤝 {shop?.name ?? id}
                    {shop ? ` · ${shop.distanceKm < 10 ? shop.distanceKm.toFixed(1) : Math.round(shop.distanceKm)} km` : ''}
                    {shop?.liveStock ? (a ? ` · ✓ ${money(a.price)}` : ' · තොගයේ නැත') : ''}
                  </Text>
                );
              })}
              {(() => {
                const s = statusOf(i);
                if (!s) return null;
                if (s.state === 'toAsk') return !!onBuy && <ActionButton label="මිල ඉල්ලන්න" icon="🛍️" variant="primary" compact onPress={() => openBasket(i.workshopId)} />;
                return (
                  <>
                    <Text style={styles.shop}>{partStatusText(s)}</Text>
                    {s.state !== 'held' && s.state !== 'reserved' && <ActionButton label="විස්තර සහ ඊළඟ පියවර" variant="ghost" compact onPress={() => setOpenPart({ workshopId: i.workshopId, lineId: i.line.id })} />}
                  </>
                );
              })()}
            </>
          )}
        </View>
      ))}
      <PartBuySheet workshop={openPart ? workshops[openPart.workshopId] : null} lineId={openPart?.lineId ?? null} onClose={() => setOpenPart(null)} />
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    // The same modern card as OnMart's "My requests" (the amber outline stays: it is a must-buy warning).
    card: { gap: 8, padding: 12, borderRadius: 24, backgroundColor: Colors.bgCard, borderWidth: 1.5, borderColor: 'rgba(245, 158, 11, 0.7)', shadowColor: '#0f172a', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 18, elevation: 3 },
    title: { fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.warning, lineHeight: 20 },
    sub: { fontSize: 10.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, lineHeight: 16 },
    item: { gap: 6, padding: 12, borderRadius: 16, backgroundColor: softFill(), borderWidth: 1, borderColor: softEdge() },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    name: { flex: 1, fontSize: 12.5, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    shop: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.primary },
    done: { fontSize: 11.5, fontFamily: FONTS.bodySemiBold, color: Colors.successText },
    prompt: { padding: 14, borderRadius: 18, backgroundColor: 'rgba(245, 158, 11, 0.12)', borderWidth: 1, borderColor: 'rgba(245, 158, 11, 0.45)' },
    promptText: { fontSize: 12.5, fontFamily: FONTS.bodyBold, color: Colors.warning, lineHeight: 18 },
  })
);
