import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NoticeToast, type Notice } from '@ongarage/shared';
import { useGarage } from '../context/GarageContext';
import { chatKey, useChat } from '../context/ChatContext';
import { chatTargetOf } from './ChatButton';

// The garage store's notices (new SOS request, customer replies, bid results…).
// By default the toast sits just under the status bar, the same on every screen; a sheet that already pads its own top passes topOffset.
// A notice with a target ('job:<booking id>' or 'chat:<chat id>') opens that job's chat when it is tapped.
// `below` moves it further down, clear of a page header that holds controls.
export const Toast: React.FC<{ topOffset?: number; below?: number }> = ({ topOffset, below = 0 }) => {
  const { notice, noticesWaiting, dismissNotice, bookings } = useGarage();
  const { open } = useChat();
  const insets = useSafeAreaInsets();
  const onOpen = (n: Notice) => {
    const [kind, id] = (n.target ?? '').split(':');
    const b = kind === 'job' ? bookings.find((x) => x.id === id) : kind === 'chat' ? bookings.find((x) => chatKey(x.id) === id) : undefined;
    if (b) open(chatTargetOf(b));
  };
  return <NoticeToast notice={notice} waiting={noticesWaiting} onDismiss={dismissNotice} onOpen={onOpen} topOffset={topOffset ?? insets.top + 8 + below} />;
};
