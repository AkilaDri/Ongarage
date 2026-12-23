import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActionButton, Colors, FONTS, money, themedStyles, type JobPartsRef } from '@ongarage/shared';
import { useGarage } from '../../context/GarageContext';
import { Sheet } from '../Sheet';
import { resolveGet, SendChoice, WhereChoice, type GetChoice, type GetContext } from './PartDestination';
import { MART_FOREST } from './martPalette';

export type CheckoutItem = { name: string; qty: number; price: number };
type Step = 'for' | 'where' | 'send';

/** What a part is for: a job on the schedule, or the garage's own stock. */
export type CheckoutChoice = ReturnType<typeof resolveGet> & { jobRef?: JobPartsRef };

/**
 * Getting the chosen parts: what they are for (a job or the garage's own stock), where they go and, for a part that is sent,
 * who books the Flash or how the shop is paid. Short steps in one sheet.
 */
export const PartCheckout: React.FC<{
  visible: boolean;
  shopName: string;
  items: CheckoutItem[];
  context: Omit<GetContext, 'workshop'>;
  /** The job the request was made for, when it was. */
  jobRef?: JobPartsRef;
  onClose: () => void;
  onConfirm: (choice: CheckoutChoice) => void;
}> = ({ visible, shopName, items, context, jobRef, onClose, onConfirm }) => {
  const { profile, bookings } = useGarage();
  const [get, setGet] = useState<GetChoice>({});
  const [step, setStep] = useState<Step>('for');
  // The booking the parts are for; null is the garage's own stock.
  const [jobId, setJobId] = useState<string | null>(null);
  useEffect(() => {
    if (!visible) return;
    setGet({});
    setStep('for');
    setJobId(jobRef?.bookingId ?? null);
  }, [visible, jobRef]);

  const jobs = bookings.filter((b) => b.status !== 'completed' && b.status !== 'cancelled' && b.source !== 'sos');
  const job = jobs.find((b) => b.id === jobId);
  const ctx = { ...context, workshop: profile.name };
  const choice = resolveGet(get, ctx);
  const sent = choice.fulfilment === 'delivery';
  const steps: Step[] = ['for', 'where', ...(sent ? (['send'] as Step[]) : [])];
  const at = Math.min(steps.indexOf(step), steps.length - 1);
  const last = at === steps.length - 1;
  const sum = items.reduce((t, i) => t + i.price, 0);
  const total = context.priced ? money(sum + choice.fee) : 'මිල කවුන්ටරයේදී';
  const where = choice.to === 'workshop' ? 'වර්ක්ෂොප් එකට' : 'කවුන්ටරයෙන්';
  const titles: Record<Step, string> = { for: 'කොටස් මොන දේටද?', where: 'කොටස යා යුත්තේ කොහාටද?', send: choice.flash ? 'Flash book කරන්නේ කවුද?' : 'ගෙවන්නේ කොහොමද?' };
  const forJob: JobPartsRef | undefined = job ? { bookingId: job.id, lineId: jobRef?.bookingId === job.id ? jobRef.lineId : 'job', garage: { id: jobRef?.garage.id ?? 'self', name: profile.name }, recommendedShopIds: [] } : undefined;

  return (
    <Sheet
      visible={visible}
      title={shopName}
      subtitle={`${at + 1}/${steps.length} · ${titles[step]}`}
      onClose={onClose}
      footer={
        <View style={styles.footer}>
          {at > 0 && (
            <Pressable style={styles.back} onPress={() => setStep(steps[at - 1])} accessibilityRole="button" accessibilityLabel="Previous step">
              <Text style={styles.backText}>‹</Text>
            </Pressable>
          )}
          <View style={styles.flex1}>
            {last ? (
              <ActionButton label={`වෙන් කරන්න · ${total}`} icon="🔒" variant="primary" onPress={() => onConfirm({ ...choice, jobRef: forJob })} />
            ) : (
              <ActionButton label="ඊළඟ ›" variant="primary" onPress={() => setStep(steps[at + 1])} />
            )}
          </View>
        </View>
      }
    >
      {items.map((i) => (
        <View key={i.name} style={styles.line}>
          <Text style={styles.name}>{i.name} ×{i.qty}</Text>
          <Text style={styles.price}>{i.price ? money(i.price) : 'කවුන්ටරයේදී'}</Text>
        </View>
      ))}
      {step === 'for' && (
        <View style={styles.wrap}>
          <Pressable style={[styles.option, !job && styles.on]} onPress={() => setJobId(null)} accessibilityRole="radio" accessibilityState={{ selected: !job }} accessibilityLabel="For my own stock">
            <View style={styles.flex1}>
              <Text style={styles.title}>📦 මගේ තොගයට</Text>
              <Text style={styles.text}>ජොබ් එකකට සම්බන්ධ නැත</Text>
            </View>
            <View style={[styles.tick, !job && styles.tickOn]}>{!job && <Text style={styles.tickMark}>✓</Text>}</View>
          </Pressable>
          {jobs.map((b) => {
            const on = b.id === jobId;
            return (
              <Pressable key={b.id} style={[styles.option, on && styles.on]} onPress={() => setJobId(b.id)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`For the job ${b.title}`}>
                <View style={styles.flex1}>
                  <Text style={styles.title} numberOfLines={1}>🔧 {b.title}</Text>
                  <Text style={styles.text} numberOfLines={1}>{b.vehicle.name} · {b.customer.name}</Text>
                </View>
                <View style={[styles.tick, on && styles.tickOn]}>{on && <Text style={styles.tickMark}>✓</Text>}</View>
              </Pressable>
            );
          })}
        </View>
      )}
      {step === 'where' && <WhereChoice {...ctx} value={get} onChange={setGet} />}
      {step === 'send' && <SendChoice {...ctx} value={get} onChange={setGet} />}
      <Text style={styles.hint}>{job ? `🔧 ${job.title}` : '📦 මගේ තොගයට'} · {where} · {total}</Text>
    </Sheet>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1, minWidth: 0 },
    footer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    back: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.subtleFill },
    backText: { fontSize: 24, lineHeight: 32, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    wrap: { gap: 12 },
    line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 4 },
    name: { flex: 1, fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    price: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.titleBold, color: Colors.successText },
    option: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, borderWidth: 1.5, borderColor: Colors.subtleBorder, backgroundColor: Colors.bgCard },
    on: { borderColor: MART_FOREST, backgroundColor: Colors.subtleFill },
    tick: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: Colors.subtleBorder, alignItems: 'center', justifyContent: 'center' },
    tickOn: { borderColor: MART_FOREST, backgroundColor: MART_FOREST },
    tickMark: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    title: { fontSize: 15, lineHeight: 22, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    text: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    hint: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
  }),
);
