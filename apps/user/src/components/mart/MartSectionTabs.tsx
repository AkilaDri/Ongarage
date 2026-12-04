import React from 'react';
import { SegmentTabs } from '@ongarage/shared';
import { MART_TABS } from '../../constants/tabs';
import type { MartSegment } from '../../screens/MartScreen';
import { useOwnerCounts } from '../OwnerNav';

/** OnMart's sections, at the top of each of its pages (the bottom bar stays OnGarage's): the same tabs as Activity's, with what is new on each. */
export const MartSectionTabs: React.FC<{ section: MartSegment; onSection: (next: MartSegment) => void }> = ({ section, onSection }) => {
  const counts = useOwnerCounts();
  const news: Partial<Record<MartSegment, number>> = { mine: counts.mart.requests, wall: counts.mart.wall, orders: counts.mart.orders };
  const items = MART_TABS.filter((t) => t.id !== 'ongarage').map((t) => ({ id: t.id as MartSegment, label: t.label, a11y: t.accessibilityLabel, count: news[t.id as MartSegment] }));
  return <SegmentTabs pills fit radius={12} items={items} value={section} onChange={onSection} />;
};
