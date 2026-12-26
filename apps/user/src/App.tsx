import { FlyLayer } from './components/FlyLayer';
import { pageBg } from './utils/material';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, View, StyleSheet, Modal, Text, Pressable, useWindowDimensions } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  NotoSansSinhala_400Regular,
  NotoSansSinhala_500Medium,
  NotoSansSinhala_600SemiBold,
  NotoSansSinhala_700Bold,
} from '@expo-google-fonts/noto-sans-sinhala';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import Svg, { Path } from 'react-native-svg';
import { Icon, CalendarGridIcon, pageHeaderBlue, Colors, FONTS, getThemeMode, Gradient, Pulse, themedStyles } from '@ongarage/shared';
import { getAppTone, setDesignScale, ThemeProvider, useTheme, setAppShape, setSheetHandleOnly, setAppPalette, setAppTone, setCardCorner } from '@ongarage/shared';

// This app has PickMe's shapes too (big rounded cards, pill buttons and chips, light edges, soft shadows), like the garage app. Set before the first screen is drawn.
setAppShape('pickme');
setCardCorner(22);
// The owner app is the reference for the design scale: radii on the scale (shared pieces follow it only here; the other apps keep their own values).
setDesignScale({ radii: true, spacing: true, type: true });
setSheetHandleOnly(true);
// The same blue and yellow as Home on every tab: the page header band is the Home blue with white titles, and the bottom tabs are blue with yellow details.
const HOME_TONE = { header: { bg: '#0e2a5c', title: '#ffffff', sub: '#dbe4f5' }, navInk: '#0e2a5c', navAccent: '#fcd535' };
// OnMart is its own place: the same layout under a deep teal (nearly as dark as the navy), the logo's yellow as the small accent and the app's navy for controls.
const MART_TONE = { header: { bg: MART_BAND_BG, title: '#ffffff', sub: '#d3eadb' }, navInk: '#00482f', navAccent: '#9ae600', navy: '#00482f', primary: '#008254', edge: '#9ae600' };
setAppTone(HOME_TONE);
// The owner app's page is white and its cards are the light grey (the other apps keep grey pages with white cards).
setAppPalette({ light: { bgBody: '#f8fafc', sheetBg: '#f8fafc', bgCard: '#ffffff', primary: '#1c69d4', primaryLight: '#60a5fa' } });
import { VehiclesProvider, useVehicles } from './context/VehiclesContext';
import { HandoverProvider } from './context/HandoverContext';
import { OwnerNav } from './components/OwnerNav';
import { MART_BAND_BG } from './utils/martInk';
import { setMartOpener, setSegmentOpener, setShopOpener } from './utils/martBridge';
import { setFittingOpener } from './utils/fittingBridge';
import { LocationProvider } from './context/LocationContext';
import { LanguageProvider } from './context/LanguageContext';
import { MartProvider, useMart } from './context/MartContext';
import { WallProvider } from './context/WallContext';
import { BidsProvider } from './context/BidsContext';
import { NoticeProvider, useNotice } from './context/NoticeContext';
import { ChatProvider } from './context/ChatContext';
import { BookingsProvider } from './context/BookingsContext';
import { SOSRecordsProvider } from './context/SOSRecordsContext';
import { SavedGaragesProvider } from './context/SavedGaragesContext';
import { PendingRepairsProvider } from './context/PendingRepairsContext';
import { WorkshopProvider } from './context/WorkshopContext';
import { ProfileProvider } from './context/ProfileContext';
import { Header, HEADER_BAND_H } from './components/Header';
import { HOME_FLOW } from './constants/homeFlow';
import { PlaceCommunityProvider } from './context/PlaceCommunityContext';
import { EvBookingProvider } from './context/EvBookingContext';
import { TowProvider } from './context/TowContext';
import { TowRecordsProvider } from './context/TowRecordsContext';
import { TowFlow, type TowStatus } from './screens/tow/TowFlow';
import { HomeSearch } from './components/home/HomeSearch';
import { HomeTop } from './components/home/HomeTop';
import { GarageReviewsSheet } from './components/GarageReviewsSheet';
import { ChatHeaderButton } from './components/ChatHeaderButton';
import { OnGarageLogo } from './components/home/OnGarageLogo';
import { AppPageHeader } from './components/AppPageHeader';
import { BidBookingSheet } from './components/BidBookingSheet';
import { ServiceReminders } from './components/ServiceReminders';
import { SosJobView } from './components/workshop/SosJobView';
import { PaymentReminders } from './components/PaymentReminders';
import { PayFirstSheet, PayStandingBanner } from './components/PayStandingViews';
import { setBookingOpener, type BookingInitial } from './utils/bookingBridge';
import type { AppliedOffer } from './types';
import { MOCK_GARAGES } from './constants/mockData';
import { usePayStanding } from './context/PayStanding';
import { chatDockOffset, chatHide, chatLift } from './utils/chatDock';
import { OrderStrip } from './components/home/OrderStrip';
import { openActivityCalendar } from './utils/activityCalendar';
import { focusActivity } from './utils/activityFocus';
import { BIDS_TITLE_H, PAGE_TITLE_H } from './constants/layout';
import { Toast } from './components/Toast';
import { DirectBookingSheet } from './components/DirectBookingSheet';
import { BookedPrompt } from './components/BookedPrompt';
import { HomeScreen } from './screens/HomeScreen';
import { SOSMapPickerScreen } from './screens/SOSMapPickerScreen';
import { SOSFlowScreen } from './screens/SOSFlowScreen';
import { ServiceBrowseScreen } from './screens/ServiceBrowseScreen';
import { PostJobScreen } from './screens/PostJobScreen';
import { BidsScreen, type BidsTab } from './screens/BidsScreen';
import { ActivityScreen } from './screens/ActivityScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { MartScreen } from './screens/MartScreen';
import { USER_TABS, type MartSegment, type TabId } from './constants/tabs';
import { categoryInfo, type Garage, type JobDraft, type PickedLocation, type ServiceCategory } from '@ongarage/shared';

// The title band other tabs show instead of the greeting header (Home has the header; Account has nothing and uses the full screen).
/** Marks what is on the OnMart page the owner has open (My requests / Open wall / Orders) as seen, so its count on the bottom bar clears. */
const MartSeenTracker: React.FC<{ active: boolean; segment: string }> = ({ active, segment }) => {
  const { markSeen, attention } = useMart();
  useEffect(() => {
    if (!active) return;
    if (segment === 'mine') markSeen('requests');
    else if (segment === 'wall') markSeen('wall');
    else if (segment === 'orders') markSeen('orders');
  }, [active, segment, attention.total, markSeen]);
  return null;
};

