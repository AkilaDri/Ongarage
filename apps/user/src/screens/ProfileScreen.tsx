import { VehicleDetailsDiagram } from '../components/VehicleDetailsDiagram';
import { VehicleArrival } from '../components/VehicleArrival';
import { LkPlate, pageHeaderBlue } from '@ongarage/shared';
import { elevation1, outline, pageBg } from '../utils/material';
import { PAGE_TITLE_H } from '../constants/layout';
import React, { useRef, useState } from 'react';
import { Image, ImageBackground, Linking, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View, TextInput } from 'react-native';
import { Colors, FONTS, getThemeMode, Gradient, ThemeToggle, themedStyles, useTheme } from '@ongarage/shared';
import { OnGarageLogo } from '../components/home/OnGarageLogo';
import { ServiceDueCard } from '../components/ServiceDueCard';
import { useBookings } from '../context/BookingsContext';
import { serviceBookingFor } from '../utils/serviceDue';
import { ActionButton } from '@ongarage/shared';
import { validateField } from '../context/ProfileContext';
import { useLang } from '../context/LanguageContext';
import { useVehicles } from '../context/VehiclesContext';
import { useProfile } from '../context/ProfileContext';
import { useNotice } from '../context/NoticeContext';
import { RemoveVehicleSheet, RemovedVehiclesSheet } from '../components/RemoveVehicleSheet';
import { ClaimHandoverSheet, HandoverSheet } from '../components/HandoverSheets';
import { AddVehicleSheet } from '../components/AddVehicleSheet';
import { nextServiceOf, ServiceRecordsSheet, useServiceRecords } from '../components/ServiceRecordsSheet';
import { VEHICLE_DETAIL_FIELDS, VehicleDetailsSheet, vehicleDetailsDone } from '../components/VehicleDetailsSheet';
import { AppSettingsSheet } from '../components/AppSettingsSheet';
import { Sheet } from '../components/Sheet';
import { FlowButton } from '../components/FlowButton';
import { GarageListSheet } from '../components/home/GarageListSheet';
import { GarageReviewsSheet } from '../components/GarageReviewsSheet';
import { useSavedGarages } from '../context/SavedGaragesContext';
import { useUserLocation } from '../context/LocationContext';
import { MOCK_USER, MOCK_GARAGES } from '../constants/mockData';
import { distanceKm, type Garage } from '@ongarage/shared';
import { EditProfileScreen } from './EditProfileScreen';
import { PayReliabilityCard } from '../components/PayStandingViews';
import { usePayStanding } from '../context/PayStanding';
import { useCustomerRecord } from '../context/CustomerRecord';
import { useWorkshops } from '../context/WorkshopContext';
import { money } from '../utils/format';
import { PAY_LEVEL_TEXT } from '@ongarage/shared';

const VEHICLE_SHADE = [
  { offset: '0', color: '#020617', opacity: 0 },
  { offset: '1', color: '#020617', opacity: 0.8 },
];

const HELP_LINE = '0112345678';

interface ProfileScreenProps {
  activeVehicle: string;
  onVehicleChange: (vehicleId: string) => void;
  /** 0 at the top, 1 once scrolled: how far the sheet has risen over the top band (as on Home). */
  onHeaderProgress?: (progress: number) => void;
  /** Opens Activity on the job whose balance is owed. */
  onViewOwed?: () => void;
  /** Opens Activity on the direct bookings. */
  onViewBooking?: () => void;
  /** Shows the garages that do services, for a vehicle with none on record. */
  onBookFirst?: () => void;
}

type SheetId = 'settings' | 'help' | 'about' | 'saved' | 'pay' | 'vehicle' | null;

