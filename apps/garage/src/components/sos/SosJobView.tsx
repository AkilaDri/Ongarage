import React, { useState } from 'react';
import {
  approvedLines,
  CloseJobSheet,
  ExtraByPhoneSheet,
  HandoverSheet,
  isServiceCategory,
  JobAmount,
  JobButton,
  JobButtonRow,
  JobCallButton,
  JobCardBox,
  JobHero,
  JobLineRow,
  JobOption,
  JobQuote,
  JobText,
  linePriceText,
  linesTotal,
  partMarketPrice,
  PaymentReceivedSheet,
  pendingExtra,
  PhotoStrip,
  SosBill,
  SosFeeBox,
  sosFeesTotal,
  SosJobPage,
  sosJobStep,
  SosRunningTotal,
  SosTotals,
  VoiceNotePlayer,
  workshopBill,
  type DiagnosisLine,
} from '@ongarage/shared';
import { useChat } from '../../context/ChatContext';
import { useGarage } from '../../context/GarageContext';
import { useNotice } from '../../context/NoticeContext';
import { useParts } from '../../context/PartsContext';
import type { Booking } from '../../types';
import { callCustomer } from '../../utils/contact';
import { CancelRequestNote } from '../CancelRequestNote';
import { ChatButton } from '../ChatButton';
import { EstimateSheet } from '../estimate/EstimateSheet';
import { FitRequestNote } from '../FitRequestNote';
import { billOf, PaymentNote } from '../PaymentNote';
import { Toast } from '../Toast';

type SheetId = 'price' | 'extra' | 'extraPhone' | 'handover' | 'close' | 'payment' | 'unpaid' | null;

const HOW: Record<'drive' | 'ownTow' | 'contactTow' | 'onGarage', string> = {
  drive: 'කාර්මිකයා ධාවනය කරගෙන එයි',
  ownTow: 'අපේ ටෝ වාහනයෙන්',
  contactTow: 'ටෝ සේවාවකින්',
  onGarage: 'OnGarage ටෝ රථයකින්',
};

const lineSub = (l: DiagnosisLine) => (l.kind === 'labour' ? 'වැඩ ගාස්තුව' : l.source === 'owner' ? 'කොටස · පාරිභෝගිකයා ගනී' : l.source === 'stock' ? 'කොටස · ගරාජයේ තොගයෙන්' : 'කොටස');
const lineName = (l: DiagnosisLine) => `${l.name}${l.qty > 1 ? ` ×${l.qty}` : ''}`;

/** What the garage does next on a job from an SOS: the words of the button on its card. */
export const sosJobNext = (b: Booking): string => {
  const p = b.progress;
  if (!p || p.cancelRequest) return 'රැකියාව බලන්න';
  switch (p.stage) {
    case 'booked':
      return 'වාහනය ගරාජයට ආවාද?';
    case 'received':
    case 'diagnosing':
      return 'පරීක්ෂා කර මිල දාන්න';
    case 'declined':
      return 'වාහනය ආපසු දෙන්න';
    case 'repairing':
      return 'අලුත්වැඩියාව බලන්න';
    case 'readyForHandover':
      return p.billSharedAt ? 'කේතය ගන්න' : 'බිල යවන්න';
    default:
      return 'රැකියාව බලන්න';
  }
};

