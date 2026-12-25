import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NoticeToast } from '@ongarage/shared';
import { useGarage } from '../context/GarageContext';

// The garage store's notices (new SOS request, customer replies, bid results…).
// By default the toast sits just under the status bar, the same on every screen; a sheet that already pads its own top passes topOffset.
export const Toast: React.FC<{ topOffset?: number }> = ({ topOffset }) => {
  const { notice, dismissNotice } = useGarage();
  const insets = useSafeAreaInsets();
  return <NoticeToast notice={notice} onDismiss={dismissNotice} topOffset={topOffset ?? insets.top + 8} />;
};
