import { onFly } from './utils/fly';
import { FlyLayer } from './components/FlyLayer';
import { GarageActivityView } from './components/GarageActivityView';
import { GarageCalendar } from './components/GarageCalendar';
import { pageBg } from './utils/pageBg';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  NotoSansSinhala_400Regular,
  NotoSansSinhala_500Medium,
  NotoSansSinhala_600SemiBold,
  NotoSansSinhala_700Bold,
} from '@expo-google-fonts/noto-sans-sinhala';
import { BottomNav, CalendarGridIcon, JobsLineIcon, ClipboardLineIcon, Icon, HeaderIconButton, pageHeaderBlue, FONTS, ScheduleLineIcon, type NavAlert, TitleBand, Colors, ThemeProvider, themedStyles, useTheme, headerBand, navy, getThemeMode, setAppShape, setAppTone, setDesignScale, setCardCorner } from '@ongarage/shared';

// The garage app has PickMe's shapes (big rounded cards, pill buttons and chips, light edges, soft shadows); the other apps keep the Material shapes. Set before the first screen is drawn.
setAppShape('pickme');
// The same shared card corner as the owner app, so the cards of the shared look (OnMart, Home, sheets) have the same corners.
setCardCorner(22);
// The garage app follows the design scale (radii, spacing, type) as the owner app does (DESIGN.md).
setDesignScale({ radii: true, spacing: true, type: true });
// The same navy header, nav ink and yellow accent as the owner app.
const GARAGE_TONE = { header: { bg: '#0e2a5c', title: '#ffffff', sub: '#dbe4f5' }, navInk: '#0e2a5c', navAccent: '#fcd535' };
// While OnMart is open its buttons and edges are forest green and lime, as in the owner app.
const MART_TONE = { header: { bg: '#00482f', title: '#ffffff', sub: '#d3eadb' }, navInk: '#00482f', navAccent: '#9ae600', navy: '#00482f', primary: '#008254', edge: '#9ae600' };
setAppTone(GARAGE_TONE);
import { GarageProvider, useGarage } from './context/GarageContext';
import { PartsProvider, useParts } from './context/PartsContext';
import { ACTIVE_STAGES, MartProvider, useMart } from './context/MartContext';
import { MartTopTabs } from './components/mart/MartTopTabs';
import { MartPageHeader } from './components/mart/MartPageHeader';
import { MART_FOREST } from './components/mart/martPalette';
import { setMartOpener, setShopOpener } from './utils/martBridge';
import { SosApprovalBanner } from './components/SosApprovalBanner';
import { PaymentPrompt } from './components/PaymentPrompt';
import { SosJobView } from './components/sos/SosJobView';
import { PaymentReminders } from './components/PaymentReminders';
import type { MartSegment } from './screens/MartScreen';
import { type OnMartTop } from './screens/OnMartScreen';
import { HEADER_SCROLL, useCollapsingHeader } from './utils/collapsingHeader';
import { chatDockDrop, chatDockOffset } from './utils/chatDock';
import { WallProvider } from './context/WallContext';
import { ChatProvider, useChat } from './context/ChatContext';
import { ChatHeaderButton } from './components/ChatHeaderButton';
import { HomeNavProvider } from './components/HomeHeaderButtons';
import { PAGE_BAND_FOLD } from './components/PageBand';
import { AppPageHeader } from './components/AppPageHeader';
import { GARAGE_TABS, type TabId } from './constants/tabs';
import { GarageHome } from './components/home/GarageHome';
import { CloseGarageSheet } from './components/CloseGarageSheet';
import { GarageDrawer } from './components/home/GarageDrawer';
import { HomeLayoutProvider, useHomeLayout } from './context/HomeLayoutContext';
import type { HomeDest } from './constants/homeLayout';
import { Toast } from './components/Toast';
import { SOSDispatchScreen } from './screens/SOSDispatchScreen';
import { JobFeedScreen } from './screens/JobFeedScreen';
import { SOSInboxScreen } from './screens/SOSInboxScreen';
import { ScheduleScreen } from './screens/ScheduleScreen';
import { GarageProfileScreen } from './screens/GarageProfileScreen';
import { MyShopScreen } from './screens/MyShopScreen';
import { TeamScreen } from './screens/TeamScreen';
import { CustomersScreen } from './screens/CustomersScreen';
import { ReviewsLevelScreen } from './screens/ReviewsLevelScreen';
import { OffersScreen } from './screens/OffersScreen';
import { HelpScreen } from './screens/HelpScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { OnMartScreen } from './screens/OnMartScreen';

