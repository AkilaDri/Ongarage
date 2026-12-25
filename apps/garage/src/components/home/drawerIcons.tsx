import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { EarningsLineIcon, GarageLineIcon, ScheduleLineIcon, ShopLineIcon, SosLineIcon, JobsLineIcon, StockLineIcon } from '@ongarage/shared';

export type DrawerIconName = 'sos' | 'jobs' | 'schedule' | 'chat' | 'money' | 'gift' | 'mart' | 'shop' | 'garage' | 'team' | 'car' | 'help' | 'settings';

const SHARED = { sos: SosLineIcon, jobs: JobsLineIcon, schedule: ScheduleLineIcon, money: EarningsLineIcon, mart: StockLineIcon, shop: ShopLineIcon, garage: GarageLineIcon };

/** The menu places the shared line icons do not cover, drawn in the same style (24 box, 1.8 stroke). */
const OWN: Record<Exclude<DrawerIconName, keyof typeof SHARED>, React.ReactNode> = {
  chat: <Path d="M4 5h16v11H9l-5 4z" />,
  gift: <Path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C8 7 7 3 9.5 3S12 7 12 7s0-4 2.5-4S16 7 12 7" />,
  team: (
    <>
      <Circle cx={9} cy={8} r={3.5} />
      <Path d="M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 5a3.5 3.5 0 010 7M18 15c2.5 1 3.5 2.5 3.5 5" />
    </>
  ),
  car: <Path d="M4 17v-5l2-6h12l2 6v5zM4 12h16M7 17v2M17 17v2" />,
  help: (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M9.5 9.5a2.5 2.5 0 113.5 2.3c-.7.3-1 .9-1 1.7M12 17v.1" />
    </>
  ),
  settings: (
    <>
      <Circle cx={12} cy={12} r={3.2} />
      <Path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
    </>
  ),
};

export const DrawerIcon: React.FC<{ name: DrawerIconName; color: string; size?: number }> = ({ name, color, size = 22 }) => {
  if (name in SHARED) {
    const Shared = SHARED[name as keyof typeof SHARED];
    return <Shared active={false} size={size} color={color} />;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {OWN[name as keyof typeof OWN]}
    </Svg>
  );
};