/** The garage job an SOS turned into, from the vehicle arriving to one final bill and its payment. */
export const SosJobView: React.FC<{ id: string; onClose: () => void }> = ({ id, onClose }) => {
  const g = useGarage();
  const { requestFor, requestsFor, toOrderFor, ownerPending } = useParts();
  const { logCall } = useChat();
  const { notify } = useNotice();
  const [sheet, setSheet] = useState<SheetId>(null);
  const b = g.bookings.find((x) => x.id === id);
  const p = b?.progress;
  if (!b || !p?.sosFees) return null;

  const close = () => setSheet(null);
  const first = b.customer.name.split(' ')[0];
  const toast = <Toast topOffset={40} />;
  const subject = { title: b.title, vehicle: `${b.vehicle.name} · ${b.vehicle.plate}` };
  const lines = approvedLines(p);
  const bill = p.handover?.bill ?? workshopBill(b.price, p, requestFor(b.id)?.status === 'received' ? b.partsCost : undefined);
  const extra = pendingExtra(p);
  const repair = (all: DiagnosisLine[]) => linesTotal(all.filter((l) => l.source !== 'owner'));
  const toOrder = toOrderFor(b).length;
  const toBuy = ownerPending(b).length;
  const partsPending = requestsFor(b.id).some((r) => r.status !== 'received');
  const blocked = extra
    ? 'තවත් වැඩ ගැන පිළිතුර ලැබුණු පසු අවසන් කළ හැක.'
    : toOrder
      ? `අනුමත කොටස් ${toOrder}ක් තවම ඇණවුම් කර නැත. රැකියා කාඩ්පතේ “කොටස්” පේළියෙන් ඇණවුම් කරන්න.`
      : toBuy
        ? `පාරිභෝගිකයා ගන්නා කොටස් ${toBuy}ක් තවම ලැබී නැත.`
        : undefined;
  const callOwner = <JobCallButton name={first} phone={b.customer.phone} a11y="Call the customer" onCall={() => logCall(b.id)} />;
  const mechanic = g.team.find((m) => m.name === p.sosFees!.technician);

  // The customer has the app (they sent the SOS from it), so the bill goes straight to their page of this job: no share window that can be closed without sending.
  const sendBill = () => {
    g.markBillShared(b.id);
    notify({ icon: '📄', title: `බිල ${first}ට යැව්වා`, body: 'ඔවුන්ගේ OnGarage app එකේ පෙනේ.', tone: 'success' });
  };

  // The job's photos hold both the owner's and the condition photos; the condition photos have their own row.
  const ownerPhotos = (b.job?.photos ?? []).filter((x) => !p.checkInPhotos?.includes(x));
  /** What the owner said and showed on the SOS, and the photos taken before the vehicle was moved. */
  const fromSos = (
    <JobCardBox title="SOS එකෙන් ආ විස්තර">
      {!!b.job?.description && <JobQuote text={b.job.description} />}
      {(b.job?.voiceNotes ?? []).map((n, i) => (
        <VoiceNotePlayer key={n.id} note={n} index={i} />
      ))}
      {ownerPhotos.length > 0 && <PhotoStrip photos={ownerPhotos} height={64} />}
      {!!p.checkInPhotos?.length && <PhotoStrip photos={p.checkInPhotos} height={64} />}
      <JobText>
        {[p.checkInPhotos?.length ? `භාරගත් විට ගත් තත්ත්ව ඡායාරූප ${p.checkInPhotos.length}` : '', p.sosFees.technician ? `කාර්මිකයා: ${p.sosFees.technician}` : ''].filter(Boolean).join(' · ')}
      </JobText>
    </JobCardBox>
  );

  const view = (): { body: React.ReactNode; footer?: React.ReactNode } => {
    if (p.cancelRequest) return { body: <CancelRequestNote booking={b} /> };
    if (b.status === 'cancelled') return { body: <JobHero icon="✕" tone="bad" title="රැකියාව අවලංගුයි" text={b.cancelled?.feeNote} /> };
    switch (p.stage) {
      case 'booked':
        return {
          body: (
            <>
              <JobCardBox title="🚛 වාහනය ගරාජයට එමින්">
                <JobText>{[HOW[p.sosFees!.move], p.sosFees!.paidTow?.name].filter(Boolean).join(' · ')}</JobText>
              </JobCardBox>
              {fromSos}
              <JobCardBox>
                <SosFeeBox progress={p} />
                <JobText>අවසන් බිලට එකතු වේ. දැන් ගෙවීමක් නැත.</JobText>
              </JobCardBox>
              <JobButtonRow>
                {!!mechanic && <JobCallButton name={mechanic.name.split(' ')[0]} phone={mechanic.phone} a11y="Call the technician" />}
                {callOwner}
              </JobButtonRow>
            </>
          ),
          footer: <JobButton label="වාහනය ගරාජයට ආවා" a11y="Vehicle arrived at the garage" onPress={() => g.arriveSosJob(b.id)} />,
        };
      case 'received':
      case 'diagnosing':
        return {
          body: (
            <>
              <JobHero icon="✓" title="වාහනය ගරාජයේ" text="නැවත ඡායාරූප හෝ කේතයක් අවශ්‍ය නැත." />
              {fromSos}
              <JobCardBox>
                <SosFeeBox progress={p} />
              </JobCardBox>
            </>
          ),
          footer: <JobButton label="පරීක්ෂා කර මිල දාන්න" a11y="Check and set the price" onPress={() => setSheet('price')} />,
        };
      case 'awaitingApproval':
        return {
          body: (
            <>
              <JobHero icon="⏳" tone="wait" title={`${first}ගේ පිළිතුර එනතුරු`} text="ඔවුන් එකඟ වූ පසු අලුත්වැඩියාව අරඹන්න." />
              <SosTotals progress={p} repair={repair(p.diagnosis?.lines ?? [])} />
              <JobButtonRow>{callOwner}</JobButtonRow>
            </>
          ),
          footer: <JobButton kind="soft" label="මිල වෙනස් කරන්න" a11y="Change the price" onPress={() => setSheet('price')} />,
        };
      case 'declined':
        return {
          body: (
            <>
              <JobHero icon="✕" tone="bad" title={`${first} අලුත්වැඩියාව එපා කීවා`} text="වාහනය ආපසු දීමට සූදානම් කරන්න." />
              <SosBill progress={p} bill={{ labour: 0, parts: 0, total: sosFeesTotal(p) }} />
              <JobButtonRow>{callOwner}</JobButtonRow>
            </>
          ),
          footer: <JobButton label="වාහනය දීමට සූදානම්" a11y="Vehicle is ready to give back" onPress={() => g.releaseSosJob(b.id)} />,
        };
      case 'repairing':
        return {
          body: (
            <>
              <FitRequestNote booking={b} />
              {p.dispute?.status === 'rework' && (
                <JobCardBox title="🔧 නැවත හදමින්">
                  <JobQuote text={p.dispute.text} />
                </JobCardBox>
              )}
              <JobCardBox title="🔧 අලුත්වැඩියාව">
                {lines.length ? lines.map((l) => <JobLineRow key={l.id} on name={lineName(l)} sub={lineSub(l)} price={linePriceText(l)} />) : <JobText>එකඟ වූ කොටස් හෝ වැඩ නැත.</JobText>}
              </JobCardBox>
              {!!extra && (
                <JobCardBox title={`⏳ තවත් වැඩ · ${first}ගේ පිළිතුර එනතුරු`}>
                  {extra.lines.map((l) => (
                    <JobLineRow key={l.id} name={lineName(l)} sub={lineSub(l)} price={linePriceText(l)} />
                  ))}
                  <JobButton kind="soft" label="දුරකථනයෙන් අහන්න" a11y="Ask by phone" onPress={() => setSheet('extraPhone')} />
                </JobCardBox>
              )}
              <SosRunningTotal progress={p} total={bill.total} />
              {!!blocked && <JobText tone="warn">{blocked}</JobText>}
              {!extra && <JobButton kind="soft" label="+ තවත් වැඩක් හමු වුණා" a11y="More work found" onPress={() => setSheet('extra')} />}
            </>
          ),
          footer: <JobButton label="වැඩේ ඉවරයි" a11y="Repair finished" disabled={!!blocked || partsPending} onPress={() => setSheet('handover')} />,
        };
      case 'readyForHandover':
        return {
          body: (
            <>
              <SosBill progress={p} bill={bill} />
              {!!p.billSharedAt && !p.billOpenedAt && <JobText tone="warn">⏳ {first} බිල බලන තුරු රැඳී සිටින්න. ඉන්පසු කේතය ගන්න.</JobText>}
              {!!p.billOpenedAt && <JobText>{first} බිල බැලුවා. වාහනය දෙන විට කේතය ගන්න.</JobText>}
            </>
          ),
          footer: p.billOpenedAt ? (
            <JobButton label="කේතය ගන්න" a11y="Take the customer's code" onPress={() => setSheet('close')} />
          ) : p.billSharedAt ? (
            <JobButton kind="soft" label="බිල නැවත යවන්න" a11y="Send the bill again" onPress={sendBill} />
          ) : (
            <JobButton label={`බිල ${first}ට යවන්න`} a11y="Send the bill" onPress={sendBill} />
          ),
        };
      case 'disputed':
        return {
          body: (
            <>
              <JobHero icon="!" tone="bad" title={`${first} ගැටලුවක් කීවා`} />
              <JobCardBox>
                <JobQuote text={p.dispute?.text ?? ''} />
              </JobCardBox>
              <JobButtonRow>{callOwner}</JobButtonRow>
            </>
          ),
          footer: <JobButton label="නැවත පරීක්ෂා කර හදන්න" a11y="Check and repair again" onPress={() => g.startRework(b.id)} />,
        };
      default: {
        const total = billOf(b);
        if (!p.payment)
          return {
            body: (
              <>
                <JobAmount label={`${first} ගෙවිය යුතු`} value={total} />
                <JobOption on label="සම්පූර්ණයෙන් ලැබුණා" value={`රු. ${total.toLocaleString('en-US')}`} a11y="Paid in full" onPress={() => undefined} />
                <JobOption label="කොටසක් ලැබුණා" a11y="Part paid" onPress={() => setSheet('payment')} />
                <JobOption label="තවම ගෙවුවේ නැහැ" a11y="Not paid yet" onPress={() => setSheet('unpaid')} />
              </>
            ),
            footer: <JobButton label="සටහන් කරන්න" a11y="Record the payment" onPress={() => g.recordPayment(b.id, { received: total })} />,
          };
        return {
          body: (
            <>
              <JobHero icon="✓" title="රැකියාව අවසන්" />
              <SosBill progress={p} bill={bill} />
              <PaymentNote booking={b} />
              {!!p.warrantyUntil && (
                <JobCardBox title={`🛡️ අලුත්වැඩියාවට මාස ${b.warrantyMonths}ක වගකීම`}>
                  <JobText>SOS සහ අලුත්වැඩියාව එකම රැකියා වාර්තාවක.</JobText>
                </JobCardBox>
              )}
            </>
          ),
          footer: <JobButton label="වසන්න" a11y="Close" onPress={onClose} />,
        };
      }
    }
  };

  const { body, footer } = view();
  const estimate = { jobId: b.id, overlay: toast, subject, ownerPartType: b.job?.sparePart, priceFor: partMarketPrice, viewerCoords: g.profile.coords, hourlyRate: g.profile.hourlyRate, onClose: close };

  return (
    <SosJobPage
      title={`${b.title} · ${b.vehicle.name}`}
      subtitle={`${b.vehicle.plate} · ${b.customer.name}`}
      step={sosJobStep(p.stage)}
      onClose={onClose}
      right={<ChatButton onNavy booking={b} />}
      footer={footer}
      overlay={
        <>
          {toast}
          <EstimateSheet
            {...estimate}
            visible={sheet === 'price'}
            initial={p.stage === 'awaitingApproval' ? p.diagnosis : undefined}
            agreedPrice={b.price}
            agreedLabel="SOS ගාස්තු (එකඟ වූ)"
            onSend={(r) => (p.stage === 'awaitingApproval' ? g.editDiagnosis(b.id, r) : g.sendDiagnosis(b.id, r))}
          />
          <EstimateSheet
            {...estimate}
            extra
            visible={sheet === 'extra'}
            agreedPrice={bill.total}
            onSend={(r) => g.requestExtraWork(b.id, { id: `x-${Date.now()}`, reason: r.findings, photos: r.photos, voiceNotes: r.voiceNotes, lines: r.lines, sentAt: Date.now() })}
          />
          <ExtraByPhoneSheet
            visible={sheet === 'extraPhone'}
            onClose={close}
            overlay={toast}
            extra={extra}
            customerName={b.customer.name}
            onCall={() => {
              callCustomer(b.customer.phone);
              logCall(b.id);
            }}
            onApproveByPhone={(ids) => extra && g.approveExtraByPhone(b.id, extra.id, ids)}
            onWait={() => extra && g.holdExtraForOwner(b.id, extra.id)}
            onDefer={() => extra && g.deferExtraWork(b.id, extra.id)}
          />
          <HandoverSheet
            visible={sheet === 'handover'}
            onClose={close}
            overlay={toast}
            lines={lines}
            bill={bill}
            beforePhotos={p.checkInPhotos}
            partsPending={partsPending}
            blockedReason={blocked}
            serviceForm={isServiceCategory(b.job?.categoryId) ? { subService: b.job?.service } : undefined}
            onSubmit={(r) => g.markReadyForHandover(b.id, r)}
          />
          <CloseJobSheet visible={sheet === 'close'} onClose={close} overlay={toast} expectedCode={p.closeCode} total={bill.total} showSimulatedCode onConfirmed={() => g.closeWorkshopJob(b.id)} />
          <PaymentReceivedSheet visible={sheet === 'payment' || sheet === 'unpaid'} startAmount={sheet === 'unpaid' ? 0 : undefined} onClose={close} overlay={toast} subject={subject} total={billOf(b)} onSubmit={(r) => g.recordPayment(b.id, r)} />
        </>
      }
    >
      {body}
    </SosJobPage>
  );
};
