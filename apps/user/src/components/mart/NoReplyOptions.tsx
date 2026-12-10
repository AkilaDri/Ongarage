import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FONTS, themedStyles } from '@ongarage/shared';
import { useMart } from '../../context/MartContext';
import { FlowButton } from '../FlowButton';
import { FeedPostSheet } from './FeedPostSheet';

/** How long with no part found before looking further is offered. Demo time: a real app would wait 20 to 30 minutes. */
const QUIET_MS = 60_000;

/** A job part's first request found nothing: search further, and once the whole island has nothing, post it on On Feed. Offered while the request is still open, not after it ends. */
export const NoReplyOptions: React.FC<{ enquiryId: string }> = ({ enquiryId }) => {
  const { enquiries, offersFor, searchWithin } = useMart();
  const [posting, setPosting] = useState(false);
  const [now, setNow] = useState(Date.now());
  // Looking further gives the new shops their own time before the next offer.
  const [widenedAt, setWidenedAt] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(t);
  }, []);

  const m = enquiries.find((x) => x.enquiry.id === enquiryId);
  if (!m || m.enquiry.status !== 'open') return null;
  const answers = offersFor(enquiryId);
  if (answers.some((o) => o.available)) return null;
  // Every shop asked has said no: nothing is left to wait for.
  const allNo = m.askedShopIds.length > 0 && answers.length >= m.askedShopIds.length;
  if (!allNo && now - Math.max(m.enquiry.createdAt, widenedAt) < QUIET_MS) return null;
  const ring = m.enquiry.ring;
  const posted = m.enquiry.audience !== 'shops';
  if (ring === 'nationwide' && posted) return null;

  return (
    <View style={styles.box} accessibilityLabel="No shop has it yet">
      <Text style={styles.head}>{allNo ? 'ඇසූ වෙළඳසැල් ළඟ මේ කොටස නැත' : 'තවම කිසිවෙකු ළඟ නැත'}</Text>
      {ring !== 'nationwide' && <FlowButton label={ring === 'nearby' ? '50 km දක්වා සොයන්න' : 'මුළු ලංකාවේම සොයන්න'} icon="🔎" onPress={() => {
        setWidenedAt(Date.now());
        setNow(Date.now());
        searchWithin([enquiryId], ring === 'nearby' ? 50 : 'all');
      }} a11y="Search further" />}
      {!posted && ring === 'nationwide' && <FlowButton label="On Feed එකට දමන්න" icon="📣" variant="ghost" onPress={() => setPosting(true)} a11y="Post on On Feed" />}
      <FeedPostSheet visible={posting} request={posting ? m : null} onClose={() => setPosting(false)} />
    </View>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    box: { gap: 8 },
    head: { fontSize: 13.5, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
  })
);
