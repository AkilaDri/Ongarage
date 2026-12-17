import { onFly } from './utils/fly';
import { FlyLayer } from './components/FlyLayer';
import { GarageActivityView } from './components/GarageActivityView';
import { GarageCalendar } from './components/GarageCalendar';
import { pageBg } from './utils/pageBg';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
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
import { BottomNav, CalendarGridIcon, JobsLineIcon, ClipboardLineIcon, Icon, HeaderIconButton, pageHeaderBlue, OnMartIcon, FONTS, ScheduleLineIcon, type NavAlert, TitleBand, Colors, ThemeProvider, themedStyles, useTheme, headerBand, getThemeMode, setAppShape, setAppTone, setDesignScale } from '@ongarage/shared';

// The garage app has PickMe's shapes (big rounded cards, pill buttons and chips, light edges, soft shadows); the other apps keep the Material shapes. Set before the first screen is drawn.
setAppShape('pickme');
// The garage app follows the design scale (radii, spacing, type) as the owner app does (DESIGN.md).
setDesignScale({ radii: true, spacing: true, type: true });
// The same navy header, nav ink and yellow accent as the owner app.
setAppTone({ header: { bg: '#0e2a5c', title: '#ffffff', sub: '#dbe4f5' }, navInk: '#0e2a5c', navAccent: '#fcd535' });
import { GarageProvider, useGarage } from './context/GarageContext';
import { PartsProvider, useParts } from './context/PartsContext';
import { ACTIVE_STAGES, MartProvider, useMart } from './context/MartContext';
import { MART_TABS, type MartNavId } from './constants/martTabs';
import { setMartOpener, setShopOpener } from './utils/martBridge';
import { SosApprovalBanner } from './components/SosApprovalBanner';
import { PaymentPrompt } from './components/PaymentPrompt';
import { PaymentReminders } from './components/PaymentReminders';
import type { MartSegment } from './screens/MartScreen';
import { type OnMartTop } from './screens/OnMartScreen';
import { HEADER_SCROLL, useCollapsingHeader } from './utils/collapsingHeader';
import { chatDockDrop, chatDockOffset } from './utils/chatDock';
import { WallProvider } from './context/WallContext';
import { ChatProvider, useChat } from './context/ChatContext';
import { ChatHeaderButton } from './components/ChatHeaderButton';
import { HomeNavProvider } from './components/HomeHeaderButtons';
import { AppPageHeader } from './components/AppPageHeader';
import { GARAGE_TABS, type TabId } from './constants/tabs';
import { GarageHome } from './components/home/GarageHome';
import { GarageDrawer } from './components/home/GarageDrawer';
import { HomeLayoutProvider } from './context/HomeLayoutContext';
import type { HomeDest } from './constants/homeLayout';
import { Toast } from './components/Toast';
import { SOSDispatchScreen } from './screens/SOSDispatchScreen';
import { JobFeedScreen } from './screens/JobFeedScreen';
import { SOSInboxScreen } from './screens/SOSInboxScreen';
import { ScheduleScreen } from './screens/ScheduleScreen';
import { GarageProfileScreen } from './screens/GarageProfileScreen';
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
function AppShell() {
  const { isDark } = useTheme();
  // The open job (if any) is held by the store; several committed jobs can run at once.
  const { dispatch, leaveDispatch, directs, requests, bookings, activeJobs, isOpen } = useGarage();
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
  // requests while online (red strobe), a technician on the move to the site (blue radar), a job running (calm green).
  const pendingApprovals = activeJobs.filter((d) => d.priceApproval?.status === 'pending');
  const sosAlert: NavAlert | undefined = pendingApprovals.length
    ? 'approval'
    : isOpen && requests.length
      ? 'incoming'
      : activeJobs.some((d) => d.stage === 'techAccept' || d.stage === 'enroute')
        ? 'enroute'
        : activeJobs.length
          ? 'active'
          : undefined;
  const badges: Partial<Record<TabId, number>> = { jobs: newDirects + (pendingApprovals.length || requests.length), schedule: scheduleBadge, parts: partsBadge + attention.total };
  
  // Home (the Bento tiles) is the screen the garage opens on; the menu on its photo and the tiles reach every other page.
  const [tab, setTab] = useState<TabId>('home');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [recent, setRecent] = useState<HomeDest[]>(['jobs', 'schedule']);
  // The SOS chip on the Jobs page opens SOS full screen (no header, like the old SOS tab); the Jobs tab brings the page back.
  const [sosOpen, setSosOpen] = useState(false);
  const sosFull = tab === 'jobs' && sosOpen;
  useEffect(() => setSosOpen(false), [tab]);
  // Schedule and Activity (every transaction, with the commissions) are two bottom tabs that share one page layout.
  const [calendarOpen, setCalendarOpen] = useState(false);
  const scheduleView: 'schedule' | 'activity' = tab === 'activity' ? 'activity' : 'schedule';
  const onSchedulePage = tab === 'schedule' || tab === 'activity';
  // Schedule, Activity and OnMart all start with the same page header, so their sheet is plain (no rounded corners over a sky band) and the floating chat icon gives way to the header's ONCHAT pill.
  const plainTop = onSchedulePage || tab === 'parts';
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
  // Inside OnMart each page shows what is new on it (a shop has the part, a reply to a wall post, a shop writing back, an order that moved); opening the page clears it.
  const martBadges: Partial<Record<MartNavId, number>> = { mine: attention.requests, wall: attention.wall, orders: attention.orders };
  const martTabs = MART_TABS.map((t) => ({ ...t, badge: martBadges[t.id] || undefined, alert: martBadges[t.id] ? ('enroute' as const) : undefined }));
  // The page being open counts what is on it as seen.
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
  useEffect(() => {
    header.reset();
  }, [tab, header.reset]);
  // One way to a page from Home or the menu: SOS opens the Jobs page's full-screen SOS, Messages opens the inbox, OnMart opens on its Shops page.
  const go = (d: HomeDest | 'home') => {
    if (d !== 'home') setRecent((r) => [d, ...r.filter((x) => x !== d)].slice(0, 3));
    if (d === 'home') setTab('home');
    else if (d === 'chat') openInbox();
    else if (d === 'sos') {
      setTab('jobs');
      setTimeout(() => setSosOpen(true), 0);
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
  const fade = useRef(new Animated.Value(0)).current;
  // Changing page (a bottom tab, or SOS opening / closing) brings the new page in: it fades up and rises a little.
  const pageAnim = useRef(new Animated.Value(1)).current;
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
  const band = (tab === 'jobs' && !sosFull) || onSchedulePage || tab === 'parts' ? bandH : 0;

  return (
    <SafeAreaProvider>
      <HomeNavProvider value={{ openDrawer: () => setDrawerOpen(true), goHome: () => { setSosOpen(false); go('home'); } }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <SafeAreaView style={[styles.container, (tab === 'garage' || plainTop || sosFull) && styles.containerFull, plainTop && { backgroundColor: pageHeaderBlue().from }]} edges={['top']}>
        <Animated.View style={{ flex: 1, opacity: pageAnim, transform: [{ translateY: pageAnim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
        {(tab === 'jobs' && !sosFull) || onSchedulePage || tab === 'parts' ? (
          // Jobs, Schedule and OnMart: the title band and the sheet move up together as the page's list scrolls (a transform, so
          // nothing is re-laid out). The block reaches one band-height past the bottom (under the bottom bar), so when it has
          // moved up it still fills the screen. The page's own tab bar moves with it (see the page).
          <Animated.View style={{ flex: 1, marginBottom: -band, transform: [{ translateY: martShift.interpolate({ inputRange: [0, HEADER_SCROLL], outputRange: [0, -band], extrapolate: 'clamp' }) }] }}>
            <View onLayout={(e) => e.nativeEvent.layout.height > 0 && setBandH(e.nativeEvent.layout.height)}>
              {tab === 'parts' && <AppPageHeader title="OnMart" subtitle="කොටස් වෙළඳපොළ" icon={<OnMartIcon size={24} color="#1c69d4" />} />}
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
                <OnMartScreen shift={martShift} onScrollY={header.onScrollY} setBarShown={header.setShown} reset={header.reset} bandHeight={band} top={martTop} onTopChange={setMartTop} section={martSection} onSectionChange={setMartSection} searchSeed={martSeed} shopRequest={martShopReq} focusId={partsFocus} onFocusHandled={() => setPartsFocus(null)} />
              )}
            </Animated.View>
          </Animated.View>
        ) : (
          <>
            {/* SOS is full screen; this slim bar is the way back to the Jobs window (the Jobs tab does the same). */}
            {sosFull && (
              <View style={styles.sosBar}>
                <Pressable style={styles.sosBack} onPress={() => setSosOpen(false)} accessibilityRole="button" accessibilityLabel="Back to jobs">
                  <Text style={styles.sosBackText}>‹  රැකියා වෙත ආපසු</Text>
                </Pressable>
              </View>
            )}
            {tab === 'home' && <GarageHome onGo={go} onOpenDrawer={() => setDrawerOpen(true)} />}
            {/* The tab's screen overlaps the header band with rounded top corners, like the owner app. */}
            {tab !== 'home' && <View style={[styles.sheet, (tab === 'garage' || sosFull) && styles.sheetFull]}>
              {sosFull && <SOSInboxScreen />}
              {tab === 'garage' && <GarageProfileScreen shift={martShift} onScrollY={header.onScrollY} />}
            </View>}
          </>
        )}
        </Animated.View>
        {/* OnMart keeps its own section bar (Shops, Requests, Home, On Feed, Orders); every other page has no bottom bar. */}
        {tab === 'parts' && (
          <View style={styles.nav}>
            <BottomNav
              items={martTabs}
              activeTab={(martTop === 'mart' ? martSection : '') as MartNavId}
              onTabChange={(next) => {
                // The garage in the middle goes Home. OnMart always opens on its Shops tab the next time.
                if (next === 'ongarage') {
                  setMartTop('mart');
                  setMartSection('shops');
                  setTab('home');
                  return;
                }
                setMartTop('mart');
                setMartSection(next);
              }}
            />
          </View>
        )}
        {/* The chat icon floats at the bottom right, just above the tab bar. */}
        {!plainTop && (
        <Animated.View style={styles.floatChat} pointerEvents="box-none">
          <ChatHeaderButton />
        </Animated.View>
        )}
        {/* A technician's repair charge waits for the owner during an SOS job: it follows the owner to every screen until answered. */}
        <SosApprovalBanner />
        <Toast />
        <FlyLayer />
      </SafeAreaView>

      <GarageDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} onGo={go} recent={recent} />
      <GarageCalendar visible={calendarOpen} onClose={() => setCalendarOpen(false)} view={scheduleView} />
      {/* The job just closed with the owner's code: what did the customer actually pay? */}
      <PaymentPrompt />
      <PaymentReminders />

      {/* Hardware back behaves like the dispatch header button. */}
      <Modal visible={!!dispatch} animationType="slide" statusBarTranslucent onRequestClose={leaveDispatch}>
        {dispatch && <SOSDispatchScreen key={dispatch.id} />}
        <Toast topOffset={84} />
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
  })
);
