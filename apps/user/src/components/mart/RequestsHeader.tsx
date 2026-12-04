import React from 'react';
import { Animated } from 'react-native';
import type { RequestTab } from '@ongarage/shared';
import { MartBandHeader } from './MartBandHeader';

// The Bids page's tab icons.
const TABS: { id: RequestTab; label: string; icon: 'inbox' | 'clock' | 'x' }[] = [
  { id: 'received', label: 'Received', icon: 'inbox' },
  { id: 'pending', label: 'Pending', icon: 'clock' },
  { id: 'expired', label: 'Expired', icon: 'x' },
];

/** The Requests header, as on Bids: Received / Pending / Expired with their counts, the rows and map icons, and the sort chips as children. */
export const RequestsHeader: React.FC<{
  sections: React.ReactNode;
  fold: Animated.Value;
  titleH: number;
  onTitleHeight: (h: number) => void;
  tab: RequestTab;
  counts: Record<RequestTab, number>;
  onTabChange: (tab: RequestTab) => void;
  icons?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ counts, ...rest }) => <MartBandHeader<RequestTab> {...rest} title="Your Requests" tabs={TABS.map((t) => ({ ...t, count: counts[t.id] }))} />;
