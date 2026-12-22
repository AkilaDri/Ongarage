import React from 'react';
import { ChatInboxSheet as BaseInbox, Icon, JobsLineIcon, OnMartIcon, SosLineIcon, type InboxFilter, type InboxSection } from '@ongarage/shared';
import { Toast } from './Toast';
import type { ChatThreadInfo } from '../context/ChatContext';

/** As on the owner app's inbox: white icons on the header blue, amber on the chosen chip. */
const tint = (on: boolean) => (on ? '#fcd535' : '#ffffff');

/** The garage's chips: bookings, bids, inquiries and customer chats are all "customers"; parts shops are "shops". */
const GARAGE_INBOX_FILTERS: InboxFilter[] = [
  { id: 'all', label: 'සියල්ල', icon: (on, color) => <Icon name="message-circle" size={16} color={color ?? tint(on)} /> },
  { id: 'customers', label: 'පාරිභෝගික', icon: (on, color) => <JobsLineIcon active size={16} color={color ?? tint(on)} />, match: (t) => t.kind === 'direct' || t.kind === 'job' || t.kind === 'inquiry' || t.kind === 'customer', empty: { icon: '🔧', title: 'පාරිභෝගික කතාබහ නැත', text: 'ඍජු ඉල්ලීමක් හෝ දිනූ ලංසුවක් ඇති විට පාරිභෝගිකයා සමඟ මෙහි කතා කළ හැක.' } },
  { id: 'shops', label: 'වෙළඳසැල්', icon: (on, color) => <OnMartIcon size={16} color={color ?? tint(on)} />, match: (t) => t.kind === 'mart' || t.kind === 'order', empty: { icon: '🏪', title: 'වෙළඳසැල් කතාබහ නැත', text: 'OnMart හි කොටසක් ඉල්ලූ විට පිළිතුරු දුන් වෙළඳසැල් මෙහි පෙනේ.' } },
  { id: 'sos', label: 'SOS', icon: (on, color) => <SosLineIcon active size={16} color={color ?? tint(on)} />, empty: { icon: '🚨', title: 'SOS කතාබහ නැත', text: 'SOS ඉල්ලීමක් පිළිගත් විට පාරිභෝගිකයා සමඟ මෙහි කතා කළ හැක.' } },
];
/** Unread chats first (they wait for the garage's answer), then the active ones, then the parts shops. */
const GARAGE_INBOX_SECTIONS: InboxSection[] = [
  { title: 'ඔබේ පිළිතුර අවශ්‍යයි', match: (t) => t.unread > 0 },
  { title: 'සක්‍රිය කතාබහ', match: (t) => t.kind !== 'mart' && t.kind !== 'order' },
  { title: 'වෙළඳසැල්', match: () => true },
];

/** The garage's chat inbox: the same page as the owner app's OnChat (header band, current / ended tabs, icon chips, sections), with the garage's toasts above it. */
export const ChatInboxSheet: React.FC<{ visible: boolean; onClose: () => void; threads: ChatThreadInfo[]; onOpen: (thread: ChatThreadInfo) => void }> = (props) => (
  <BaseInbox
    {...props}
    me="garage"
    overlay={<Toast topOffset={226} />}
    readable
    band
    filters={GARAGE_INBOX_FILTERS}
    sections={GARAGE_INBOX_SECTIONS}
    kindLabels={{ direct: 'පාරිභෝගික', job: 'පාරිභෝගික', inquiry: 'පාරිභෝගික', customer: 'පාරිභෝගික', mart: 'වෙළඳසැල', order: 'වෙළඳසැල' }}
    kindAs={{ direct: 'inquiry', job: 'inquiry', customer: 'inquiry', order: 'mart' }}
  />
);