/** The account page: who you are (one row), money owed if any, your vehicle with its next service, then a list of rows. */
export const ProfileScreen: React.FC<ProfileScreenProps> = ({ activeVehicle, onVehicleChange, onHeaderProgress, onViewOwed, onViewBooking, onBookFirst }) => {
  const { isDark, toggle } = useTheme();
  const { lang, setLang } = useLang();
  const { profile, update, fullName, initials } = useProfile();
  const { vehicles, findVehicle, archivedVehicles } = useVehicles();
  const { notify } = useNotice();
  const [removing, setRemoving] = useState<typeof vehicle | null>(null);
  const [showRemoved, setShowRemoved] = useState(false);
  const [handingOver, setHandingOver] = useState<typeof vehicle | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [switching, setSwitching] = useState(false);
  // The list unfolds inside the card; the page stays where it is.
  const toggleSwitch = () => setSwitching(!switching);
  const switchTo = (id: string) => {
    setSwitching(false);
    setAtEnd(false);
    onVehicleChange(id);
  };
  const vehicle = findVehicle(activeVehicle);
  // A swipe sideways on the vehicle changes it: left for the next, right for the one before; the new one drives in from that side.
  const [driveFrom, setDriveFrom] = useState<1 | -1>(1);
  const [swiped, setSwiped] = useState(false);
  const vehicleIndex = Math.max(0, vehicles.findIndex((v) => v.id === vehicle.id));
  const stepVehicle = useRef<(by: number) => void>(() => {});
  // One step past the last vehicle is an empty place, a black silhouette, that opens the add-vehicle sheet.
  const [atEnd, setAtEnd] = useState(false);
  stepVehicle.current = (by: number) => {
    if (by === 0) return;
    setDriveFrom(by > 0 ? 1 : -1);
    setSwiped(true);
    setSwitching(false);
    if (atEnd) {
      if (by < 0) setAtEnd(false);
      return;
    }
    if (by > 0 && vehicleIndex === vehicles.length - 1) return setAtEnd(true);
    const next = vehicles[vehicleIndex + by];
    if (next) onVehicleChange(next.id);
  };
  const vehiclePan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, g) => stepVehicle.current(g.dx < -50 || g.vx < -0.5 ? 1 : g.dx > 50 || g.vx > 0.5 ? -1 : 0),
    })
  ).current;
  const [sheet, setSheet] = useState<SheetId>(null);
  // Garages saved with the heart: a row here opens them as a list (the same row appears on Home).
  const saves = useSavedGarages();
  const user = useUserLocation();
  const [openSaved, setOpenSaved] = useState<Garage | null>(null);
  const savedGarages = saves.ids
    .map((id) => MOCK_GARAGES.find((g) => g.id === id))
    .filter((g): g is Garage => !!g)
    .map((g) => ({ ...g, distance: Number(distanceKm(user.coords, g.coords).toFixed(1)) }));
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [detailsFor, setDetailsFor] = useState<typeof vehicle | null>(null);
  const [recordsFor, setRecordsFor] = useState<typeof vehicle | null>(null);
  const serviceRecords = useServiceRecords(vehicle);
  const nextService = nextServiceOf(serviceRecords);
  const { bookings } = useBookings();
  const [contact, setContact] = useState<{ emergencyName: string; emergencyPhone: string } | null>(null);
  const [contactError, setContactError] = useState('');
  const openEmergency = () => {
    setContactError('');
    setContact({ emergencyName: profile.emergencyName, emergencyPhone: profile.emergencyPhone });
  };
  const saveContact = () => {
    if (!contact) return;
    const error = validateField('emergencyPhone', contact.emergencyPhone);
    if (error) return setContactError(error);
    update({ emergencyName: contact.emergencyName.trim(), emergencyPhone: contact.emergencyPhone.trim() });
    setContact(null);
  };
  const standing = usePayStanding();
  const record = useCustomerRecord();
  const { workshops } = useWorkshops();
  const serviceBooking = serviceBookingFor(vehicle.id, bookings, workshops);
  const owedTo = standing.owed > 0 ? [...new Set(Object.values(workshops).filter((w) => !!w.progress.payment && w.progress.payment.balance > 0 && w.progress.payment.confirm !== 'disputed').map((w) => w.garageName))] : [];
  const pay = PAY_LEVEL_TEXT[record.level];
  // Progress of the chosen vehicle's details (the personal details have none).
  const done = vehicleDetailsDone(vehicle);
  const total = VEHICLE_DETAIL_FIELDS.length;

  const row = (icon: string, label: string, onPress: (() => void) | undefined, accessibility: string | undefined, end?: React.ReactNode, sub?: string) => (
    <Pressable key={label} style={({ pressed }) => [styles.menuRow, styles.menuRowLine, !!onPress && pressed && styles.pressed]} disabled={!onPress} onPress={onPress} accessibilityLabel={accessibility}>
      <View style={styles.menuIconTile}>
        <Text style={styles.menuIcon}>{icon}</Text>
      </View>
      <View style={styles.flex1}>
        <Text style={styles.rowTitle}>{label}</Text>
        {!!sub && <Text style={styles.recordsSub}>{sub}</Text>}
      </View>
      {end ?? <Text style={styles.chevron}>›</Text>}
    </Pressable>
  );

  // The position sits at the bottom right and also opens the whole list.
  const arrows = (
    <>
      <View style={styles.countCorner}>
        {!swiped && <Text style={styles.moreHint}>ස්වයිප් කරන්න</Text>}
        <Pressable style={({ pressed }) => [styles.moreBtn, pressed && styles.pressed]} onPress={toggleSwitch} hitSlop={6} accessibilityRole="button" accessibilityState={{ expanded: switching }} accessibilityLabel="All vehicles">
          <Text style={styles.moreText} numberOfLines={1}>{`${atEnd ? vehicles.length + 1 : vehicleIndex + 1} / ${vehicles.length + 1}`}</Text>
        </Pressable>
      </View>
    </>
  );

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          // The title band folds away in step with the scroll (the first PAGE_TITLE_H px) and comes back the same way, straight from the offset: no thresholds or
          // timers, so nothing shakes.
          onHeaderProgress?.(Math.min(1, Math.max(0, y / PAGE_TITLE_H)));
        }}
      >
        {/* Home's header pieces: the city and logo, then who you are on the navy; the first card overlaps the band's rounded edge */}
        <View style={styles.band}>
          <View style={styles.bandTop}>
            <View style={cityStyles.pill}>
              <Text style={cityStyles.pin}>📍</Text>
              <Text style={cityStyles.text}>{MOCK_USER.city}</Text>
            </View>
            <OnGarageLogo width={104} height={34} />
          </View>
          <Pressable style={({ pressed }) => [styles.who, pressed && styles.pressed]} onPress={() => setEditing(true)} accessibilityRole="button" accessibilityLabel="Edit profile">
            {/* The photo stays at the left, as a rounded rectangle. */}
            {profile.photo ? (
              <Image source={{ uri: profile.photo }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarEmpty]}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            )}
            <View style={styles.flex1}>
              <Text style={styles.name} numberOfLines={1}>{fullName}</Text>
              {!!(profile.email || profile.phone) && <Text style={styles.contactLine} numberOfLines={1}>{profile.email || profile.phone}</Text>}
              {/* The edit chevron follows the member line, so the text uses the whole width up to the edge. */}
              <View style={styles.memberRow}>
                <Text style={styles.memberText}>OnGarage සාමාජික</Text>
                <Text style={styles.whoChevron}>›</Text>
              </View>
            </View>
          </Pressable>
        </View>
        <View style={styles.body}>
        {/* Money owed comes first, with who it is owed to and where to settle it */}
        {standing.owed > 0 && (
          <View style={[styles.gCard, styles.owed]} accessibilityLabel="Balance owed">
            <Text style={styles.owedAmount}>{`ගෙවිය යුතු ${money(standing.owed)}`}</Text>
            <Text style={styles.owedSub}>{[owedTo.join(', '), standing.overdueDays ? `දින ${standing.overdueDays}ක් ප්‍රමාදයි` : ''].filter(Boolean).join(' · ')}</Text>
            <Pressable style={styles.mainBtn} onPress={onViewOwed} accessibilityRole="button" accessibilityLabel="See how to pay">
              <Text style={styles.mainBtnText}>ගෙවන හැටි බලන්න ›</Text>
            </Pressable>
          </View>
        )}

        <ServiceDueCard onViewBooking={() => onViewBooking?.()} onFindGarage={(id) => { onVehicleChange(id); onBookFirst?.(); }} />

        {/* My vehicles: one card with the chosen vehicle and its records */}
        <View style={styles.gCard}>
          <View style={styles.gHead}>
            <Text style={styles.gHeadingInline}>මගේ වාහන</Text>
            <Pressable style={styles.addVehicleChip} onPress={() => setAdding(true)} accessibilityLabel="Add vehicle">
              <Text style={styles.addVehiclePlus}>＋</Text>
              <Text style={styles.addVehicleText}>වාහනයක්</Text>
            </Pressable>
          </View>
          {/* The chosen vehicle; the button under it unfolds the others, and the list folds away once one is picked. */}
          <View {...vehiclePan.panHandlers} style={webSideways} accessibilityLabel="Vehicle, swipe sideways for another">
          {arrows}
          <VehicleArrival vehicleId={vehicle.id} type={atEnd ? 'Sedan' : vehicle.type} ghost={atEnd} from={driveFrom} onPressVehicle={atEnd ? () => setAdding(true) : undefined}>
            {atEnd ? (
              <Pressable style={styles.vehicleText} onPress={() => setAdding(true)} accessibilityRole="button" accessibilityLabel="Add a new vehicle">
                <Text style={styles.vehicleName} numberOfLines={2}>අලුත් වාහනයක් එක් කරන්න</Text>
                <Text style={styles.moreHint}>＋ ඇතුළු කරන්න</Text>
              </Pressable>
            ) : (
              <View style={styles.vehicleInfo}>
                <View style={styles.vehicleText}>
                  <Text style={styles.vehicleName} numberOfLines={1}>{vehicle.name}</Text>
                  <LkPlate plate={vehicle.registrationNo || vehicle.plate} small />
                </View>
              </View>
            )}
          </VehicleArrival>
          </View>
          {switching && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pickList} contentContainerStyle={styles.pickListRow} accessibilityLabel="Other vehicles list">
              {vehicles.filter((v) => v.id !== vehicle.id).map((v) => (
                <Pressable key={v.id} style={({ pressed }) => [styles.pickItem, pressed && styles.pickItemPressed]} onPress={() => switchTo(v.id)} accessibilityRole="button" accessibilityLabel={`Vehicle ${v.name}`}>
                  <Text style={styles.pickName} numberOfLines={1}>{v.name}</Text>
                  <Text style={styles.pickPlate} numberOfLines={1}>{v.registrationNo || v.plate}</Text>
                </Pressable>
              ))}
              {/* The end of the list: add one more vehicle. */}
              <Pressable style={({ pressed }) => [styles.pickItem, pressed && styles.pickItemPressed]} onPress={() => { setSwitching(false); setAdding(true); }} accessibilityRole="button" accessibilityLabel="Add vehicle from the list">
                <Text style={styles.pickAdd}>＋</Text>
              </Pressable>
            </ScrollView>
          )}
          {/* A vehicle with no service on record yet and nothing booked: the way to arrange the first one */}
          {!nextService && !serviceBooking && (
            <Pressable style={({ pressed }) => [styles.recordsRow, pressed && styles.pressed]} onPress={onBookFirst} accessibilityRole="button" accessibilityLabel="Book the first service">
              <View style={styles.menuIconTile}>
                <Text style={styles.menuIcon}>🛠️</Text>
              </View>
              <View style={styles.flex1}>
                <Text style={styles.menuLabel}>පළමු සේවාව වෙන් කරන්න</Text>
                <Text style={styles.recordsSub}>ගරාජයක් තෝරා වෙලාවක් ගන්න</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          )}
          {/* The vehicle's service history: every job a garage finished on it is its own record */}
          <Pressable style={({ pressed }) => [styles.recordsRow, pressed && styles.pressed]} onPress={() => setRecordsFor(vehicle)} accessibilityLabel="Service records">
            <View style={styles.menuIconTile}>
              <Text style={styles.menuIcon}>🧾</Text>
            </View>
            <View style={styles.flex1}>
              <Text style={styles.menuLabel}>සේවා වාර්තා</Text>
              <Text style={styles.recordsSub}>{serviceRecords.length > 0 ? `ගරාජ මගින් කළ සේවා ${serviceRecords.length} ක්` : 'තවම සේවා වාර්තා නැත'}</Text>
            </View>
            {serviceRecords.length > 0 && (
              <View style={styles.recordsCount}>
                <Text style={styles.recordsCountText}>{serviceRecords.length}</Text>
              </View>
            )}
            <Text style={styles.chevron}>›</Text>
          </Pressable>
          <Pressable style={({ pressed }) => [styles.recordsRow, pressed && styles.pressed]} onPress={() => setSheet('vehicle')} accessibilityRole="button" accessibilityLabel="Vehicle details">
            <View style={styles.menuIconTile}>
              <Text style={styles.menuIcon}>📋</Text>
            </View>
            <View style={styles.flex1}>
              <Text style={styles.menuLabel}>වාහන විස්තර</Text>
              <Text style={styles.recordsSub}>{done === total ? 'අංක · විකිණීම · ඉවත් කිරීම' : `තොරතුරු ${done}/${total} · විකිණීම · ඉවත් කිරීම`}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
          {archivedVehicles.length > 0 && (
            <Pressable style={styles.removeLink} onPress={() => setShowRemoved(true)} hitSlop={6} accessibilityLabel="Removed vehicles">
              <Text style={styles.removeLinkText}>ඉවත් කළ වාහන ({archivedVehicles.length})</Text>
            </Pressable>
          )}
        </View>

        {/* The owner's own things first, then how the app behaves */}
        <View style={styles.gCard}>
          <Text style={styles.groupTitle}>මගේ ගිණුම</Text>
          <Pressable style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]} onPress={() => setSheet('pay')} accessibilityRole="button" accessibilityLabel="Open payment record">
            <View style={styles.menuIconTile}>
              <Text style={styles.menuIcon}>{record.level === 'poor' ? '🟡' : pay.icon}</Text>
            </View>
            <View style={styles.flex1}>
              <Text style={styles.rowTitle}>ගෙවීම් වාර්තාව</Text>
              <Text style={styles.recordsSub}>{record.level === 'poor' ? 'ගෙවීමක් ප්‍රමාදයි' : pay.label}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
          {row('🚨', 'හදිසි සම්බන්ධතාව', openEmergency, 'Open emergency contact', undefined, profile.emergencyPhone ? `${profile.emergencyName || profile.emergencyPhone} · SOS හි පෙන්වයි` : 'SOS හිදී අමතන්න කෙනෙක් එක් කරන්න')}
          {row('♥', savedGarages.length ? `සුරැකි ගරාජ · ${savedGarages.length}` : 'සුරැකි ගරාජ', () => setSheet('saved'), 'Open saved garages')}
        </View>

        <View style={styles.gCard}>
          <Text style={styles.groupTitle}>යෙදුම</Text>
          {row(isDark ? '🌙' : '☀️', 'තේමාව', toggle, 'Toggle theme', <ThemeToggle isDark={isDark} onToggle={toggle} />, isDark ? 'අඳුරු මාදිලිය' : 'ආලෝක මාදිලිය')}
          {row(
            '🌐',
            'භාෂාව / Language',
            undefined,
            undefined,
            <View style={styles.langSwitch}>
              {(['si', 'en'] as const).map((l) => (
                <Pressable key={l} style={[styles.langChip, lang === l && styles.langChipOn]} onPress={() => setLang(l)} accessibilityLabel={l === 'si' ? 'Sinhala' : 'English'}>
                  <Text style={[styles.langText, lang === l && styles.langTextOn]}>{l === 'si' ? 'සිං' : 'EN'}</Text>
                </Pressable>
              ))}
            </View>,
            'EN තවම අසම්පූර්ණයි'
          )}
          {row('⚙️', 'දැනුම්දීම් සහ පෞද්ගලිකත්වය', () => setSheet('settings'), 'Open app settings')}
          {row('❓', 'උදව් සහ සහාය', () => setSheet('help'), 'Open help')}
          {row('ℹ️', 'OnGarage ගැන', () => setSheet('about'), 'Open about')}
        </View>

        </View>
      </ScrollView>

      <Sheet visible={sheet === 'pay'} title="ගෙවීම් වාර්තාව" onClose={() => setSheet(null)}>
        <PayReliabilityCard onViewOwed={() => { setSheet(null); onViewOwed?.(); }} />
      </Sheet>
      <Sheet visible={sheet === 'vehicle'} title="වාහන විස්තර" subtitle={`${vehicle.name} · ${vehicle.registrationNo || vehicle.plate}`} noClose onClose={() => setSheet(null)}>
        <VehicleDetailsDiagram
          type={vehicle.type}
          rows={VEHICLE_DETAIL_FIELDS.filter((f) => f.id !== 'insuranceNo').map((f) => ({ label: f.label.split(' (')[0], value: (vehicle[f.id] ?? '').toString().trim() || '—' }))}
          actions={[
            { label: '✎ වාහන තොරතුරු සංස්කරණය', a11y: 'Edit vehicle details', tone: 'main', onPress: () => { setSheet(null); setDetailsFor(vehicle); } },
            { label: 'විකුණා ඇත — ඉතිහාසය භාර දෙන්න', a11y: "Hand over this vehicle's history", onPress: () => { setSheet(null); setHandingOver(vehicle); } },
            { label: 'වාහනය ඉවත් කරන්න', a11y: 'Remove this vehicle', tone: 'danger', onPress: () => { setSheet(null); setRemoving(vehicle); } },
          ]}
        />
      </Sheet>
      <Sheet visible={!!contact} title="හදිසි සම්බන්ධතාව" subtitle="ඔබ බිඳවැටුණොත් අමතන්න කෙනෙක්" onClose={() => setContact(null)} footer={<FlowButton label="සුරකින්න" a11y="Save emergency contact" onPress={saveContact} />}>
        {contact && (
          <View style={styles.form}>
            <View style={styles.ruleBox}>
              <Text style={styles.ruleText}>SOS එකකදී මෙම අංකය අමතන්න හෝ ඔබේ ස්ථානය යවන්න පුළුවන්. ඔබ බොත්තම ඔබන විට පමණක් යයි.</Text>
            </View>
            <Text style={styles.fieldLabel}>නම</Text>
            <TextInput style={styles.input} value={contact.emergencyName} onChangeText={(emergencyName) => setContact({ ...contact, emergencyName })} placeholder="උදා: නිමල් පෙරේරා" placeholderTextColor={Colors.textMuted} accessibilityLabel="Field emergencyName" />
            <Text style={styles.fieldLabel}>දුරකථන අංකය</Text>
            <TextInput style={styles.input} value={contact.emergencyPhone} onChangeText={(emergencyPhone) => setContact({ ...contact, emergencyPhone })} placeholder="0771234567" placeholderTextColor={Colors.textMuted} keyboardType="phone-pad" accessibilityLabel="Field emergencyPhone" />
            {!!contactError && <Text style={styles.formError}>{contactError}</Text>}
            {!!profile.emergencyPhone && (
              <Pressable style={styles.removeLink} onPress={() => { update({ emergencyName: '', emergencyPhone: '' }); setContact(null); }} accessibilityLabel="Remove emergency contact">
                <Text style={styles.removeLinkText}>සම්බන්ධතාව ඉවත් කරන්න</Text>
              </Pressable>
            )}
          </View>
        )}
      </Sheet>
      <EditProfileScreen visible={editing} onClose={() => setEditing(false)} />
      <VehicleDetailsSheet vehicle={detailsFor} onClose={() => setDetailsFor(null)} />
      <ServiceRecordsSheet vehicle={recordsFor} onClose={() => setRecordsFor(null)} />
      <GarageListSheet
        list={sheet === 'saved' ? { title: 'සුරැකි ගරාජ', garages: savedGarages } : null}
        onClose={() => setSheet(null)}
        onOpen={(g) => {
          setSheet(null);
          setOpenSaved(g);
        }}
        onSaveChange={() => {}}
        onFind={() => { setSheet(null); onBookFirst?.(); }}
      />
      <GarageReviewsSheet garage={openSaved} onClose={() => setOpenSaved(null)} onReopen={setOpenSaved} onCall={openSaved ? () => Linking.openURL(`tel:${openSaved.phone.replace(/\s/g, '')}`) : undefined} />
      <AppSettingsSheet visible={sheet === 'settings'} onClose={() => setSheet(null)} />
      <RemoveVehicleSheet
        vehicle={removing}
        onClose={() => setRemoving(null)}
        onRemoved={(v) => {
          setRemoving(null);
          notify({ icon: '🚗', title: 'වාහනය ඉවත් කළා', body: `${v.name} · ඉවත් කළ වාහන වලින් නැවත එක් කළ හැක`, tone: 'primary' });
        }}
      />
      <HandoverSheet vehicle={handingOver} onClose={() => setHandingOver(null)} />
      <ClaimHandoverSheet
        visible={claiming}
        onClose={() => setClaiming(false)}
        onClaimed={(v, count) => {
          setClaiming(false);
          notify({ icon: '🚗', title: 'වාහනය එක් කළා', body: `${v.name} · සේවා වාර්තා ${count} ක්`, tone: 'primary' });
        }}
      />
      <RemovedVehiclesSheet visible={showRemoved} onClose={() => setShowRemoved(false)} />
      <Sheet visible={sheet === 'help'} title="උදව් සහ සහාය" subtitle="OnGarage කණ්ඩායම ඔබට උදව් කිරීමට සූදානම්" onClose={() => setSheet(null)}>
        <Pressable style={styles.helpRow} onPress={() => Linking.openURL(`tel:${HELP_LINE}`)} accessibilityLabel="Call support">
          <Text style={styles.menuIcon}>📞</Text>
          <View style={styles.flex1}>
            <Text style={styles.menuLabel}>සහාය අමතන්න</Text>
            <Text style={styles.helpSub}>{HELP_LINE} · සෑම දිනකම උ. 8 – රා. 8</Text>
          </View>
        </Pressable>
        <Text style={styles.helpText}>ගැටලුවක් ඇත්නම්: රැකියාවක් අවසන් වූ පසු “ගැටලුවක් ඇත” යොදා ගන්න; විසඳුණේ නැත්නම් OnGarage වෙත යොමු කළ හැක. ප්‍රිමියර් ගරාජවල රැකියා OnGarage Guarantee මගින් ආරක්ෂිතයි.</Text>
      </Sheet>
      <Sheet visible={sheet === 'about'} title="OnGarage ගැන" subtitle="v1.0.0" onClose={() => setSheet(null)}>
        <Text style={styles.helpText}>OnGarage යනු වාහන හිමියන්, ගරාජ, කොටස් වෙළඳසැල් සහ කාර්මිකයන් එක් කරන වෙළඳපොළයි. ඔබගේ රැකියා ඔබගේ QR / කේතයෙන් පමණක් අවසන් වේ; ශ්‍රේණි සැබෑ රැකියා මත පමණි.</Text>
      </Sheet>
      <AddVehicleSheet
        visible={adding}
        onClose={() => setAdding(false)}
        onClaim={() => setClaiming(true)}
        onAdded={(v) => {
          onVehicleChange(v.id);
          setAtEnd(false);
          setAdding(false);
        }}
      />
    </View>
  );
};

