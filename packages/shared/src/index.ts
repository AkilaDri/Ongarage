// Code shared by the OnGarage apps: vehicle owner (apps/user), garage (apps/garage),
// parts shop (apps/parts) and technician (apps/tech).
// Keep app-specific screens, mock data and stores in the apps themselves.

export * from './types';

export * from './theme/colors';
export * from './theme/designScale';
export * from './theme/fonts';
export * from './theme/ThemeContext';

export * from './constants/categories';
export * from './constants/breakdowns';
export * from './constants/vehicles';
export * from './constants/martShops';
export * from './constants/martFitment';
export * from './constants/serviceKits';
export * from './constants/partsTaxonomy';
export * from './constants/partCategories';
export * from './constants/martPromos';

export * from './maps/googleMaps';
export * from './maps/GoogleMap';

export * from './utils/format';
export * from './utils/eased';
export * from './utils/photos';
export * from './utils/billShare';
export * from './ui/VoiceNoteField';
export * from './ui/PartTypeChip';
export * from './ui/BusinessTag';

// Business rules every app agrees on (trust, levels, fair share, guarantee, closing codes).
export * from './marketplace/trust';
export * from './marketplace/places';
export * from './marketplace/placeReports';
export * from './marketplace/evBooking';
export * from './marketplace/towing';
export * from './marketplace/relationship';
export * from './marketplace/levels';
export * from './marketplace/fairness';
export * from './marketplace/guarantee';
export * from './marketplace/closeCode';
export * from './marketplace/chat';
export * from './marketplace/workshop';
export * from './marketplace/billDocument';
export * from './marketplace/partPrices';
export * from './marketplace/partsMart';
export * from './marketplace/deals';
export * from './marketplace/referral';
export * from './marketplace/partsCatalogue';
export * from './marketplace/service';
export * from './marketplace/travel';
export * from './marketplace/cancel';
export * from './marketplace/fitting';
export * from './marketplace/payment';
export * from './marketplace/reliability';
export * from './marketplace/customerRating';
export * from './marketplace/inquiry';
export * from './marketplace/partsBatch';
export * from './marketplace/martAttention';
export * from './marketplace/popularity';
export * from './marketplace/businessKind';
export * from './marketplace/jobUpdates';

// AI decisions layer (rules today; Claude / Laya through the back end later).
export * from './ai';

export * from './ui/BottomNav';
export * from './ui/UrgentBar';
export * from './ui/PinnedEdge';
export * from './ui/TitleBand';
export * from './ui/CloseCode';
export * from './ui/PurchaseCode';
export * from './ui/ShopCard';
export * from './ui/MartBits';
export * from './ui/PartBriefForm';
export * from './ui/GarageCard';
export * from './ui/LevelBadge';
export * from './ui/Glass';
export * from './ui/GridRow';
export * from './ui/PageHeader';
export * from './ui/MoneyIcon';
export * from './ui/OnChatPill';
export * from './ui/CalendarGridIcon';
export * from './ui/SegmentTabs';
export * from './ui/FilterChips';
export * from './ui/Icons';
export * from './ui/OnMartIcon';
export * from './ui/NoticeToast';
export * from './ui/PhotoStrip';
export * from './ui/CountdownPill';
export * from './ui/TimeClock';
export * from './ui/Sheet';
export * from './ui/SwipeDown';
export * from './ui/Slider';
export * from './ui/StepProgress';
export * from './ui/SwipeCard';
export * from './ui/ThemeToggle';
export * from './ui/Visuals';
export * from './ui/VoiceNotePlayer';

// Workshop job forms the garage and technician apps share.
export * from './ui/workshop/CheckInSheet';
export * from './ui/workshop/ShopRecommender';
export * from './ui/workshop/DiagnosisSheet';
export * from './ui/workshop/HandoverSheet';
export * from './ui/workshop/CloseJobSheet';
export * from './ui/workshop/PaymentReceivedSheet';
export * from './ui/workshop/ExtraByPhoneSheet';
export * from './ui/LkPlate';
export * from './ui/VehicleIcon3D';
export * from './ui/chat/ChatSheet';
export * from './ui/chat/useChatStore';export * from './utils/initials';
export * from './ui/chat/ChatInboxSheet';
export * from './marketplace/jobRecord';
export * from './ui/chat/chatTerms';
export * from './ui/chat/CallPill';
export * from './ui/workshop/ServiceRecordFields';
export * from './ui/workshop/JobReportSheet';
export * from './ui/workshop/SosJob';
export * from './ui/emojiLine';
export * from './ui/OnChatIcon';
export * from './ui/TwinkleStar';
export * from './ui/RelationTag';
export * from './marketplace/callout';
export * from './marketplace/sosCancel';
export * from './marketplace/sosParts';
export * from './marketplace/sosSteps';
export * from './marketplace/sosMove';
export * from './marketplace/sosClaim';
export * from './marketplace/loyalty';
export * from './marketplace/towCancel';
export * from './marketplace/serviceSearch';
export * from './marketplace/searchLog';

export * from './ui/topBar';
export * from './ui/TopBandLayout';
export * from './marketplace/bookingSlots';
export * from './marketplace/martShared';
export * from './ui/OnChatLogo';