/** On the web: is the touch inside something that scrolls sideways (a row of chips, a carousel)? Those keep their own sideways drags. */
const inSideScroller = (e: { nativeEvent?: unknown }) => {
  if (Platform.OS !== 'web') return false;
  let el = (e.nativeEvent as { target?: HTMLElement } | undefined)?.target ?? null;
  while (el && el !== document.body) {
    if (el.scrollWidth > el.clientWidth + 2 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowX)) return true;
    el = el.parentElement;
  }
  return false;
};

const TAB_TITLES: Partial<Record<TabId, string>> = { bids: 'Your Bids', activity: 'Activity', mart: 'OnMart' };
/** The title bar of every tab but Home: a plain line of text at the top of the screen. */

// Banner sizes: stacked cards at the top of Home, one compact row once the page is scrolled.
const ROW_H = 98;
const ROW_GAP = 16; // space between the SOS row and the free-quotes row
// The SOS and Quotes cards are the same size; the search bar (HOME_FLOW 'search') sits under them, on its own row.
const SEARCH_ROW_H = 54;
// One card holds the SOS row, the free-quotes row and the search bar.
const SEARCH_GAP = 14; // space between the free-quotes row and the search bar
const BTN_H = 152; // each action button (circle + badge row, title, line)
const CARD_OUT = BTN_H + 20; // the white card round the two buttons (10px padding)
const CARD_H = CARD_OUT + SEARCH_GAP + SEARCH_ROW_H + 8;
const BANNER_GAP = 8;
const COMPACT_H = 56;

// Soft diagonal washes over the banners' base colours (lighter at the top left, deeper at the bottom right).
const JOB_TOP_H = 72;
const JOB_H = HOME_FLOW === 'search' ? 120 : JOB_TOP_H;
const SOS_GRADIENT = [
  { offset: '0', color: '#ff6a6a' },
  { offset: '0.55', color: '#e5283c' },
  { offset: '1', color: '#b3142e' },
];
const JOB_GRADIENT = [
  { offset: '0', color: '#5b9bff' },
  { offset: '0.55', color: '#0e2a5c' },
  { offset: '1', color: '#1b3fb5' },
];

type SOSStage = 'closed' | 'map' | 'flow';

SplashScreen.preventAutoHideAsync();

// A phone with the three-button (or two-button) navigation bar reports a tall bottom inset (48 dp); gesture navigation reports a thin one (24 dp or less).
// Only the tall one is cleared, so the tab bar sits above the buttons; with gestures the bar keeps the edge-to-edge look.
const NAV_BAR_INSET = (initialWindowMetrics?.insets.bottom ?? 0) > 30 ? initialWindowMetrics!.insets.bottom : 0;

export default function App() {
  return (
    <LanguageProvider>
    <ThemeProvider>
      <NoticeProvider>
        <WorkshopProvider>
          <ProfileProvider>
          <VehiclesProvider>
            <HandoverProvider>
            <BookingsProvider>
              <SOSRecordsProvider>
                <PendingRepairsProvider>
                  <SavedGaragesProvider>
                    <AppShell />
                  </SavedGaragesProvider>
                </PendingRepairsProvider>
              </SOSRecordsProvider>
            </BookingsProvider>
            </HandoverProvider>
          </VehiclesProvider>
          </ProfileProvider>
        </WorkshopProvider>
      </NoticeProvider>
    </ThemeProvider>
    </LanguageProvider>
  );
}

// Reading the theme here re-renders the whole tree on a switch, so every screen
// picks up the new palette without remounting (and without losing its state).
const TAGLINE = "Sri Lanka's Largest Online Garage";