// The same city pill as Home's, in plain styles like Home's top (themed styles would round it into a capsule).
const cityStyles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, backgroundColor: 'rgba(255, 255, 255, 0.15)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.15)' },
  pin: { fontSize: 13.5, color: '#fcd535' },
  text: { fontSize: 13.5, fontFamily: FONTS.bodySemiBold, letterSpacing: 0.3, color: '#ffffff' },
});

// On the web a sideways finger drag belongs to the vehicle, not to the browser.
const webSideways = (Platform.OS === 'web' ? { touchAction: 'pan-y', userSelect: 'none' } : null) as object | null;

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    // Google-account look: grey page, white 12px cards with an outline, a blue heading in each, rows split by hairlines.
    gCard: { backgroundColor: Colors.bgCard, borderRadius: 22, borderWidth: 1, borderColor: outline(), ...elevation1(), overflow: 'hidden' },
    gHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12 },
    addVehicleChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, height: 44, borderRadius: 22, backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#eaf1fc', borderWidth: 1, borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : '#bcd3f4' },
    addVehiclePlus: { fontSize: 14, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    addVehicleText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    gHeadingInline: { fontSize: 16, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    progressTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 14 },
    progressTrack: { height: 8, borderRadius: 4, marginHorizontal: 16, marginTop: 8, backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#e8eaed', overflow: 'hidden' },
    progressSub: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, paddingHorizontal: 16, paddingTop: 8 },
    missingRow: { gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
    missingChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, height: 32, borderRadius: 8, borderWidth: 1, borderColor: outline(), backgroundColor: Colors.bgCard },
    missingPlus: { fontSize: 13, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    missingText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    recordsRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e8eaed' },
    recordsSub: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 1 },
    recordsCount: { minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.34)' : '#bcd3f4' },
    recordsCountText: { fontSize: 11.5, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    removeLink: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', marginBottom: 6 },
    removeLinkText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    gHeading: { fontSize: 14, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c', paddingHorizontal: 16, paddingTop: 14 },
    contactLine: { fontSize: 13, lineHeight: 19, fontFamily: FONTS.bodyRegular, color: 'rgba(219, 234, 254, 0.9)' },
    // The name and number on the left, the other vehicles' numbers in the free space on the right.
    vehicleInfo: { flexShrink: 1 },
    // Side by side like the upcoming services above; the cut-off one at the edge says there are more.
    pickList: { marginBottom: 8 },
    pickListRow: { gap: 4, paddingHorizontal: 12 },
    pickItem: { alignItems: 'center', gap: 1, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 14 },
    pickItemPressed: { backgroundColor: Colors.subtleFill },
    pickName: { fontSize: 14, lineHeight: 20, fontFamily: FONTS.titleBold, color: Colors.textMain },
    // Just the plus: it needs no words. A round soft disc the height of a name and a number, so it is easy to hit.
    pickAdd: { width: 44, height: 44, borderRadius: 22, textAlign: 'center', textAlignVertical: 'center', lineHeight: 44, overflow: 'hidden', fontSize: 22, fontFamily: FONTS.bodyMedium, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c', backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#eaf1fc' },
    pickPlate: { fontSize: 12.5, lineHeight: 18, letterSpacing: 0.4, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
    moreBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36, paddingLeft: 8, paddingRight: 2 },
    moreText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    moreChevron: { fontSize: 18, lineHeight: 20, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    moreChevronOpen: { transform: [{ rotate: '180deg' }] },
    sideArrow: { position: 'absolute', top: '42%', zIndex: 5, paddingHorizontal: 4 },
    countCorner: { position: 'absolute', right: 10, bottom: 8, zIndex: 5, flexDirection: 'row', alignItems: 'center', gap: 8 },
    moreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, width: 190 },
    moreArrow: { fontSize: 22, lineHeight: 24, opacity: 0.55, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    moreArrowOff: { opacity: 0.2 },
    moreHint: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    vehicleText: { flexShrink: 0, gap: 6, alignItems: 'flex-start' },
    menuIconTile: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#eaf1fc' },
    menuRowLine: { borderTopWidth: 1, borderTopColor: getThemeMode() === 'dark' ? Colors.borderColor : '#e8eaed' },
    container: { flex: 1, backgroundColor: pageBg() },
    body: { marginTop: -36, paddingHorizontal: 10, paddingTop: 0, gap: 12, paddingBottom: 100 },
    scroll: { flexGrow: 1 },
    band: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 56, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, backgroundColor: pageHeaderBlue().from },
    bandTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 16 },
    whoChevron: { fontSize: 22, lineHeight: 24, color: '#fcd535' },
    memberRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
    groupTitle: { fontSize: 16, lineHeight: 24, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 },
    fieldLabel: { fontSize: 13, lineHeight: 19, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, marginTop: 4 },
    ruleBox: { padding: 14, borderRadius: 18, backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.12)' : '#eaf1fc' },
    ruleText: { fontSize: 13.5, lineHeight: 21, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    form: { gap: 10 },
    input: { minHeight: 48, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: Colors.borderColor, backgroundColor: Colors.bgCard, color: Colors.textMain, fontSize: 15, fontFamily: FONTS.bodyRegular },
    formError: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.errorText },
    who: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 92, paddingLeft: 22, paddingRight: 6 },
    avatar: { width: 84, height: 92, borderRadius: 22 },
    avatarEmpty: { backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 18, fontFamily: FONTS.titleBold, color: '#0e2a5c' },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
    name: { fontSize: 24, lineHeight: 32, fontFamily: FONTS.titleBold, color: '#ffffff' },
    owed: { gap: 6, padding: 16, borderColor: '#f59e0b' },
    owedAmount: { fontSize: 20, lineHeight: 28, fontFamily: FONTS.titleBold, color: Colors.errorText },
    owedSub: { fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    mainBtn: { minHeight: 48, paddingVertical: 6, paddingHorizontal: 16, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#d6e4fa', borderWidth: 1.5, borderColor: '#fcd535' },
    mainBtnText: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#0e2a5c' },
    rowTitle: { fontSize: 15, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    nameArrow: { fontSize: 24, color: '#fcd535', marginTop: -3 },
    memberText: { fontSize: 13, lineHeight: 19, fontFamily: FONTS.bodyBold, color: '#fcd535' },
    // White text sits on the photo's dark shade.
    vehicleContainer: { flexDirection: 'row', gap: 12, marginBottom: 12 },
    vehicleInfoPanel: { flex: 1, gap: 12, paddingVertical: 14, paddingHorizontal: 16, backgroundColor: Colors.bgCard, borderRadius: 12, borderWidth: 1, borderColor: outline(), ...elevation1() },
    vehicleHero: { flex: 1, borderRadius: 12, overflow: 'hidden' },
    vehicleBg: { flex: 1, justifyContent: 'flex-end' },
    vehicleImage: { borderRadius: 12, width: '100%', height: '100%' },
    vehicleCopy: { gap: 6 },
    vehicleName: { fontSize: 20, lineHeight: 26, fontFamily: FONTS.titleBold, color: Colors.textMain },
    plate: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, backgroundColor: Colors.bgDark },
    plateText: { fontSize: 11.5, fontWeight: '800', color: Colors.primary, letterSpacing: 0.5 },
    vehicleRow: { gap: 12, paddingRight: 8 },
    vehicleItem: { width: 66, alignItems: 'center', gap: 5 },
    thumbRing: { width: 58, height: 58, borderRadius: 29, borderWidth: 2, borderColor: Colors.borderColor, padding: 2 },
    thumbRingActive: { borderColor: Colors.primary },
    thumb: { width: '100%', height: '100%', borderRadius: 26 },
    thumbAdd: { borderStyle: 'dashed', borderColor: Colors.subtleBorder, alignItems: 'center', justifyContent: 'center' },
    thumbPlus: { fontSize: 22, color: Colors.primary },
    thumbLabel: { fontSize: 11.5, fontFamily: FONTS.bodyMedium, color: Colors.textMuted, textAlign: 'center' },
    thumbLabelActive: { color: Colors.primary, fontFamily: FONTS.bodySemiBold },
    vehicleRightPanel: { flex: 1, gap: 8, paddingVertical: 10, paddingHorizontal: 10, backgroundColor: Colors.bgCard, borderRadius: 12, borderWidth: 1, borderColor: outline(), ...elevation1(), justifyContent: 'space-between' },
    vehicleColumnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    vehicleColumnItem: { width: '48%', alignItems: 'center', gap: 3, paddingVertical: 4, paddingHorizontal: 4, borderRadius: 8 },
    vehicleColumnItemActive: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#eaf1fc' },
    vehicleColumnThumb: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#f1f3f4' },
    vehicleColumnThumbActive: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : '#bcd3f4' },
    vehicleColumnEmoji: { fontSize: 24 },
    vehicleEmoji: { fontSize: 26 },
    vehicleAddButton: { alignItems: 'center', gap: 3, paddingVertical: 6, paddingHorizontal: 4, borderRadius: 10 },
    vehicleAddIcon: { width: 44, height: 44, borderRadius: 10, borderWidth: 2, borderStyle: 'dashed', borderColor: Colors.subtleBorder, alignItems: 'center', justifyContent: 'center' },
    vehicleColumnLabel: { fontSize: 10, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center', maxWidth: 56 },
    vehicleColumnLabelActive: { color: Colors.primary, fontFamily: FONTS.bodySemiBold },
    vehicleAddLabel: { fontSize: 10, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center', maxWidth: 56 },
    // One white rounded row per item, like PickMe's account list.
    menu: { gap: 10 },
    menuRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12 },
    pressed: { backgroundColor: Colors.bgCardHover },
    menuIcon: { fontSize: 18, textAlign: 'center' },
    langSwitch: { flexDirection: 'row', gap: 4, padding: 2, borderRadius: 24, backgroundColor: Colors.subtleFill },
  langChip: { minWidth: 44, height: 44, paddingHorizontal: 8, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  langChipOn: { backgroundColor: '#0e2a5c' },
  langText: { fontSize: 12, fontFamily: FONTS.bodyBold, color: Colors.textMuted },
  langTextOn: { color: '#ffffff' },
  menuLabel: { flex: 1, fontSize: 15, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    chevron: { fontSize: 22, color: Colors.textMuted },
    helpRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: Colors.bgCard, borderRadius: 12, borderWidth: 1, borderColor: outline(), ...elevation1() },
    helpSub: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 2 },
    helpText: { fontSize: 13.5, fontFamily: FONTS.bodyRegular, color: Colors.textSoft, lineHeight: 21 },
    version: { fontSize: 11.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, textAlign: 'center', marginTop: 4 },
  })
);