const TAB_TITLES: Partial<Record<TabId, string>> = { jobs: 'ඔබගේ රැකියා අවස්ථා', schedule: 'ඔබගේ රැකියා කාලසටහන', parts: 'OnMart · කොටස් වෙළඳපොළ' };

export default function App() {
  return (
    <ThemeProvider>
      <GarageProvider>
        <PartsProvider>
          <MartProvider>
            <WallProvider>
              <ChatProvider>
                <HomeLayoutProvider>
                  <AppShell />
                </HomeLayoutProvider>
              </ChatProvider>
            </WallProvider>
          </MartProvider>
        </PartsProvider>
      </GarageProvider>
    </ThemeProvider>
  );
}

// Reading the theme here re-renders the whole tree on a switch (same approach as
// the owner app), so screens pick up the new palette without remounting.
/** The unread number on the chat button's left corner, shown while the button is half off the screen and its own number is out of sight. */
function ChatTuckCount({ opacity }: { opacity: Animated.Value }) {
  const { totalUnread } = useChat();
  if (!totalUnread) return null;
  return (
    <Animated.View style={[styles.tuckCount, { opacity }]} pointerEvents="none">
      <Text style={styles.tuckCountText}>{totalUnread > 9 ? '9+' : totalUnread}</Text>
    </Animated.View>
  );
}