function AppShell() {
  const { width: winW } = useWindowDimensions();
  const { isDark } = useTheme();
  const fade = useRef(new Animated.Value(0)).current;
  const [fadeColor, setFadeColor] = useState(Colors.bgBody);
  const firstRender = useRef(true);
  const sheetScroll = useRef(new Animated.Value(0)).current;
  // How far the two banners have folded into their compact, pinned row (0 = stacked cards, 1 = the row at the top): they get there after a short scroll
  // (BANNER_FOLD_PX), while `sheetScroll` (the sheet's rise, one for one with the finger) takes longer.
  const bannerFold = useRef(new Animated.Value(0)).current;
  const scrollY = useRef(0);
  const [headerH, setHeaderH] = useState(80);
  // Where Home's action card starts in the page; once it has scrolled away a compact copy sticks to the top.
  const [homeCardY, setHomeCardY] = useState(150);
  // Width of the banner area: the two banners tween between stacked cards and one row of two.
  const [bannerW, setBannerW] = useState(358);
  // The pinned row is the full width of the header, the two banners side by side and the same size (the OnChat button docks below it).
  const half = (bannerW - BANNER_GAP) / 2;
  const btnW = (bannerW - 20 - 8) / 2;
  const lerp = (a: number, b: number) => sheetScroll.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  const lerpB = (a: number, b: number) => bannerFold.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  const fadeOut = bannerFold.interpolate({ inputRange: [0, 0.4], outputRange: [1, 0], extrapolate: 'clamp' });
  const fadeIn = bannerFold.interpolate({ inputRange: [0.6, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  // Once the card is folded to its compact row, the search and its touch zone must not take taps meant for the Quotes button.
  const [searchLive, setSearchLive] = useState(true);
  useEffect(() => {
    const id = bannerFold.addListener(({ value }) => setSearchLive(value < 0.5));
    return () => bannerFold.removeListener(id);
  }, [bannerFold]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    // Briefly veil the switch with the previous background so it cross-fades.
    setFadeColor(isDark ? '#f0f0f0' : '#07090e');
    fade.setValue(0.75);
    Animated.timing(fade, { toValue: 0, duration: 450, useNativeDriver: true }).start();
  }, [isDark, fade]);

  const [fontsLoaded] = useFonts({
    NotoSansSinhala_400Regular,
    NotoSansSinhala_500Medium,
    NotoSansSinhala_600SemiBold,
    NotoSansSinhala_700Bold,
    // The Latin face for machines that do not have Apple's own (see FONTS in the shared theme)
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const [activeTab, setActiveTab] = useState<TabId>('home');
  // Changing tab brings the new page in: the sheet fades up and rises a little.
  // Swiping the page sideways changes the tab, in the order of the bottom bar (left = the next tab, right = the one before). OnMart keeps its own sideways
  // gestures (swipe a request to the wall, its own bar), and anything that scrolls sideways or can be swiped open (SwipeCard) takes its own drags first.
  // On the web a sideways drag at the edge of the page is the browser's back / forward gesture; the page's own sideways swipe must not trigger it.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.style.overscrollBehaviorX = 'none';
    document.body.style.overscrollBehaviorX = 'none';
  }, []);
  const goTab = useRef<(dir: 1 | -1) => void>(() => {});
  goTab.current = (dir) => {
    if (activeTab === 'mart') return;
    const next = USER_TABS[USER_TABS.findIndex((t) => t.id === activeTab) + dir]?.id;
    if (!next) return;
    switchTab(next);
  };
  const tabSwipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (e, g) => Math.abs(g.dx) > 28 && Math.abs(g.dx) > Math.abs(g.dy) * 2.2 && !inSideScroller(e),
      onPanResponderTerminationRequest: () => true,
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) > 70 || (Math.abs(g.dx) > 35 && Math.abs(g.vx) > 0.5)) goTab.current(g.dx < 0 ? 1 : -1);
      },
    })
  ).current;
  const pageAnim = useRef(new Animated.Value(1)).current;
  const lastTab = useRef(activeTab);
  // The current page dims in place before the next tab shows.
  const dimAnim = useRef(new Animated.Value(1)).current;
  // Switching tabs from the bottom bar or a swipe: the current page dims and slides away, then the new tab is shown and comes in.
  // The brand veil between tabs: the screen fades to the header blue, the OnGarage logo grows in the middle, the new tab is put in place under it, and the veil lifts.
  const veil = useRef(new Animated.Value(0)).current;
  const logoGrow = useRef(new Animated.Value(0)).current;
  const switching = useRef(false);
  const switchTab = (next: TabId) => {
    if (next === activeTab || switching.current) return;
    // Only entering OnMart gets the brand veil; every other switch is instant.
    if (next !== 'mart') { setActiveTab(next); return; }
    switching.current = true;
    const native = Platform.OS !== 'web';
    Animated.parallel([
      Animated.timing(veil, { toValue: 1, duration: 280, easing: Easing.out(Easing.quad), useNativeDriver: native }),
      Animated.timing(logoGrow, { toValue: 1, duration: 450, easing: Easing.out(Easing.back(1.4)), useNativeDriver: native }),
    ]).start(() => {
      setActiveTab(next);
      setTimeout(() => {
        Animated.timing(veil, { toValue: 0, duration: 350, easing: Easing.in(Easing.quad), useNativeDriver: native }).start(() => {
          logoGrow.setValue(0);
          switching.current = false;
        });
      }, 900);
    });
  };
  useEffect(() => {
    if (lastTab.current === activeTab) return;
    lastTab.current = activeTab;
    if (activeTab !== 'mart') { pageAnim.setValue(1); dimAnim.setValue(1); return; }
    pageAnim.setValue(0);
    dimAnim.setValue(1);
    Animated.timing(pageAnim, { toValue: 1, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [activeTab, pageAnim, dimAnim]);
  const [martSegment, setMartSegment] = useState<MartSegment>('shops');
  const martHeaderCollapse = useRef(new Animated.Value(0)).current;
  // Natural height of the title band (the inner view keeps it even while the wrapper folds), so the band can fold to nothing.
  const [titleH, setTitleH] = useState(0);
  const foldableBar = activeTab === 'activity' || activeTab === 'bids' || activeTab === 'profile';
  const [sosStage, setSOSStage] = useState<SOSStage>('closed');
  // The chat icon can be hidden by a screen while it scrolls (Bids): then it must not catch taps either.
  const [chatBlocked, setChatBlocked] = useState(false);
  useEffect(() => {
    const id = chatHide.addListener(({ value }) => setChatBlocked(value > 0.5));
    return () => chatHide.removeListener(id);
  }, []);
  // The owner can leave a running SOS job for OnMart (to buy a part the technician needs) and come back to it.
  const [sosHidden, setSosHidden] = useState(false);
  const [sosJobId, setSosJobId] = useState<string | null>(null);
  const [martSeed, setMartSeed] = useState('');
  const [martShopReq, setMartShopReq] = useState<{ id: string; at: number; ask?: boolean } | null>(null);
  const [sosLocation, setSOSLocation] = useState<PickedLocation | null>(null);
  // A tow is running (the truck has accepted): Home hides its towing button until it ends.
  const [towStatus, setTowStatus] = useState<TowStatus>({ running: false, label: '', needsInput: false });
  // The owner put the running tow away: the flow is hidden and a return bar shows (on Home, and over the other tabs).
  const [towMinimised, setTowMinimised] = useState(false);
  const closeTow = () => {
    setTowMinimised(false);
    setSelectedService(null);
  };
  // The height of the Home banners: SOS, Repair, and towing when it shows.
  const bannersH = ROW_H + BANNER_GAP + JOB_H;
  // SOS takes the full top row only while a tow is minimised (its return bar is then the one thing to reach).
  const sosFull = towMinimised && towStatus.running;
  // While an SOS job runs (its flow is open, minimised or not), the towing button takes the whole row, as the SOS button does while a tow runs.
  const towFull = sosStage === 'flow';
  // What the SOS job is doing, for the status line while it is put away.
  const [sosStatus, setSosStatus] = useState({ label: '', needsAction: false });
  // A decision (a part, a price, the QR code) brings the owner back to the job without them looking for it.
  useEffect(() => {
    if (sosStatus.needsAction) setSosHidden(false);
  }, [sosStatus.needsAction]);
  // The active vehicle is the shared one (the Home header, Bids, Activity and the quick booking all follow it).
  const { activeVehicleId: selectedVehicle, setActiveVehicleId: setSelectedVehicle, vehicles: vehicleList } = useVehicles();
  const [selectedService, setSelectedService] = useState<ServiceCategory | null>(null);
  // A suggested job from Home ("Oil Change") opens its category with that sub-service picked.
  const [selectedSubName, setSelectedSubName] = useState<string | undefined>(undefined);
  const [postJob, setPostJob] = useState<{ draft: JobDraft | null } | null>(null);
  // A balance long overdue limits new work (marketplace/reliability.ts): a new job, a bid accepted, a direct booking. SOS, chat, OnMart and paying stay open.
  const standing = usePayStanding();
  const [payFirst, setPayFirst] = useState(false);
  // The accepted quote whose time is being booked (opened from Bids and from Activity).
  const [bookingJobId, setBookingJobId] = useState<string | null>(null);
  // The Received sheet is open to the top: the same top header bar then drops its heading and carries Free Quote, the cards / rows switch and the close mark.
  const [bidsUp, setBidsUp] = useState(false);
  const bidsMinimize = useRef<(() => void) | null>(null);
  const bidsOpenMap = useRef<(() => void) | null>(null);
  const bidsCloseMap = useRef<(() => void) | null>(null);
  // The map open full screen: the header then shows its close mark in place of the map icon.
  const [bidsMapOpen, setBidsMapOpen] = useState(false);
  // The Bids sheet's own measure of how far the header is folded (it follows the sheet, so header and sheet move as one).
  const [bidsCollapse, setBidsCollapse] = useState<{ interpolate: Animated.Value['interpolate'] } | null>(null);
  // The swap waits until the sheet has finished rising: re-drawing the whole app while its spring runs made it stutter.
  const bidsUpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onBidsHeaderVisible = useCallback((visible: boolean) => {
    if (bidsUpTimer.current) clearTimeout(bidsUpTimer.current);
    bidsUpTimer.current = setTimeout(() => setBidsUp(!visible), visible ? 0 : 320);
  }, []);
  useEffect(() => {
    if (activeTab !== 'bids') setBidsUp(false);
  }, [activeTab]);
  const openPost = (draft: JobDraft | null) => (standing.limited ? setPayFirst(true) : setPostJob({ draft }));
  const openBooking = (b: { garage: Garage; categoryId?: string; initial?: BookingInitial; offer?: AppliedOffer; back?: () => void }) => (standing.limited && standing.only !== b.garage.name ? setPayFirst(true) : setBooking(b));
  // A chat can send the owner to OnMart with a part searched (a part the garage asks for or the owner must buy).
  useEffect(() => {
    setMartOpener((part) => {
      setMartSegment('shops');
      setMartSeed('');
      setTimeout(() => setMartSeed(part), 0);
      setActiveTab('mart');
    });
    setSegmentOpener((segment) => {
      setMartSegment(segment);
      setActiveTab('mart');
    });
    setShopOpener((shopId, ask) => {
      setMartShopReq({ id: shopId, at: Date.now(), ask });
      setMartSegment('shops');
      setActiveTab('mart');
    });
    return () => {
      setMartOpener(null);
      setShopOpener(null);
      setSegmentOpener(null);
    };
  }, []);
  // A part bought in OnMart can start a "fit this part" job: the post-a-job form opens with the part filled in.
  useEffect(() => {
    setFittingOpener((fitting, origin) => {
      // The part's own vehicle (by plate), not whichever vehicle is active.
      const own = origin ? vehicleList.find((v) => v.plate === origin.plate) : undefined;
      openPost({ categoryId: '15', description: '', vehicleId: own?.id ?? selectedVehicle, fitting, fromOrder: origin ? { shopName: origin.shopName } : undefined } as JobDraft);
    });
    return () => setFittingOpener(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVehicle, vehicleList, standing.limited]);
  const [bidsTab, setBidsTab] = useState<BidsTab>('received');
  // Booking a garage directly (from Home, a service list, or "book again").
  // `back` brings the garage's profile back when the form is closed without booking (the profile was open when "book" was tapped).
  const [booking, setBooking] = useState<{ garage: Garage; categoryId?: string; initial?: BookingInitial; offer?: AppliedOffer; back?: () => void } | null>(null);
  const { notify } = useNotice();
  // The garage a booking request has just gone to: the "sent" message (BookedPrompt) shows while this is set.
  const [bookedGarage, setBookedGarage] = useState<string | null>(null);
  // A garage picked in Home's search: its profile opens over Home.
  const [searchGarage, setSearchGarage] = useState<Garage | null>(null);
  // Set before the tree draws, so every colour read below already sees this area's tone. A OnGarage flow opened from OnMart (fit a part: the job form, a booking, a garage's page)
  // is OnGarage's own, so it keeps the navy and yellow of OnGarage, not OnMart's green.
  setAppTone(activeTab === 'mart' && postJob === null && booking === null && searchGarage === null && selectedService === null ? MART_TONE : HOME_TONE);
  // A garage's chat (opened from its card) can start a direct booking of it, with what the owner already asked.
  useEffect(() => {
    setBookingOpener((garageId, categoryId, initial) => {
      const garage = MOCK_GARAGES.find((x) => x.id === garageId);
      if (garage) openBooking({ garage, categoryId, initial });
    });
    return () => setBookingOpener(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [standing.limited, standing.only]);

  // However the job ends, the owner lands on Home: a job that stepped aside to OnMart (and came back) must not leave them on the OnMart tab.
  const closeSOS = useCallback(() => {
    setSOSStage('closed');
    setSosHidden(false);
    setMartSeed('');
    setMartShopReq(null);
    setActiveTab('home');
  }, []);
  const setMartHeaderVisible = useCallback((visible: boolean) => {
    Animated.timing(martHeaderCollapse, { toValue: visible ? 0 : 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [martHeaderCollapse]);

  // The banners follow the owner's own scrolling (nothing snaps by itself): as the Home sheet is scrolled up the SOS and free-quotes banners fold into their
  // one row and stick in the top header, and they unfold the same way on the way back. They are pinned when the sheet reaches them, after `collapsePx` of scrolling, and `HomeScreen` holds its content back by the same distance so everything moves with the finger, one for one.
  const collapsePx = Math.max(1, CARD_H - COMPACT_H + Math.max(0, headerH - 56));
  const collapseRef = useRef(collapsePx);
  collapseRef.current = collapsePx;
  // Home: while the page scrolls, the floating chat button slides half off the right edge so it covers less of the page; it comes back when the scroll stops.
  // (JS driver: the same view carries chatHide and chatLift, which are set from JS.)
  const chatTuck = useRef(new Animated.Value(0)).current;
  const chatW = useRef(96);
  const chatTucked = useRef(false);
  const chatTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const tuckChat = useCallback((on: boolean) => {
    if (chatTucked.current === on) return;
    chatTucked.current = on;
    Animated.timing(chatTuck, { toValue: on ? 1 : 0, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [chatTuck]);
  const tuckWhileScrolling = useCallback(() => {
    tuckChat(true);
    clearTimeout(chatTimer.current);
    chatTimer.current = setTimeout(() => tuckChat(false), 500);
  }, [tuckChat]);
  const handleHomeScroll = useCallback((y: number) => {
    // Only a real movement tucks the button (the page also reports its position when it first lays out).
    if (Math.abs(y - scrollY.current) > 1) tuckWhileScrolling();
    scrollY.current = y;
    sheetScroll.setValue(Math.min(1, Math.max(0, y / collapseRef.current)));
    // The banners fold over the same distance as the sheet rises, so the sheet always meets the banners (a quicker fold leaves an empty gap between them).
    bannerFold.setValue(Math.min(1, Math.max(0, y / collapseRef.current)));
  }, [sheetScroll, bannerFold, tuckWhileScrolling]);
  // Leaving Home brings the button straight back.
  useEffect(() => {
    clearTimeout(chatTimer.current);
    tuckChat(false);
    return () => clearTimeout(chatTimer.current);
  }, [activeTab, tuckChat]);

  React.useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      // Each Sinhala weight is its own font file: stop the browser from smearing a second, synthetic bold over it.
      const el = document.createElement('style');
      el.textContent = 'html, body, #root { font-synthesis: none; -webkit-font-smoothing: antialiased; }';
      document.head.appendChild(el);
      return () => el.remove();
    }
  }, []);

  React.useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  React.useEffect(() => {
    if (activeTab === 'mart' || activeTab === 'activity' || activeTab === 'bids' || activeTab === 'profile') setMartHeaderVisible(true);
  }, [activeTab, setMartHeaderVisible]);

  // OnMart opens on its Shops the next time.
  React.useEffect(() => {
    if (activeTab !== 'mart') setMartSegment('shops');
  }, [activeTab]);

  // Home pins the compact SOS / job banners under the band (Activity and OnMart set their own, in their own screens).
  React.useEffect(() => {
    if (activeTab !== 'home') return;
    chatDockOffset.setValue(COMPACT_H + 32);
    return () => chatDockOffset.setValue(0);
  }, [activeTab]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <LocationProvider>
    <PlaceCommunityProvider>
    <EvBookingProvider>
    <TowRecordsProvider><TowProvider>
    <MartProvider>
    <WallProvider>
    <BidsProvider>
    <ChatProvider inboxReturn={activeTab === 'home'}>
    <SafeAreaProvider>
      <StatusBar style={isDark ? "light" : "dark"} />
      <SafeAreaView style={[styles.container, styles.containerFull, { paddingBottom: NAV_BAR_INSET }, (activeTab !== 'home') && { backgroundColor: pageHeaderBlue().from }]} edges={['top']}>
        {/* Every other tab starts with its title; it folds away with the page scroll like the old header did. */}
        {activeTab !== 'home' && activeTab !== 'activity' && activeTab !== 'bids' && activeTab !== 'mart' && !!TAB_TITLES[activeTab] && (
          <Animated.View style={{ height: martHeaderCollapse.interpolate({ inputRange: [0, 1], outputRange: [PAGE_TITLE_H, 0] }), overflow: 'hidden', backgroundColor: pageHeaderBlue().from, marginBottom: -2 }}>
            <Animated.View style={{ opacity: 1 }}>
            {(() => {
              // The icon of the tab that was chosen in the bottom bar, in its open colours; the page's own button (the calendar, or the On Feed record) before the ONCHAT pill.
              const TabIcon = USER_TABS.find((t) => t.id === activeTab)?.icon;
              return (
                <View style={{ flex: 1, paddingTop: 14 }}>
                <AppPageHeader
                  title={TAB_TITLES[activeTab]!}
                  hideChat
                  subtitle="කොටස් වෙළඳපොළ"
                  icon={TabIcon ? <TabIcon active size={26} /> : undefined}
                />
                </View>
              );
            })()}
            </Animated.View>
          </Animated.View>
        )}


        <Animated.View
          {...tabSwipe.panHandlers}
          style={[
            styles.sheet,
            
            // OnMart's Shops page carries its own header, as Home does.
            (activeTab === 'home' || (activeTab === 'mart' && (martSegment === 'shops' || martSegment === 'wall'))) && styles.sheetHome,
            // On Home the sheet's top corners straighten once the page has scrolled up to the top of the screen.
            
            { opacity: Animated.multiply(pageAnim.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] }), dimAnim), transform: [{ translateX: pageAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] },
          ]}
        >
          {activeTab === 'home' ? (
            <HomeScreen
              sosOpen={sosStage !== 'closed'}
              onSOSPress={() => (sosStage === 'flow' ? setSosHidden(false) : setSOSStage('map'))}
              sosJob={sosStage === 'flow' ? sosStatus : undefined}
              onPostJob={() => openPost(null)}
              onServicePress={(c, sub) => {
                setSelectedSubName(sub);
                setSelectedService(c);
              }}
              onBookGarage={(garage, back, offer) => openBooking({ garage, back, offer })}
              onScrollChange={handleHomeScroll}
              collapsePx={0}
              stickyFrom={homeCardY + 190}
              top={
                <HomeTop
                  notice={
                    <>
                      {towMinimised && towStatus.running ? (
                <Pressable style={styles.towReturnInline} onPress={() => setTowMinimised(false)} accessibilityLabel="Back to the towing job">
                  <Text style={styles.sosReturnText}>{`🛻 ${towStatus.label} ›`}</Text>
                </Pressable>
              ) : null}
                      <OrderStrip
                        onPress={() => {
                          focusActivity({ kind: 'mart' });
                          setActiveTab('activity');
                        }}
                      />
                      <PayStandingBanner
                        inline
                        onPress={() => {
                          focusActivity({ kind: 'done' });
                          setActiveTab('activity');
                        }}
                      />
                    </>
                  }
                  onCardY={setHomeCardY}
                  vehicleId={selectedVehicle}
                  onSelectVehicle={setSelectedVehicle}
                  onSOS={() => (sosStage === 'flow' ? setSosHidden(false) : setSOSStage('map'))}
                  sosJob={sosStage === 'flow' ? sosStatus : undefined}
                  onPost={() => openPost(null)}
                  search={
                    <HomeSearch
                      onService={(c, sub) => {
                        setSelectedSubName(sub);
                        setSelectedService(c);
                      }}
                      onGarage={setSearchGarage}
                      onPost={(categoryId, text) => openPost({ categoryId, description: text, vehicleId: selectedVehicle } as unknown as JobDraft)}
                    />
                  }
                />
              }
            />
          ) : activeTab === 'bids' ? (
            <BidsScreen
              tab={bidsTab}
              onTabChange={setBidsTab}
              onRepublish={(draft) => openPost(draft)}
              onNewBid={() => openPost(null)}
              onPayFirst={() => setPayFirst(true)}
              onPickTime={setBookingJobId}
              onViewActivity={() => {
                focusActivity({ kind: 'current', current: 'bids' });
                setActiveTab('activity');
              }}
              minimizeRef={bidsMinimize}
              mapRef={bidsOpenMap}
              closeMapRef={bidsCloseMap}
              onMapChange={setBidsMapOpen}
              onHeaderCollapse={setBidsCollapse}
              onHeaderVisibilityChange={onBidsHeaderVisible}
            />
          ) : activeTab === 'activity' ? (
            <ActivityScreen onPickTime={setBookingJobId} onHeaderProgress={(p) => martHeaderCollapse.setValue(p)} onOpenMart={() => setActiveTab('mart')} onOpenBids={() => setActiveTab('bids')} onOpenHome={() => setActiveTab('home')} onBookAgain={(b) => setSelectedService(categoryInfo(b.categoryId))} />
          ) : activeTab === 'mart' ? (
            <MartScreen
              activeVehicle={selectedVehicle}
              onVehicleChange={setSelectedVehicle}
              segment={martSegment}
              onSegmentChange={setMartSegment}
              searchSeed={martSeed}
              openShopRequest={martShopReq}
              onHeaderVisibilityChange={setMartHeaderVisible}
            />
          ) : (
            <ProfileScreen activeVehicle={selectedVehicle} onVehicleChange={setSelectedVehicle} onHeaderProgress={(p) => martHeaderCollapse.setValue(p)} onViewOwed={() => { focusActivity({ kind: 'done' }); setActiveTab('activity'); }} onViewBooking={() => { focusActivity({ kind: 'current', current: 'direct' }); setActiveTab('activity'); }} onBookFirst={() => setSelectedService(categoryInfo('14'))} />
          )}
        </Animated.View>

        <View style={styles.bottomNavContainer}>
          {/* OnGarage's own bar stays inside OnMart; OnMart's sections are at the top of its pages. */}
          <OwnerNav
            activeTab={activeTab}
            onTabChange={(next) => {
              // The OnMart tab, pressed inside OnMart, goes back to its Shops.
              if (next === 'mart' && activeTab === 'mart') {
                setMartSegment('shops');
                setMartHeaderVisible(true);
                return;
              }
              switchTab(next);
            }}
          />
        </View>
        <Toast />
        <FlyLayer inMart={activeTab === 'mart'} />
        {/* Something in OnMart for the owner while they are elsewhere shows on the OnMart tab; the page being open counts it as seen. */}
        <MartSeenTracker active={activeTab === 'mart'} segment={martSegment} />
        <ServiceReminders hold={activeTab === 'profile' || sosStage !== 'closed'} />
        <PaymentReminders hold={sosStage !== 'closed'} />
        {/* The chat icon floats at the bottom right, just above the tab bar, in the same place on every tab. */}
        {(
          <Animated.View
            style={[styles.floatChat, styles.floatChatHome, { marginBottom: NAV_BAR_INSET },{ opacity: chatHide.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateY: chatLift }, { translateY: chatHide.interpolate({ inputRange: [0, 1], outputRange: [0, -24] }) }, { translateX: chatTuck.interpolate({ inputRange: [0, 1], outputRange: [0, chatW.current / 2 + 14] }) }] }]}
            pointerEvents={chatBlocked ? 'none' : 'box-none'}
          >
            <View onLayout={(e) => (chatW.current = e.nativeEvent.layout.width)}>
              <ChatHeaderButton scrolled={activeTab === 'home' ? sheetScroll : martHeaderCollapse} />
            </View>
          </Animated.View>
        )}
      </SafeAreaView>

      <Modal visible={sosStage === 'map'} animationType="fade" statusBarTranslucent onRequestClose={closeSOS}>
        {sosStage === 'map' && (
          <SOSMapPickerScreen
            initialLocation={sosLocation}
            onConfirm={(loc) => {
              setSOSLocation(loc);
              setSOSStage('flow');
            }}
            onClose={closeSOS}
          />
        )}
        <Toast topOffset={84} />
      </Modal>

      {/* The running SOS job is a full-screen layer (not a modal) so it can step aside for OnMart without losing its place. */}
      {sosStage === 'flow' && sosLocation && (
        <View style={[StyleSheet.absoluteFill, styles.sosLayer, sosHidden && styles.sosLayerHidden]} pointerEvents={sosHidden ? 'none' : 'auto'}>
          <SOSFlowScreen
            location={sosLocation}
            vehicleId={selectedVehicle}
            onVehicleChange={setSelectedVehicle}
            onChangeLocation={() => setSOSStage('map')}
            onClose={closeSOS}
            onMinimize={() => setSosHidden(true)}
            onStatus={setSosStatus}
            onOpenTow={() => {
              closeSOS();
              setSelectedService(categoryInfo('12'));
            }}
            onOpenJob={(id) => {
              focusActivity({ kind: 'current', current: 'direct' });
              setActiveTab('activity');
              setSosJobId(id);
            }}
            onOpenShop={(shopId) => {
              setMartShopReq({ id: shopId, at: Date.now() });
              setMartSegment('shops');
              setSosHidden(true);
              setActiveTab('mart');
            }}
            onOpenMart={(part) => {
              setMartSeed(part);
              setMartSegment('shops');
              setSosHidden(true);
              setActiveTab('mart');
            }}
          />
          <Toast topOffset={84} />
        </View>
      )}
      {/* The garage job the SOS turned into, opened from the SOS's last screen. */}
      {!!sosJobId && <SosJobView id={sosJobId} onClose={() => setSosJobId(null)} />}
      {sosStage === 'flow' && sosHidden && activeTab !== 'home' && (
        <Pressable style={styles.sosReturn} onPress={() => setSosHidden(false)} accessibilityLabel="Back to the SOS job">
          <Text style={styles.sosReturnText}>{sosStatus.label ? `🚨 ${sosStatus.label} ›` : '🚨 SOS රැකියාවට ආපසු ›'}</Text>
        </Pressable>
      )}
      {towMinimised && towStatus.running && activeTab !== 'home' && (
        <Pressable style={styles.towReturn} onPress={() => setTowMinimised(false)} accessibilityLabel="Back to the towing job">
          <Text style={styles.sosReturnText}>{`🛻 ${towStatus.label} ›`}</Text>
        </Pressable>
      )}

      <Modal visible={postJob !== null} animationType="slide" statusBarTranslucent onRequestClose={() => setPostJob(null)}>
        {postJob && (
          <PostJobScreen
            draft={postJob.draft}
            defaultVehicleId={selectedVehicle}
            onClose={() => setPostJob(null)}
            onSubmitted={() => {
              setPostJob(null);
              setBidsTab('pending');
              setActiveTab('bids');
            }}
            onOpenSOS={() => {
              setPostJob(null);
              setSOSStage('map');
            }}
          />
        )}
        <Toast topOffset={84} />
      </Modal>

      <Modal visible={selectedService !== null} animationType="slide" statusBarTranslucent onRequestClose={() => setSelectedService(null)}>
      {/* The towing flow is not a Modal: a Modal unmounts its contents when hidden, which would lose a running tow. Minimising hides this layer and keeps the flow mounted. */}
      {selectedService?.id === '12' && (
        <View pointerEvents={towMinimised ? 'none' : 'auto'} style={[StyleSheet.absoluteFill, styles.towLayer, towMinimised && styles.towLayerHidden]}>
          <TowFlow onClose={closeTow} onMinimize={() => setTowMinimised(true)} onStatus={setTowStatus} active={!towMinimised} />
        </View>
      )}
        {selectedService && selectedService.id !== '12' && (
          <ServiceBrowseScreen service={selectedService} initialSub={selectedSubName} vehicleId={selectedVehicle} onPostJob={HOME_FLOW === 'search' ? (categoryId) => { setSelectedService(null); openPost({ categoryId, description: '', vehicleId: selectedVehicle } as unknown as JobDraft); } : undefined} onClose={() => setSelectedService(null)} onBook={(garage, back, offer) => openBooking({ garage, categoryId: selectedService.id, back, offer })} />
        )}
        <Toast topOffset={84} />
      </Modal>
      <BidBookingSheet
        jobId={bookingJobId}
        onClose={() => setBookingJobId(null)}
        onViewActivity={() => {
          setBookingJobId(null);
          focusActivity({ kind: 'current', current: 'bids' });
          setActiveTab('activity');
        }}
      />
      <PayFirstSheet visible={payFirst} onClose={() => setPayFirst(false)} onViewOwed={() => {
          focusActivity({ kind: 'done' });
          setActiveTab('activity');
        }} />
      <GarageReviewsSheet
        garage={searchGarage}
        onClose={() => setSearchGarage(null)}
        onReopen={setSearchGarage}
        onBook={searchGarage ? (offer) => { const g = searchGarage; setSearchGarage(null); openBooking({ garage: g, back: () => setSearchGarage(g), offer }); } : undefined}
      />
      <DirectBookingSheet
        garage={booking?.garage ?? null}
        categoryId={booking?.categoryId}
        initial={booking?.initial}
        offer={booking?.offer}
        defaultVehicleId={selectedVehicle}
        onClose={() => {
          // The form closes, booked or not, and the garage's profile it was opened from comes back: the owner stays where they were.
          const back = booking?.back;
          setBooking(null);
          back?.();
        }}
        // The form's last step says the request was sent and points to the Activity tab; closing it brings the garage's profile back.
        onViewActivity={() => {
          setBooking(null);
          setSelectedService(null);
          setSearchGarage(null);
          focusActivity({ kind: 'current', current: 'direct' });
          setActiveTab('activity');
        }}
      />
      <BookedPrompt
        garageName={bookedGarage}
        onClose={() => setBookedGarage(null)}
        onGo={() => {
          setBookedGarage(null);
          focusActivity({ kind: 'current', current: 'direct' });
          setActiveTab('activity');
        }}
      />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: fadeColor, opacity: fade }]} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.brandVeil, { opacity: veil, backgroundColor: HOME_TONE.header.bg }]}>
        <Animated.View style={{ alignItems: 'center', opacity: logoGrow.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }), transform: [{ scale: logoGrow.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }] }}>
          <OnGarageLogo width={190} height={62} optical />
          {/* The line under the logo stays on one line on every screen: its size follows the width (about 0.6 of its size per letter). */}
          <Text style={[styles.tagline, { fontSize: Math.min(20, Math.max(12, Math.floor((winW - 44) / (TAGLINE.length * 0.62)))) }]} numberOfLines={1}>{TAGLINE}</Text>
        </Animated.View>
      </Animated.View>
    </SafeAreaProvider>
    </ChatProvider>
    </BidsProvider>
    </WallProvider>
    </MartProvider>
    </TowProvider></TowRecordsProvider>
    </EvBookingProvider>
    </PlaceCommunityProvider>
    </LocationProvider>
  );
}

