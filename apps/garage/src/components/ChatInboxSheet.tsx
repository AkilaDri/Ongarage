import React from 'react';
import { GarageInbox } from './GarageInbox';
import { Toast } from './Toast';
import type { ChatThreadInfo } from '../context/ChatContext';

/** The garage's chat inbox (see GarageInbox), with the garage's toasts above it. */
export const ChatInboxSheet: React.FC<{ visible: boolean; onClose: () => void; threads: ChatThreadInfo[]; onOpen: (thread: ChatThreadInfo) => void }> = (props) => (
  <GarageInbox {...props} overlay={<Toast topOffset={40} />} />
);
