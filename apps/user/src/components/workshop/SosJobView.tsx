import React, { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import {
  approvedLines,
  awaitsPrice,
  CloseCode,
  directionsUrl,
  JobAmount,
  JobBillRow,
  JobButton,
  JobButtonRow,
  JobCallButton,
  JobCardBox,
  JobHero,
  JobLineRow,
  JobQuote,
  JobText,
  JobTimeline,
  linePriceText,
  linesTotal,
  pendingExtra,
  pendingRecon,
  PhotoStrip,
  SosBill,
  SosFeeBox,
  sosFeesTotal,
  SosJobPage,
  sosJobStep,
  SosTotals,
  workshopBill,
  type DiagnosisLine,
} from '@ongarage/shared';
import { useBookings } from '../../context/BookingsContext';
import { useUserLocation } from '../../context/LocationContext';
import { useVehicles } from '../../context/VehiclesContext';
import { useWorkshops, type OwnerWorkshop } from '../../context/WorkshopContext';
import { money } from '../../utils/format';
import { useJobPartStatuses } from '../../utils/jobParts';
import { ChatButton } from '../ChatButton';
import { Toast } from '../Toast';
import { PaymentStatus } from './PaymentStatus';
import { ProblemSheet } from './ProblemSheet';
import { RatingSheet } from './RatingSheet';
import { ReconSheet } from './ReconSheet';

const STEPS = ['වාහනය භාර දුන්නා', 'ගරාජයට එමින්', 'පරීක්ෂාව සහ මිල', 'අලුත්වැඩියාව', 'බිල, කේතය සහ ගෙවීම'];

const HOW: Record<'drive' | 'ownTow' | 'contactTow' | 'onGarage', string> = {
  drive: 'කාර්මිකයා ධාවනය කරගෙන යයි',
  ownTow: 'ගරාජයේ ටෝ වාහනයෙන්',
  contactTow: 'ටෝ සේවාවකින්',
  onGarage: 'OnGarage ටෝ රථයකින්',
};

/** What the job's page holds for the owner now: the words of the button on its card. */
export const sosJobAsk = (w: OwnerWorkshop): string => {
  const p = w.progress;
  if (p.stage === 'awaitingApproval') return 'මිල බලා පිළිතුරු දෙන්න';
  if (p.stage === 'repairing' && pendingExtra(p)) return 'තවත් වැඩ බලා පිළිතුරු දෙන්න';
  if (p.stage === 'readyForHandover' && p.billSharedAt) return 'බිල බලන්න';
  if (p.stage === 'declined') return 'වාහනය ගන්න';
  if (p.stage === 'closed' && !p.payment) return 'ගරාජයට ගෙවන්න';
  return 'රැකියාව බලන්න';
};

const lineSub = (l: DiagnosisLine) => (awaitsPrice(l) && l.priceKind === 'unknown' ? 'ගරාජය තවම මිල දී නැත' : l.kind === 'labour' ? 'වැඩ ගාස්තුව' : l.source === 'owner' ? 'කොටස · ඔබ OnMart හි ගන්න' : 'කොටස');
const lineName = (l: DiagnosisLine) => `${l.name}${l.qty > 1 ? ` ×${l.qty}` : ''}`;
const canPick = (l: DiagnosisLine) => !(awaitsPrice(l) && l.priceKind === 'unknown');

/** The garage job an SOS turned into, as its owner follows it: the price to agree to, the repair, one final bill, the code and the payment. */
export const SosJobView: React.FC<{ id: string; onClose: () => void; /** Opened from the job's chat: no chat button on the page. */ fromChat?: boolean }> = ({ id, onClose, fromChat }) => {
  const { workshops, approveDiagnosis, declineDiagnosis, decideExtra, openBill, showCloseCode, sayPaid, collectStopped, acknowledgeClosed, escalate } = useWorkshops();
  const { bookings } = useBookings();
  const { findVehicle } = useVehicles();
  const user = useUserLocation();
  const partsOf = useJobPartStatuses();
  const [picked, setPicked] = useState<string[]>([]);
  const [refusing, setRefusing] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [sheet, setSheet] = useState<'problem' | 'rate' | 'recon' | null>(null);
  const w = workshops[id];
  const p = w?.progress;
  const extra = p ? pendingExtra(p) : undefined;
  const stage = p?.stage;

  // What is asked now arrives ticked: the button names the full amount, and any line can be taken out.
  const asked = stage === 'awaitingApproval' ? p?.diagnosis?.lines : extra?.lines;
  useEffect(() => {
    setPicked((asked ?? []).filter(canPick).map((l) => l.id));
    setRefusing(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, extra?.id]);

  // Reading the bill here is what lets the owner's code be made.
  const billHere = stage === 'readyForHandover' && !!p?.billSharedAt;
  useEffect(() => {
    if (billHere && !p?.billOpenedAt) openBill(id);
    if (stage !== 'readyForHandover') setCodeOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [billHere, stage]);

  if (!w || !p?.sosFees) return null;
  const booking = bookings.find((b) => b.id === id);
  const v = w.vehicleId ? findVehicle(w.vehicleId) : undefined;
  const phone = booking?.garage.phone;
  const coords = booking?.garage.coords;
  const bill = p.handover?.bill ?? workshopBill(w.agreedPrice, p);
  const refused = stage === 'declined';
  const toBuy = partsOf(w).filter((s) => s.state !== 'done');
  const close = () => setSheet(null);

  const callGarage = !!phone && <JobCallButton name="ගරාජය" phone={phone} a11y="Call the garage" />;
  const callRow = callGarage ? <JobButtonRow>{callGarage}</JobButtonRow> : undefined;

  /** Lines that can't be done without each other are taken or left together. */
  const toggle = (l: DiagnosisLine) => {
    const ids = (asked ?? []).filter((x) => x.id === l.id || (!!l.linkId && x.linkId === l.linkId)).map((x) => x.id);
    setPicked((prev) => (prev.includes(l.id) ? prev.filter((x) => !ids.includes(x)) : [...prev, ...ids]));
  };
  const lineRows = (lines: DiagnosisLine[]) =>
    lines.map((l) => <JobLineRow key={l.id} on={picked.includes(l.id)} disabled={!canPick(l)} onToggle={() => toggle(l)} name={lineName(l)} sub={lineSub(l)} price={linePriceText(l)} />);
  const pickedTotal = (lines: DiagnosisLine[]) => linesTotal(lines.filter((l) => picked.includes(l.id) && l.source !== 'owner'));

  const view = (): { body: React.ReactNode; footer?: React.ReactNode } => {
    if (p.cancelled) return { body: <JobHero icon="✕" tone="bad" title="රැකියාව අවලංගුයි" text={p.cancelled.feeNote} />, footer: callRow };
    if (p.cancelRequest) return { body: <JobHero icon="⏳" tone="wait" title="අවලංගු කිරීමේ ඉල්ලීම යවා ඇත" text="ගරාජයේ පිළිතුර සහ ගාස්තුව රැකියා කාඩ්පතේ පෙනේ." />, footer: callRow };
    switch (p.stage) {
      case 'booked':
        return {
          body: (
            <>
              <JobCardBox title="🚛 ඔබේ වාහනය ගරාජයට එමින්">
                <JobText>{[HOW[p.sosFees!.move], p.sosFees!.paidTow?.name].filter(Boolean).join(' · ')}</JobText>
              </JobCardBox>
              <JobCardBox>
                <JobTimeline items={STEPS} now={1} />
              </JobCardBox>
              <JobCardBox>
                <SosFeeBox progress={p} title="අවසන් බිලට එකතු වන ගාස්තු" />
                <JobBillRow label="දැන් ගෙවන මුදල" value={0} total solo />
              </JobCardBox>
            </>
          ),
          footer: callRow,
        };
      case 'received':
      case 'diagnosing':
        return {
          body: (
            <>
              <JobHero icon="✓" title="වාහනය ගරාජයට ආවා" text="ගරාජය පරීක්ෂා කර මිල එවයි. ඔබ එකඟ වන තුරු අලුත්වැඩියාව අරඹන්නේ නැත." />
              <JobCardBox>
                <JobTimeline items={['වාහනය ගරාජයේ', 'පරීක්ෂා කරමින්', 'ඔබේ අනුමැතිය', 'අලුත්වැඩියාව', 'බිල, කේතය සහ ගෙවීම']} now={1} />
              </JobCardBox>
            </>
          ),
          footer: callRow,
        };
      case 'awaitingApproval': {
        const lines = p.diagnosis?.lines ?? [];
        const fees = sosFeesTotal(p);
        if (refusing)
          return {
            body: (
              <>
                <JobHero icon="?" tone="wait" title="අලුත්වැඩියාව එපාද?" text="වාහනය දැන් තිබෙන තත්ත්වයෙන් ආපසු ගන්න වේ." />
                <JobCardBox title="එසේ වුවත් ගෙවන මුදල">
                  <SosFeeBox progress={p} />
                  <JobBillRow label="මුළු මුදල" value={fees} total solo />
                  <JobText>{p.sosFees!.ownTow ? 'කාර්මිකයා පැමිණි සහ වාහනය ගෙන ආ වියදම.' : 'කාර්මිකයා පැමිණි වියදම.'} අලුත්වැඩියාවට ගාස්තුවක් නැත.</JobText>
                </JobCardBox>
              </>
            ),
            footer: (
              <>
                <JobButton label="මිල නැවත බලන්න" a11y="Back to the price" onPress={() => setRefusing(false)} />
                <JobButton kind="link" label={`අලුත්වැඩියාව එපා, ${money(fees)} ගෙවන්නම්`} a11y="Refuse the repair" onPress={() => declineDiagnosis(id)} />
              </>
            ),
          };
        return {
          body: (
            <>
              {(!!p.diagnosis?.findings || !!p.diagnosis?.photos?.length) && (
                <JobCardBox title="ගරාජය සොයාගත් දේ">
                  {!!p.diagnosis?.findings && <JobText tone="main">{p.diagnosis.findings}</JobText>}
                  {!!p.diagnosis?.photos?.length && <PhotoStrip photos={p.diagnosis.photos} height={64} />}
                </JobCardBox>
              )}
              <JobCardBox title="අලුත්වැඩියාවේ මිල">
                {lineRows(lines)}
                <JobText>එපා දේ ඉවත් කිරීමට ✓ ඔබන්න.</JobText>
              </JobCardBox>
              <JobCardBox>
                <SosFeeBox progress={p} />
              </JobCardBox>
              <SosTotals progress={p} repair={pickedTotal(lines)}>
                <JobText>වැඩ අවසන් වූ පසු ගෙවන්න.</JobText>
              </SosTotals>
            </>
          ),
          footer: (
            <>
              <JobButton label={`${money(fees + pickedTotal(lines))} ට එකඟයි`} a11y="Agree to the price" disabled={!picked.length} onPress={() => approveDiagnosis(id, picked)} />
              <JobButton kind="link" label="අලුත්වැඩියාව එපා" a11y="I do not want the repair" onPress={() => setRefusing(true)} />
            </>
          ),
        };
      }
      case 'declined':
        return {
          body: (
            <>
              <JobHero icon="🚗" tone="wait" title={w.collectedAt ? 'වාහනය ඔබ ළඟ' : 'වාහනය ගරාජයෙන් ගන්න'} text={w.collectedAt ? undefined : 'වාහනය ගන්නා විට ගෙවා මේ කේතය දෙන්න.'} />
              <SosBill progress={p} bill={{ labour: 0, parts: 0, total: sosFeesTotal(p) }} />
              {!w.collectedAt && <CloseCode code={p.closeCode} title="මේ කේතය ගරාජයට දෙන්න" />}
              <JobButtonRow>
                {callGarage}
                {!!coords && (
                  <View style={{ flex: 1 }}>
                    <JobButton kind="soft" label="මාර්ගය බලන්න" a11y="Directions to the garage" onPress={() => Linking.openURL(directionsUrl(coords, user.coords)).catch(() => undefined)} />
                  </View>
                )}
              </JobButtonRow>
            </>
          ),
          footer: w.collectedAt ? (
            <JobButton label="වසන්න" a11y="Close" onPress={onClose} />
          ) : (
            <JobButton
              label="ගෙවා වාහනය ගත්තා"
              a11y="I paid and took the vehicle"
              onPress={() => {
                collectStopped(id);
                onClose();
              }}
            />
          ),
        };
      case 'repairing':
        if (extra)
          return {
            body: (
              <>
                <JobCardBox title="ගරාජයට තවත් වැඩක් හමු වුණා">
                  <JobText tone="main">{extra.reason}</JobText>
                  {lineRows(extra.lines)}
                  {!!extra.photos?.length && <PhotoStrip photos={extra.photos} height={64} />}
                </JobCardBox>
                <JobCardBox>
                  <JobBillRow label="දැනට එකඟ මුදල" value={bill.total} />
                  <JobBillRow label="තවත් වැඩ" value={pickedTotal(extra.lines)} />
                  <JobBillRow label="අලුත් මුළු මුදල" value={bill.total + pickedTotal(extra.lines)} total />
                </JobCardBox>
                <JobText>එපා කීවොත් දැනට එකඟ වූ වැඩ පමණක් කරයි.</JobText>
              </>
            ),
            footer: (
              <>
                <JobButton label={`තවත් ${money(pickedTotal(extra.lines))} ට එකඟයි`} a11y="Agree to the extra work" disabled={!picked.length} onPress={() => decideExtra(id, extra.id, picked)} />
                <JobButton kind="link" label="එපා, එකඟ වූ වැඩ පමණයි" a11y="No extra work" onPress={() => decideExtra(id, extra.id, [])} />
              </>
            ),
          };
        return {
          body: (
            <>
              <JobCardBox title="🔧 අලුත්වැඩියා කරමින්">
                <JobTimeline items={['ඔබ මිල අනුමත කළා', 'අලුත්වැඩියාව', 'බිල, කේතය සහ ගෙවීම']} now={1} />
              </JobCardBox>
              {p.dispute?.status === 'rework' && (
                <JobCardBox title="ඔබ කී ගැටලුව නැවත හදමින්">
                  <JobQuote text={p.dispute.text} />
                </JobCardBox>
              )}
              <JobCardBox title="ඔබ එකඟ වූ දේ">
                {approvedLines(p).map((l) => (
                  <JobLineRow key={l.id} name={lineName(l)} sub={lineSub(l)} price={linePriceText(l)} />
                ))}
              </JobCardBox>
              {toBuy.length > 0 && (
                <JobCardBox title="🔩 ඔබ මිලදී ගත යුතු කොටස්">
                  {toBuy.map((s) => (
                    <JobText key={s.line.id} tone="main">{lineName(s.line)}</JobText>
                  ))}
                  <JobText>කොටස ලැබුණු පසු වැඩ කළ හැක. මිල ඉල්ලන්නේ රැකියා කාඩ්පතෙන්.</JobText>
                  {!fromChat && <JobButton kind="soft" label="කොටස් වෙත යන්න" a11y="Go to the parts on the job card" onPress={onClose} />}
                </JobCardBox>
              )}
              <JobCardBox>
                <JobBillRow label="දැනට මුළු මුදල" value={bill.total} total solo />
                <JobText>SOS ගාස්තු ඇතුළුව</JobText>
              </JobCardBox>
            </>
          ),
          footer: pendingRecon(p) ? <JobButton label="Recon අවසරය දෙන්න" a11y="Answer the Recon request" onPress={() => setSheet('recon')} /> : callRow,
        };
      case 'readyForHandover': {
        if (!p.billSharedAt) return { body: <JobHero icon="✓" title="වැඩ අවසන්" text="ගරාජය බිල එවන තුරු රැඳී සිටින්න." />, footer: callRow };
        if (codeOpen)
          return {
            body: (
              <>
                <CloseCode code={p.closeCode} title="මේ කේතය ගරාජයට දෙන්න" caption="වාහනය බලා, හරි නම් පමණක් දෙන්න." />
                <JobCardBox>
                  <JobBillRow label="මුළු බිල" value={bill.total} total solo />
                </JobCardBox>
              </>
            ),
            footer: <JobButton kind="soft" label="බිල නැවත බලන්න" a11y="See the bill again" onPress={() => setCodeOpen(false)} />,
          };
        const more = bill.total - workshopBill(w.agreedPrice, p).total;
        return {
          body: (
            <>
              <SosBill progress={p} bill={bill} />
              {(p.handover?.lateLines ?? []).map((l) => (
                <JobText key={l.id} tone="warn">භාරදීමේදී එකතු කළා: {l.name} {money(l.price)}. ඔබ එකඟ වුණා නම් පමණක් කේතය දෙන්න.</JobText>
              ))}
              <JobText tone={more ? 'warn' : 'muted'}>{more ? `⚠️ ඔබ එකඟ වූ මුදලට වඩා ${money(Math.abs(more))} ${more > 0 ? 'වැඩියි' : 'අඩුයි'}.` : '✓ ඔබ එකඟ වූ මුදලම යි.'}</JobText>
            </>
          ),
          footer: (
            <>
              <JobButton
                label="බිල හරි, කේතය පෙන්වන්න"
                a11y="The bill is right, show my code"
                onPress={() => {
                  setCodeOpen(true);
                  showCloseCode(id);
                }}
              />
              <JobButton kind="link" label="ගැටලුවක් ඇත" a11y="Report a problem" onPress={() => setSheet('problem')} />
            </>
          ),
        };
      }
      case 'disputed':
        return {
          body: (
            <>
              <JobHero icon="⏳" tone="wait" title={p.dispute?.status === 'escalated' ? 'OnGarage කණ්ඩායම බලමින්' : 'ගරාජය නැවත පරීක්ෂා කරමින්'} />
              <JobCardBox>
                <JobQuote text={p.dispute?.text ?? ''} />
              </JobCardBox>
              {p.dispute?.status !== 'escalated' && <JobButton kind="link" label="OnGarage වෙත යොමු කරන්න" a11y="Escalate to OnGarage" onPress={() => escalate(id)} />}
            </>
          ),
          footer: callRow,
        };
      default:
        if (!p.payment)
          return {
            body: (
              <>
                <JobAmount label="ගරාජයට ගෙවන්න" value={bill.total} />
                <JobCardBox>
                  <JobBillRow label="අලුත්වැඩියාව" value={bill.labour + bill.parts} />
                  <JobBillRow label="SOS ගාස්තු" value={sosFeesTotal(p)} />
                </JobCardBox>
                <JobText>{w.saidPaidAt ? '⏳ ගරාජය ගෙවීම සටහන් කරන තුරු.' : 'ගරාජයට කෙලින්ම ගෙවන්න. ඔවුන් සටහන් කළ විට මෙහි පෙනේ.'}</JobText>
              </>
            ),
            footer: <JobButton label={w.saidPaidAt ? '✓ ගෙවූ බව කීවා' : 'මම ගෙවුවා'} a11y="I have paid" disabled={!!w.saidPaidAt} onPress={() => sayPaid(id)} />,
          };
        return {
          body: (
            <>
              <JobHero icon="✓" title="වාහනය ඔබට ලැබුණා" />
              <PaymentStatus workshop={w} />
              <SosBill progress={p} bill={bill} />
              {!!p.warrantyUntil && (
                <JobCardBox title={`🛡️ අලුත්වැඩියාවට වගකීම: මාස ${w.warrantyMonths}`}>
                  <JobText>බිල Activity එකේ තිබේ.</JobText>
                </JobCardBox>
              )}
              {!!w.review && <JobText tone="main">⭐ ඔබ ★{w.review.rating} දුන්නා. ස්තූතියි!</JobText>}
            </>
          ),
          footer: w.review ? (
            <JobButton
              label="වසන්න"
              a11y="Close"
              onPress={() => {
                acknowledgeClosed(id);
                onClose();
              }}
            />
          ) : (
            <>
              <JobButton label="තරු දෙන්න" a11y="Rate the garage" onPress={() => setSheet('rate')} />
              <JobButton
                kind="link"
                label="පසුව"
                a11y="Rate later"
                onPress={() => {
                  acknowledgeClosed(id);
                  onClose();
                }}
              />
            </>
          ),
        };
    }
  };

  const { body, footer } = view();
  return (
    <SosJobPage
      title={w.garageName}
      subtitle={v ? `${v.name} · ${v.plate}` : ''}
      step={refused ? sosJobStep('readyForHandover') : sosJobStep(p.stage)}
      onClose={onClose}
      right={fromChat ? undefined : <ChatButton target={{ id, title: w.garageName, subtitle: v ? `${v.name} · ${v.plate}` : '', phone }} size={48} />}
      footer={footer}
      overlay={
        <>
          <ProblemSheet workshop={sheet === 'problem' ? w : null} onClose={close} />
          <RatingSheet workshop={sheet === 'rate' ? w : null} onClose={close} />
          <ReconSheet workshop={sheet === 'recon' ? w : null} onClose={close} />
          <Toast topOffset={40} />
        </>
      }
    >
      {body}
    </SosJobPage>
  );
};