function AppShell() {
  const { isDark } = useTheme();
  // The open job (if any) is held by the store; several committed jobs can run at once.
  const { dispatch, leaveDispatch, directs, requests, bookings, activeJobs, sosOn, sosJobId, setSosJobId } = useGarage();
  // Direct bookings wait on this garage with a deadline, so the Jobs tab shows how many.
  const newDirects = directs.filter((d) => d.status === 'new').length;
  // Parts: quotes waiting for a choice, or a delivery waiting to be checked in.
  const { awaitingChoice, orders } = useParts();
  const partsBadge = awaitingChoice.length + orders.filter((o) => o.status === 'arrived').length;
  // OnMart news the garage has not seen yet: it is added to the OnMart tab's count and makes the tab pulse while the garage is on another tab.
  const { attention, markSeen } = useMart();
  // SOS: requests waiting for an answer. Schedule: the jobs still to do (booked or in progress).
  const scheduleBadge = bookings.filter((b) => b.status !== 'completed' && b.status !== 'cancelled').length;
  // What the SOS tab says without being opened (priority order): a technician's repair charge waits for the owner's answer right now (fast red / amber strobe), new
  // requests while SOS is on (red strobe), a technician on the move to the site (blue radar), a job running (calm green).
  const pendingApprovals = activeJobs.filter((d) => d.priceApproval?.status === 'pending');
  const sosAlert: NavAlert | undefined = pendingApprovals.length
    ? 'approval'
    : sosOn && requests.length
      ? 'incoming'
      : activeJobs.some((d) => d.stage === 'techAccept' || d.stage === 'enroute')
        ? 'enroute'
        : activeJobs.length
          ? 'active'
          : undefined;
  const badges: Partial<Record<TabId, number>> = { jobs: newDirects + (pendingApprovals.length || requests.length), schedule: scheduleBadge, parts: partsBadge + attention.total };
  
  // Home (the Bento tiles) is the screen the garage opens on; the menu on its photo and the tiles reach every other page.
  const [tab, setTab] = useState<TabId>('home');
  // The phone's back button does what the header arrow does; on Home it leaves the app as usual.
  const backHome = useRef<() => boolean>(() => false);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => backHome.current());
    return () => sub.remove();
  }, []);
  // Home's edit mode has its own bar at the bottom: the floating chat button gives way to it.
  const { editing: editingHome } = useHomeLayout();
  // Set before the tree draws, so every colour read below already sees this area's tone.
  setAppTone(tab === 'parts' ? MART_TONE : GARAGE_TONE);
  const [drawerOpen, setDrawerOpen] = useState(false);
  // The SOS chip on the Jobs page opens SOS full screen (no header, like the old SOS tab); the Jobs tab brings the page back.
  const [sosOpen, setSosOpen] = useState(false);
  const sosFull = tab === 'jobs' && sosOpen;
  // Closed on leaving Jobs only, so another page can switch to Jobs and open SOS in one step (no frame of the Jobs page between).
  useEffect(() => { if (tab !== 'jobs') setSosOpen(false); }, [tab]);
  // Schedule and Activity (every transaction, with the commissions) are two bottom tabs that share one page layout.
  const [calendarOpen, setCalendarOpen] = useState(false);
  const scheduleView: 'schedule' | 'activity' = tab === 'activity' ? 'activity' : 'schedule';
  const onSchedulePage = tab === 'schedule' || tab === 'activity';
  // Schedule, Activity and OnMart all start with the same page header, so their sheet is plain (no rounded corners over a sky band) and the floating chat icon gives way to the header's ONCHAT pill.
  const plainTop = onSchedulePage || tab === 'parts' || tab === 'jobs';
  // Every page with a navy header band (not only the sheet pages) lets the band run up behind the status bar.
  const navyTop = plainTop || tab === 'garage' || tab === 'shop' || tab === 'team' || tab === 'customers' || tab === 'reviews' || tab === 'offers' || tab === 'help' || tab === 'settings';
  // On the Jobs tab, backing out of a conversation opened from the inbox returns to the inbox.
  const { setInboxReturn, openInbox } = useChat();
  useEffect(() => setInboxReturn(tab === 'jobs'), [tab]); // eslint-disable-line react-hooks/exhaustive-deps
  // A booking card can open its parts request in the Parts tab.
  const [partsFocus, setPartsFocus] = useState<string | null>(null);
  // OnMart: which part of it is open (the marketplace, job parts, referrals) and which marketplace section (the bottom bar).
  const [martTop, setMartTop] = useState<OnMartTop>('mart');
  const [martSection, setMartSection] = useState<MartSegment>('shops');
  const [martSeed, setMartSeed] = useState('');
  const [martShopReq, setMartShopReq] = useState<{ id: string; at: number; ask?: boolean } | null>(null);
  // A chat can send the garage to OnMart with a part searched (a part it has to buy for a job).
  useEffect(() => {
    setMartOpener((part) => {
      setMartTop('mart');
      setMartSection('shops');
      setMartSeed('');
      setTimeout(() => setMartSeed(part), 0);
      setTab('parts');
    });
    setShopOpener((shopId, ask) => {
      setMartTop('mart');
      setMartSection('shops');
      setMartShopReq({ id: shopId, at: Date.now(), ask });
      setTab('parts');
    });
    return () => {
      setMartOpener(null);
      setShopOpener(null);
    };
  }, []);
  // Inside OnMart each page shows what is new on it (a shop has the part, a reply to a wall post, a shop writing back, an order that moved); opening the page clears it
  // (the counts show on MartTopTabs). The page being open counts what is on it as seen.
  useEffect(() => {
    if (tab !== 'parts' || martTop !== 'mart') return;
    if (martSection === 'mine') markSeen('requests');
    else if (martSection === 'wall') markSeen('wall');
    else if (martSection === 'orders') markSeen('orders');
  }, [tab, martTop, martSection, attention.total, markSeen]);
  // How far the headers have scrolled away on this page: the title band and the page's own tab bar both follow it.
  const header = useCollapsingHeader();
  // A bid sent: the Jobs page's header (and its chips) comes back down, so "My bids" is in view for the token to land on.
  useEffect(() => onFly((k) => k === 'bid' && header.reset()), [header.reset]);
  const martShift = header.shift;
  const [bandH, setBandH] = useState(76);
  const [martHeadH, setMartHeadH] = useState(76);
  // OnMart's title row leaves in one smooth glide once the list has moved a little, and returns when the list is back at the top. (Moving it with the finger, as the other pages do,
  // made it jitter against the list's own movement.) The two thresholds keep it from flickering around one position.
  const martHidden = useRef(false);
  // Stable functions: OnMart's screen resets the header whenever these change, so a new one on every render (a toast, a badge) would unfold the header mid-scroll.
  const onMartBarShown = useCallback((v: boolean) => { martHidden.current = !v; header.setShown(v); }, [header.setShown]);
  const onMartReset = useCallback(() => { martHidden.current = false; header.reset(); }, [header.reset]);
  const onMartScrollY = useCallback((y: number) => {
    if (!martHidden.current && y > 24) { martHidden.current = true; header.setShown(false); }
    else if (martHidden.current && y < 6) { martHidden.current = false; header.setShown(true); }
  }, [header.setShown]);
  useEffect(() => {
    header.reset();
  }, [tab, header.reset]);
  // One way to a page from Home or the menu: SOS opens the Jobs page's full-screen SOS, Messages opens the inbox, OnMart opens on its Shops page.
  const go = (d: HomeDest | 'home') => {
    if (d === 'home') setTab('home');
    else if (d === 'chat') openInbox();
    else if (d === 'sos') {
      setTab('jobs');
      setSosOpen(true);
    } else {
      if (d === 'parts') {
        setMartTop('mart');
        setMartSection('shops');
      }
      setTab(d);
    }
  };
  const openParts = (requestId: string) => {
    setPartsFocus(requestId);
    setMartTop('jobs');
    setTab('parts');
  };
  // Home: while the page scrolls, the floating chat button slides half off the right edge so it covers less of the tiles' own buttons; it comes back when the scroll stops.
  const chatTuck = useRef(new Animated.Value(0)).current;
  const chatW = useRef(96);
  const tucked = useRef(false);
  const tuckChat = useCallback((on: boolean) => {
    if (tucked.current === on) return;
    tucked.current = on;
    Animated.timing(chatTuck, { toValue: on ? 1 : 0, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [chatTuck]);
  useEffect(() => tuckChat(false), [tab, tuckChat]);
  const fade = useRef(new Animated.Value(0)).current;
  // Changing page (a bottom tab, or SOS opening / closing) brings the new page in: it fades up and rises a little.
  const pageAnim = useRef(new Animated.Value(1)).current;
  backHome.current = () => {
    if (tab === 'home') return false;
    setSosOpen(false);
    go('home');
    return true;
  };
  const pageKey = `${tab}|${sosFull}`;
  const lastPage = useRef(pageKey);
  useEffect(() => {
    if (lastPage.current === pageKey) return;
    lastPage.current = pageKey;
    pageAnim.setValue(0);
    Animated.timing(pageAnim, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [pageKey, pageAnim]);
  const [fadeColor, setFadeColor] = useState(Colors.bgBody);
  const firstRender = useRef(true);
  const [fontsLoaded] = useFonts({
    NotoSansSinhala_400Regular,
    NotoSansSinhala_500Medium,
    NotoSansSinhala_600SemiBold,
    NotoSansSinhala_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setFadeColor(isDark ? '#f0f0f0' : '#07090e');
    fade.setValue(0.75);
    Animated.timing(fade, { toValue: 0, duration: 450, useNativeDriver: true }).start();
  }, [isDark, fade]);

  if (!fontsLoaded) return null;

  // Jobs, Schedule and OnMart have a top header band; SOS and Profile start right at the top.
  // On OnMart only the title header folds away; the four section words (and the page's own pinned bar) stay at the top, as in the owner app.
  // Jobs and Schedule draw their own PageBand inside the page, so there is nothing to measure here: they fold by its title row.
  const ownBand = (tab === 'jobs' && !sosFull) || tab === 'schedule' || tab === 'activity';
  const band = ownBand ? PAGE_BAND_FOLD : onSchedulePage || tab === 'parts' ? bandH : 0;
  const fold = tab === 'parts' && martTop === 'mart' ? martHeadH : band;

  return (
    <SafeAreaProvider>
      <HomeNavProvider value={{ openDrawer: () => setDrawerOpen(true), goHome: () => { setSosOpen(false); go('home'); }, goTo: (t) => go(t) }}>
      <StatusBar style={isDark || tab === 'home' || navyTop || sosFull ? 'light' : 'dark'} />
      <SafeAreaView style={[styles.container, (tab === 'garage' || tab === 'shop' || tab === 'team' || tab === 'customers' || tab === 'reviews' || tab === 'offers' || tab === 'help' || tab === 'settings' || plainTop || sosFull) && styles.containerFull, navyTop && { backgroundColor: tab === 'parts' ? MART_FOREST : pageHeaderBlue().from }, (tab === 'home' || sosFull) && { backgroundColor: navy() }]} edges={['top']}>
        <Animated.View style={{ flex: 1, overflow: 'hidden', opacity: pageAnim, transform: [{ translateY: pageAnim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
        {(tab === 'jobs' && !sosFull) || onSchedulePage || tab === 'parts' ? (
          // Jobs, Schedule and OnMart: the title band and the sheet move up together as the page's list scrolls (a transform, so
          // nothing is re-laid out). The block reaches one band-height past the bottom (under the bottom bar), so when it has
          // moved up it still fills the screen. The page's own tab bar moves with it (see the page).
          <Animated.View style={{ flex: 1, marginBottom: -fold, backgroundColor: tab === 'parts' ? MART_FOREST : undefined, transform: [{ translateY: martShift.interpolate({ inputRange: [0, HEADER_SCROLL], outputRange: [0, -fold], extrapolate: 'clamp' }) }] }}>
            <View onLayout={(e) => e.nativeEvent.layout.height > 0 && setBandH(e.nativeEvent.layout.height)}>
              {tab === 'parts' && <View onLayout={(e) => e.nativeEvent.layout.height > 0 && setMartHeadH(e.nativeEvent.layout.height)}><MartPageHeader /></View>}
              {/* OnMart's four sections sit across the top under its header (the owner app's pattern); the Home button is in the header. */}
              {tab === 'parts' && martTop === 'mart' && <MartTopTabs section={martSection} onSection={(next) => { setMartTop('mart'); setMartSection(next); }} />}
              {onSchedulePage && tab !== 'schedule' && tab !== 'activity' && (
                <AppPageHeader
                  title={scheduleView === 'activity' ? 'Activity' : 'Schedule'}
                  subtitle={scheduleView === 'activity' ? 'ගනුදෙනු සහ ආදායම' : 'දෛනික කාලසටහන'}
                  icon={scheduleView === 'activity' ? <ClipboardLineIcon active size={24} /> : <ScheduleLineIcon active size={24} />}
                  actions={
                    // Two calendars that can be told apart: the Schedule's is the plain calendar (blue); the Activity's is a calendar with a coin on its page (green), for the money.
                    <HeaderIconButton onPress={() => setCalendarOpen(true)} label={scheduleView === 'activity' ? 'Open transactions calendar' : 'Open schedule calendar'} count={scheduleBadge} background={pageBg()}>
                      <CalendarGridIcon size={32} color={Colors.textMain} />
                    </HeaderIconButton>
                  }
                />
              )}
            </View>
            {/* The tab's screen overlaps the header band with rounded top corners, like the owner app. */}
            {/* The sheet overlaps the band by 18px with rounded corners; as the header folds away the overlap and the corners go too, so the sheet ends exactly at the top of the screen (nothing of it is cut off). */}
            <Animated.View
              style={[
                styles.sheet,
                plainTop && styles.sheetFull,
                !plainTop && {
                  marginTop: martShift.interpolate({ inputRange: [0, HEADER_SCROLL], outputRange: [-18, 0], extrapolate: 'clamp' }),
                  borderTopLeftRadius: martShift.interpolate({ inputRange: [0, HEADER_SCROLL], outputRange: [24, 0], extrapolate: 'clamp' }),
                  borderTopRightRadius: martShift.interpolate({ inputRange: [0, HEADER_SCROLL], outputRange: [24, 0], extrapolate: 'clamp' }),
                },
              ]}
            >
              {tab === 'jobs' && <JobFeedScreen shift={martShift} onScrollY={header.onScrollY} onOpenSos={() => setSosOpen(true)} />}
              {tab === 'schedule' && <ScheduleScreen onOpenParts={openParts} shift={martShift} onScrollY={header.onScrollY} />}
              {tab === 'activity' && <GarageActivityView onOpenCalendar={() => setCalendarOpen(true)} />}
              {tab === 'parts' && (
                <OnMartScreen shift={martShift} onScrollY={onMartScrollY} setBarShown={onMartBarShown} reset={onMartReset} bandHeight={band} top={martTop} onTopChange={setMartTop} section={martSection} onSectionChange={setMartSection} searchSeed={martSeed} shopRequest={martShopReq} focusId={partsFocus} onFocusHandled={() => setPartsFocus(null)} />
              )}
            </Animated.View>
          </Animated.View>
        ) : (
          <>
            {/* SOS is full screen: its own navy header (avatar, Home button) replaces the old back bar. */}
            {tab === 'home' && <GarageHome onGo={go} onOpenDrawer={() => setDrawerOpen(true)} onOpenParts={openParts} onScrolling={tuckChat} />}
            {/* The tab's screen overlaps the header band with rounded top corners, like the owner app. */}
            {tab !== 'home' && <View style={[styles.sheet, (tab === 'garage' || tab === 'shop' || tab === 'team' || tab === 'customers' || tab === 'reviews' || tab === 'offers' || tab === 'help' || tab === 'settings' || sosFull) && styles.sheetFull]}>
              {sosFull && <SOSInboxScreen />}
              {tab === 'garage' && <GarageProfileScreen shift={martShift} onScrollY={header.onScrollY} />}
              {tab === 'shop' && <MyShopScreen />}
              {tab === 'team' && <TeamScreen />}
              {tab === 'customers' && <CustomersScreen />}
              {tab === 'reviews' && <ReviewsLevelScreen />}
              {tab === 'offers' && <OffersScreen />}
              {tab === 'help' && <HelpScreen />}
              {tab === 'settings' && <SettingsScreen />}
            </View>}
          </>
        )}
        </Animated.View>
        {/* The chat icon floats at the bottom right, just above the tab bar. */}
        {!sosFull && !(tab === 'home' && editingHome) && (
        <Animated.View style={[styles.floatChat, { transform: [{ translateX: chatTuck.interpolate({ inputRange: [0, 1], outputRange: [0, chatW.current / 2 + 14] }) }] }]} pointerEvents="box-none">
          <View onLayout={(e) => (chatW.current = e.nativeEvent.layout.width)}>
            <ChatHeaderButton />
          </View>
          <ChatTuckCount opacity={chatTuck} />
        </Animated.View>
        )}
        {/* A technician's repair charge waits for the owner during an SOS job: it follows the owner to every screen until answered. */}
        <SosApprovalBanner />
        <FlyLayer />
      </SafeAreaView>
      {/* Outside the safe-area view and last, so no header band or sheet is drawn over a notice. */}
      {/* The SOS page's header holds its switch and settings: a notice drops below it. */}
      <Toast below={sosFull ? 56 : 0} />

      <GarageDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} onGo={go} martCount={partsBadge + attention.total} />
      <GarageCalendar visible={calendarOpen} onClose={() => setCalendarOpen(false)} view={scheduleView} />
      {/* The job just closed with the owner's code: what did the customer actually pay? */}
      {/* During an SOS job the question is asked inside its screen (below), so it is not hidden behind it. */}
      {!dispatch && <PaymentPrompt />}
      <PaymentReminders />
      {/* The garage job an SOS turned into, opened from the end of that SOS. */}
      {!dispatch && !!sosJobId && <SosJobView id={sosJobId} onClose={() => setSosJobId(null)} />}
      <CloseGarageSheet />

      {/* Hardware back behaves like the dispatch header button. */}
      <Modal visible={!!dispatch} animationType="slide" statusBarTranslucent onRequestClose={leaveDispatch}>
        {dispatch && <SOSDispatchScreen key={dispatch.id} />}
        {dispatch && <PaymentPrompt />}
        {/* Below the SOS header, so the step number stays readable. */}
        <Toast below={68} />
      </Modal>

      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: fadeColor, opacity: fade }]} />
      </HomeNavProvider>
    </SafeAreaProvider>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: headerBand().bg },
    containerFull: { backgroundColor: pageBg() },
    sheetFull: { marginTop: 0, borderTopLeftRadius: 0, borderTopRightRadius: 0 },
    flex1: { flex: 1 },
    sheet: { flex: 1, marginTop: -18, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden', backgroundColor: pageBg() },
    nav: { position: 'absolute', left: 0, right: 0, bottom: 0 },
    sosBar: { paddingHorizontal: 14, paddingTop: 8, paddingBottom: 6, backgroundColor: pageBg() },
    sosBack: { alignSelf: 'flex-start', height: 36, paddingHorizontal: 16, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: getThemeMode() === 'dark' ? Colors.borderColor : '#dadce0' },
    sosBackText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: getThemeMode() === 'dark' ? '#8db1ff' : '#1c69d4' },
    calendarBtn: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : '#e6eefb' },
    calendarBtnMoney: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(129, 201, 149, 0.16)' : '#e6f4ea' },
    // The OnChat pill floats at the bottom right, just above the tab bar (72px high).
    floatChat: { position: 'absolute', top: 'auto', bottom: 24, right: 14, zIndex: 50 },
    // The same badge as on the whole button (OnChatPill), moved to the left corner. top 1 = the pill sits 7 down in its 44 box, less the badge's 6.
    tuckCount: { position: 'absolute', left: -6, top: 1, zIndex: 4, minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffed2f', borderWidth: 1.5, borderColor: '#003089' },
    tuckCountText: { fontSize: 9, fontFamily: FONTS.bodyBold, color: '#003089' },
  })
);