/** The folded map, drawn as the header's map icon. */
const MapIcon: React.FC = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round">
    <Path d="M9 4 3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4zM9 4v13.5M15 6.5V20" />
  </Svg>
);

const styles = themedStyles(() => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bgBody },
  // Account: no header band, the page fills the screen.
  containerFull: { backgroundColor: pageBg() },
  // Room on the right for the chat bubble that floats over the top right corner.
  flex1: { flex: 1 },
  bidsFree: { alignItems: 'flex-start' },
  bidsIcons: { flexDirection: 'row', alignItems: 'center' },
  // Just a plain line icon on a round tint, no words.
  calendarBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: '#eaf1fc' },
  pageTitleBar: { height: PAGE_TITLE_H, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 12, paddingRight: 90 },
  pageTitle: { flexShrink: 1, fontSize: 18, fontFamily: FONTS.titleBold, color: Colors.textMain },
  pageTitleAction: { paddingHorizontal: 12, height: 32, borderRadius: 16, justifyContent: 'center', backgroundColor: '#eaf1fc', borderWidth: 1, borderColor: '#bcd3f4' },
  pageTitleActionText: { fontSize: 12, fontFamily: FONTS.bodyBold, color: '#0e2a5c' },
  // The OnChat pill floats at the bottom right, just above the tab bar (72px high).
  floatChatHome: { top: 'auto', bottom: 84 },
  floatChat: { position: 'absolute', top: 10, right: 14, zIndex: 50, height: 44, backgroundColor: 'transparent' },
  // The tab's screen overlaps the header band with rounded top corners.
  sheet: { flex: 1, backgroundColor: pageBg() },
  // The line under the logo while tabs change.
  tagline: { marginTop: 14, letterSpacing: 0.6, color: '#fcd535', textAlign: 'center', fontFamily: FONTS.titleBold },
  taglineRule: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  taglineLine: { width: 34, height: 1.5, borderRadius: 1, backgroundColor: 'rgba(250, 204, 21, 0.6)' },
  taglineDiamond: { fontSize: 9, color: '#fcd535' },
  brandVeil: { zIndex: 400, elevation: 400, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0e2a5c' },
  sosLayer: { zIndex: 50, backgroundColor: Colors.bgBody },
  sosLayerHidden: { display: 'none' },
  sosReturn: { position: 'absolute', zIndex: 60, left: 16, right: 16, bottom: 96, alignItems: 'center', justifyContent: 'center', height: 46, borderRadius: 23, backgroundColor: '#dc2626', shadowColor: '#dc2626', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 10 },
  towLayer: { zIndex: 150, elevation: 150, backgroundColor: 'transparent' },
  towLayerHidden: { display: 'none' },
  sosReturnInline: { marginHorizontal: 16, marginTop: 4, marginBottom: 14, alignItems: 'center', justifyContent: 'center', height: 46, borderRadius: 23, backgroundColor: '#dc2626', shadowColor: '#dc2626', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 6 },
  towReturn: { position: 'absolute', zIndex: 60, left: 16, right: 16, bottom: 96, alignItems: 'center', justifyContent: 'center', height: 46, borderRadius: 23, backgroundColor: '#0e2a5c', shadowColor: '#0e2a5c', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 10 },
  towReturnInline: { marginHorizontal: 16, marginTop: 4, marginBottom: 14, alignItems: 'center', justifyContent: 'center', height: 46, borderRadius: 23, backgroundColor: '#0e2a5c', shadowColor: '#0e2a5c', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 6 },
  sosReturnText: { fontSize: 14, fontFamily: FONTS.titleBold, color: '#ffffff' },
  sheetOverlap: { marginTop: -18, borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden' },
  // Home: the list sits in its own rounded, shadowed sheet that slides up over the padding under the banners.
  // No border or shadow where the sheet meets the banners: the header's sky shades into the same page colour.
  // Solid: the page colour behind the lists.
  sheetHome: { marginTop: 0, zIndex: 2, backgroundColor: 'transparent' },
  bottomNavContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 20 },
  // Sticky banners on Home (outside the sheet so they don't move when sheet expands)
  // Starts 4px above the container (over only the last strip of the header, so the buildings stay visible) and runs down over the sheet's top; a plain rectangle, no corners.
    // The page colour behind the banners, from exactly where the header ends (the container itself overlaps the header by 18).
  cornerFill: { position: 'absolute', left: 0, right: 0, top: 0, height: 32, backgroundColor: getThemeMode() === 'dark' ? '#0e2a3f' : getAppTone().header?.bg ?? '#0e2a5c' },
  sheetBack: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: pageBg() },
  skyShade: { position: 'absolute', left: 0, right: 0, top: 16, height: 262, overflow: 'hidden' },
  stickyBannersContainer: { marginTop: -18, paddingHorizontal: 16, paddingTop: 0, paddingBottom: 12, zIndex: 1, backgroundColor: 'transparent' },
  pressed: { opacity: 0.9, transform: [{ scale: 0.99 }] },
  // Both cards share one look: a vivid diagonal wash, a glass badge, a white round button with a coloured symbol, the same corners and no shadow.
  // A plain light card: no strong blue or red, just soft tinted symbols on it.
  // The one card that holds the SOS row, the free-quotes row and the search bar.
  // No card round the three: the SOS row and the free-quotes row each have a border line of their own; the search bar sits under them.
  bannerCard: { position: 'absolute', top: 0, left: 0 },
  searchBox: { borderRadius: 26, shadowColor: '#0f172a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.11, shadowRadius: 14, elevation: 4 },
  rowContent: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18 },
  rowText: { flex: 1, gap: 4 },
  // Each row is a plain light card of its own.
  sosBanner: { backgroundColor: Colors.bgCard, borderRadius: 26, shadowColor: '#0f172a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.11, shadowRadius: 14, elevation: 4 },
  // A soft light disc in the corner: depth without clutter.
  sheen: { position: 'absolute', top: -50, right: -44, width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(255, 255, 255, 0.10)' },
  sosBannerContent: { paddingHorizontal: 14, paddingVertical: 12 },
  sosLeft: { flex: 1, justifyContent: 'space-between' },
  cardText: { gap: 2 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sosBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(229, 40, 60, 0.10)' },
  jobBadge: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(37, 99, 235, 0.08)', borderWidth: 1, borderColor: 'rgba(37, 99, 235, 0.5)' },
  pulseDot: { width: 6, height: 6, backgroundColor: '#e5283c', borderRadius: 3 },
  badgeText: { fontSize: 12.5, fontWeight: '800', letterSpacing: 0.4 },
  // Solid white badges carry their colour in the text, so the small label reads on the white.
  badgeTextSos: { color: '#e5283c' },
  badgeTextJob: { color: '#0e2a5c' },
  heroTitle: { fontSize: 17, fontFamily: FONTS.titleBold, color: Colors.textMain, letterSpacing: 0.2 },
  heroSub: { fontSize: 12.5, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
  sosButton: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(229, 40, 60, 0.12)', borderWidth: 2, borderColor: 'rgba(229, 40, 60, 0.55)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  sosButtonText: { fontSize: 11.5, fontWeight: '900', color: '#e5283c', letterSpacing: 1 },
  // No shadow keys at all (the app's PickMe shape adds a soft shadow to any style that has one): its shadow showed as a pale streak between this card and the search bar.
  jobBanner: { backgroundColor: Colors.bgCard, borderRadius: 26, shadowColor: '#0f172a', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.11, shadowRadius: 14, elevation: 4 },
  jobBannerContent: { paddingHorizontal: 14, paddingVertical: 12 },
  jobLeft: { flex: 1, justifyContent: 'space-between' },
  jobBannerTitle: { fontSize: 17, fontFamily: FONTS.titleBold, color: Colors.textMain, letterSpacing: 0.2 },
  jobBannerSub: { fontSize: 12.5, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
  jobCta: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(37, 99, 235, 0.10)', borderWidth: 1.5, borderColor: 'rgba(37, 99, 235, 0.45)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  bannerAbs: { position: 'absolute' },
  bannerFull: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  compactRow: { ...StyleSheet.absoluteFill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  compactSos: { fontSize: 17, fontWeight: '900', color: '#e5283c', letterSpacing: 1 },
  compactSmall: { fontSize: 11, fontWeight: '700', color: Colors.textMuted },
  compactPlus: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: '#0e2a5c', alignItems: 'center', justifyContent: 'center' },
  compactDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#e5283c' },
  // The plus is drawn (not a glyph) so its stroke weight matches the dot's.
  plusBarH: { position: 'absolute', width: 12, height: 2.5, borderRadius: 2, backgroundColor: '#0e2a5c' },
  plusBarV: { position: 'absolute', width: 2.5, height: 12, borderRadius: 2, backgroundColor: '#0e2a5c' },
  compactPlusText: { fontSize: 15, fontWeight: '700', color: '#fff', marginTop: -2 },
  compactJob: { fontSize: 14, fontFamily: FONTS.titleBold, color: Colors.textMain },
  jobCtaText: { fontSize: 24, fontWeight: '700', color: '#0e2a5c', marginTop: -2 },
}));
