import React from 'react';
import { Animated } from 'react-native';
import type { RequestTab } from '@ongarage/shared';
import { MartBandHeader } from './MartBandHeader';

const TABS: { id: RequestTab; label: string }[] = [
  { id: 'received', label: 'Received' },
  { id: 'pending', label: 'Pending' },
  { id: 'expired', label: 'Expired' },
];

/** The Requests header: Received / Pending / Expired with their counts, and the sort chips as children. The rows and map icons are on each request's card. */
export const RequestsHeader: React.FC<{
  sections: React.ReactNode;
  fold: Animated.Value;
  tab: RequestTab;
  counts: Record<RequestTab, number>;
  onTabChange: (tab: RequestTab) => void;
  children?: React.ReactNode;
  onChipsHeight?: (h: number) => void;
}> = ({ counts, ...rest }) => <MartBandHeader<RequestTab> {...rest} noVehicle titleH={0} onTitleHeight={() => {}} tabs={TABS.map((t) => ({ ...t, count: counts[t.id] }))} />;
