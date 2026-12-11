import { MOCK_GARAGES } from '../../constants/mockData';
import { Icon } from '@ongarage/shared';
import { MoneyText } from '@ongarage/shared';
import { pickPhotos } from '@ongarage/shared';
import { getAi, SUGGEST_MIN_CONFIDENCE } from '@ongarage/shared';
import { FeedRulesChip, useFeedRulesGate } from './FeedRules';
import { ConfirmSheet } from '../ConfirmSheet';
import { distanceKm, navy, OnChatIcon, VoiceNotePlayer, type VoiceNote } from '@ongarage/shared';
import { elevation1, outline } from '../../utils/material';
import { EmptyPage } from '../EmptyPage';
import React, { useEffect, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Platform, Share } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ago, Colors, FONTS, getThemeMode, money, SERVICE_CATEGORIES, softEdge, softFill, softShadow, themedStyles } from '@ongarage/shared';
import { useWall, type WallPost } from '../../context/WallContext';
import { PhotoViewer } from './PhotoViewer';
import { feedMatches } from '../../utils/feedSearch';
import { useUserLocation } from '../../context/LocationContext';
import { useVehicles } from '../../context/VehiclesContext';
import { Sheet } from '../Sheet';
import { VehiclePicker } from '../Header';
import { useNotice } from '../../context/NoticeContext';
import { useChat } from '../../context/chatApi';
import { martInk, martSwap, MART_GREEN } from '../../utils/martInk';

/** A post on the wall, whether another owner's or the signed-in owner's own request. */
/** A shop's priced answer to the owner's own request: a real offer, put in the cart the same way as on the Requests tab. */
export type FeedOffer = { /** Shown when the row is opened: brand, warranty, delivery, fitment. */ facts: string[]; directions: string; id: string; shopId: string; shopName: string; detail: string; price: string; /** Why it leads the list: cheapest, nearest. */ tags?: string[]; /** Absent once the post is closed. `press` adds it to the cart, or opens the cart when it is already there. */ cart?: { added: boolean; press: () => void } };

export type FeedPost = WallPost & {
  /** When the owner's own open post runs out. */
  endsAt?: number;
  /** The shop holding (or having sold) the part, and the way to the order. */
  held?: { shopName: string; bought: boolean; open: () => void };
  offers?: FeedOffer[];
  /** The part was reserved or bought, so the post is found without the owner saying so. */
  bought?: boolean;
  /** The owner's own post: closed as found, or out of time (hidden from everyone else). */
  closedFound?: boolean;
  ended?: boolean;
  onFound?: () => void;
  onLookAgain?: () => void;
  mine?: boolean;
  /** Voice notes recorded with the request (a part is often easier to describe than to name). */
  voiceNotes?: VoiceNote[];
  /** For the owner's own request: the shops' answers (the existing enquiry card), shown on demand. */
  details?: React.ReactNode;
  /** Removes the owner's own post (absent once a part is reserved or bought). */
  onDelete?: () => void;
  /** Opens the form to add to the description or photos of the owner's own post. */
  onEdit?: () => void;
};

/** The post action icons: the same outlined thumbs-up and speech bubble a social feed uses (filled when switched on). */
const ICON_PATHS = {
  like: 'M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3',
  comment: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z',
  bookmark: 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z',
  share: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98',
  metoo: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 8v8M8 12h8',
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z',
};
const ActionIcon: React.FC<{ name: keyof typeof ICON_PATHS; color: string; filled?: boolean }> = ({ name, color, filled }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24">
    <Path d={ICON_PATHS[name]} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill={filled ? color : 'none'} />
  </Svg>
);

const Avatar: React.FC<{ name: string; mine?: boolean; big?: boolean }> = ({ name, mine, big }) => (
  <View style={[styles.avatar, big && styles.avatarBig, mine && styles.avatarMine]}>
    <Text style={styles.avatarText}>{mine ? '👤' : name.trim().charAt(0)}</Text>
  </View>
);

const PostCard: React.FC<{ post: FeedPost; now: number; forMyVehicle?: boolean; onOpenShop: (shopId: string) => void; shopOpen: boolean }> = ({ post, now, forMyVehicle, onOpenShop, shopOpen }) => {
  // The offer row opened to its details, one at a time.
  const [openOffer, setOpenOffer] = useState<string | null>(null);
  // A shop opened from the list closes back to the list, at the offer that was open.
  const rowY = React.useRef<Record<string, number>>({});
  const [scrollTo, setScrollTo] = useState<{ y: number; key: number } | undefined>(undefined);
  const backToList = React.useRef(false);
  const visit = (shopId: string) => {
    backToList.current = allOffers;
    setAllOffers(false);
    onOpenShop(shopId);
  };
  useEffect(() => {
    if (shopOpen || !backToList.current) return;
    backToList.current = false;
    setAllOffers(true);
    // The list has to be on screen before it can scroll.
    const t = setTimeout(() => setScrollTo({ y: openOffer ? rowY.current[openOffer] ?? 0 : 0, key: Date.now() }), 350);
    return () => clearTimeout(t);
  }, [shopOpen]);
  const wall = useWall();
  const [allOffers, setAllOffers] = useState(false);
  const { coords } = useUserLocation();
  const km = !post.mine && post.coords ? distanceKm(coords, post.coords) : undefined;
  const [menu, setMenu] = useState(false);
  const marked = wall.statusFor(post.id);
  const status = { ...marked, found: post.mine ? !!post.bought || !!post.closedFound : marked.found };
  const markFound = (bestId?: string) => {
    wall.markFound(post.id, bestId);
    post.onFound?.();
  };
  const lookAgain = () => {
    wall.reopen(post.id);
    post.onLookAgain?.();
  };
  const askRules = useFeedRulesGate();
  const askStill = !!post.mine && !!post.ended && !status.found;
  const { notify } = useNotice();
  const chat = useChat();
  const { count, liked } = wall.likes(post.id, post.baseLikes);
  const allComments = wall.commentsFor(post.id);
  // The answer the poster marked as the one that helped leads the replies.
  const comments = [...allComments].sort((a, b) => Number(b.id === status.bestId) - Number(a.id === status.bestId));
  const sent = wall.replyFor(post.id);
  const [showComments, setShowComments] = useState(false);
  // Demo, until the backend: another owner comments on the owner's own open post, so messaging them privately can be tried.
  const awaitsDemo = __DEV__ && !!post.mine && !!post.endsAt && allComments.length === 0;
  useEffect(() => {
    if (!awaitsDemo) return;
    const t = setTimeout(() => wall.addComment(post.id, 'මගේ ළඟ පරණ එකක් තියෙනවා. ඕනේ නම් කියන්න.', { author: 'නුවන් පෙරේරා' }), 5000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [awaitsDemo]);
  const [comment, setComment] = useState('');
  const commentBox = React.useRef<TextInput>(null);
  const [replying, setReplying] = useState(false);
  // Why a comment or reply was refused; it stays by the box until the text changes.
  const [blocked, setBlocked] = useState<{ box: 'comment' | 'reply'; why: string } | null>(null);
  const [price, setPrice] = useState('');
  const [message, setMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  // A photo that cannot load (offline) is dropped rather than left as an empty grey box.
  const [failed, setFailed] = useState<string[]>([]);
  const photos = post.photos.filter((p) => !failed.includes(p));
  const [viewing, setViewing] = useState(false);
  const [more, setMore] = useState(false);

  // Share: the phone's own share sheet (or the browser's); where there is none the post is copied, so it can be pasted into a message.
  const sharePost = async () => {
    wall.markShared(post.id);
    const text = `${post.part} — ${post.vehicle ? post.vehicle + ' · ' : ''}${post.place} (OnMart On Feed · ${post.author})\n${post.description}`.trim();
    try {
      const nav = (globalThis as { navigator?: { share?: (d: { title: string; text: string }) => Promise<void>; clipboard?: { writeText: (t: string) => Promise<void> } } }).navigator;
      if (nav?.share) await nav.share({ title: post.part, text });
      else if (Platform.OS !== 'web') await Share.share({ message: text });
      else if (nav?.clipboard) {
        await nav.clipboard.writeText(text);
        notify({ icon: '📋', title: 'පෝස්ට් එක පිටපත් කළා', body: 'වෙනත් තැනක අලවා බෙදාගන්න.', tone: 'primary' });
      }
    } catch {
      // the share sheet was closed: nothing to do
    }
  };

  // Each kind of commenter has its own chat: a garage's (with booking), a shop's, or the private one between two owners. Businesses reached from here are screened.
  const messageThem = (c: { author: string; role?: 'shop' | 'garage'; shopId?: string }) => {
    const garage = c.role === 'garage' ? MOCK_GARAGES.find((g) => g.name === c.author) : undefined;
    if (garage) chat.open({ id: `garage:${garage.id}`, title: garage.name, subtitle: 'On Feed', phone: garage.phone, profile: 'garage', screened: true });
    else if (c.role) chat.open({ id: c.shopId ? `shop:${c.shopId}` : `biz:${c.author}`, title: c.author, subtitle: 'On Feed', profile: 'shop', screened: true });
    else chat.open({ id: `feed:${post.id}:${c.author}`, title: c.author, subtitle: 'On Feed', profile: 'shop' });
  };

  // One reply: the answer that helped is marked; the poster can mark a reply from someone else as the one that helped.
  const bubbleFor = (c: { id: string; at: number; author: string; text: string; role?: 'shop' | 'garage'; kind?: 'have'; shopId?: string }, lines?: number) => {
    const best = status.found && c.id === status.bestId;
    const mine = c.author === 'ඔබ';
    // The message is in the bubble; what can be done with it sits in a quiet row under it. The two-line preview on the post has no row (a tap there opens the replies).
    return (
      <View style={styles.flex1}>
      <View style={[styles.bubble, best && styles.bubbleBest]}>
        {/* Who and when, then what marks the reply out, then the message, each with its own space. */}
        <View style={styles.authorRow}>
          <Text style={styles.commentAuthor}>{c.author}</Text>
          <Text style={styles.commentTime}>· {ago(now - c.at)}</Text>
        </View>
        {(best || !!c.role || c.kind === 'have') && (
          <View style={styles.tagRow}>
            {best && (
              <View style={styles.bestTag}>
                <Text style={styles.bestTagText}>✓ උදව් වූ පිළිතුර</Text>
              </View>
            )}
            {!!c.role && (
              <Pressable style={styles.roleBadge} onPress={c.shopId ? () => visit(c.shopId!) : undefined} disabled={!c.shopId} hitSlop={10} accessibilityLabel={c.shopId ? `Open ${c.author}` : c.role === 'shop' ? 'Shop' : 'Garage'}>
                <Text style={styles.roleBadgeText}>{c.role === 'shop' ? '🏪 වෙළඳසැල' : '🔧 ගරාජය'}{c.shopId ? ' ›' : ''}</Text>
              </Pressable>
            )}
            {c.kind === 'have' && (
              <View style={styles.haveTag} accessibilityLabel="Has this part">
                <Text style={styles.haveTagText}>🙋 මා ළඟ තියෙනවා</Text>
              </View>
            )}
          </View>
        )}
        <Text style={styles.commentText} numberOfLines={lines}>{c.text}</Text>
      </View>
        {!lines && !mine && (
          <View style={styles.commentActions}>
            <Pressable
              style={styles.commentAction}
              onPress={() => {
                setComment(`@${c.role ? c.author : c.author.split(' ')[0]} `);
                commentBox.current?.focus();
              }}
              accessibilityRole="button"
              accessibilityLabel={`Reply to ${c.author}`}
            >
              <Svg width={16} height={16} viewBox="0 0 24 24">
                <Path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 6 6v4" stroke={Colors.textMuted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </Svg>
              <Text style={styles.commentActionText}>Reply</Text>
            </Pressable>
            <Pressable style={styles.commentAction} onPress={() => messageThem(c)} accessibilityRole="button" accessibilityLabel={`Message ${c.author} privately`}>
              <Icon name="send" size={16} color={Colors.textMuted} />
              <Text style={styles.commentActionText}>Message</Text>
            </Pressable>
            {post.mine && !best && (
              <Pressable style={[styles.commentAction, styles.commentHelped]} onPress={() => markFound(c.id)} accessibilityRole="button" accessibilityLabel="Mark as the answer that helped">
                <Icon name="check-circle" size={16} color={Colors.textMuted} />
                <Text style={styles.commentActionText}>උදව් වුණා</Text>
              </Pressable>
            )}
            {post.mine && best && (
              <Pressable style={[styles.commentAction, styles.commentHelped]} onPress={lookAgain} accessibilityRole="button" accessibilityLabel="Undo found">
                <Svg width={16} height={16} viewBox="0 0 24 24">
                  <Path d="M3 12a9 9 0 1 0 2.6-6.4L3 8M3 3v5h5" stroke={MART_GREEN} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </Svg>
                <Text style={[styles.commentActionText, { color: MART_GREEN }]}>Undo</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    );
  };

  const allowed = async (text: string, box: 'comment' | 'reply') => {
    if (!text.trim()) return true;
    const [off, mod] = await Promise.all([getAi().checkOffPlatform(text), getAi().moderate(text)]);
    // A public comment may carry no way off the app. The private reply may carry a number, between the two of them; asking to be paid elsewhere is refused in both.
    const away = off.confidence >= SUGGEST_MIN_CONFIDENCE && (box === 'reply' ? off.value.signals.includes('payment') : off.value.flagged);
    const rude = mod.confidence >= SUGGEST_MIN_CONFIDENCE && !mod.value.ok;
    const why = away
      ? box === 'reply'
        ? 'ගිණුමකට හෝ app එකෙන් පිටත ගෙවන්න ඉල්ලන්න එපා.'
        : `මෙහි දුරකථන අංක හෝ ගෙවීම් එපා — හැමෝටම පෙනේ. අංකය පෞද්ගලිකව යවන්න: ${post.mine ? 'ඔවුන්ගේ comment එක යට “Message”' : '“මා ළඟ තියෙනවා” හෝ comment එක යට “Message”'}.`
      : rude ? 'වචන අනුමත නොවේ — ආචාරශීලීව ලියන්න.' : '';
    setBlocked(why ? { box, why } : null);
    if (why) notify({ icon: '⚠️', title: 'යැවිය නොහැක', body: why, tone: 'primary' });
    return !away && !rude;
  };
  // One offer, compact; a tap on the row opens its details in place.
  const offerRow = (o: FeedOffer) => {
    const open = openOffer === o.id;
    return (
      <Pressable key={o.id} style={styles.offer} onPress={() => setOpenOffer(open ? null : o.id)} accessibilityLabel={`Offer from ${o.shopName}`} accessibilityState={{ expanded: open }}>
        <View>
          <Text style={styles.offerShop} numberOfLines={1}>{o.shopName} {open ? '▴' : '▾'}</Text>
          <View style={styles.offerPriceRow}>
            <MoneyText icon={o.price.startsWith('LKR')} iconSize={16} style={styles.offerPrice}>{o.price}</MoneyText>
          </View>
          {!!o.tags?.length && (
            <View style={styles.tagRow}>
              {o.tags.map((t) => (
                <View key={t} style={styles.roleBadge}>
                  <Text style={styles.roleBadgeText}>{t}</Text>
                </View>
              ))}
            </View>
          )}
          <Text style={styles.offerDetail}>{o.detail}</Text>
          {o.cart?.added && <Text style={styles.offerDetail}>✓ Cart එකේ · තවම වෙන් කර නැත</Text>}
          {o.cart && !status.found && (
            <Pressable
              style={[styles.haveBtn, styles.offerCart]}
              onPress={() => {
                if (o.cart?.added) setAllOffers(false);
                o.cart?.press();
              }}
              accessibilityRole="button"
              accessibilityLabel={o.cart.added ? `Confirm ${o.shopName} in cart` : `Add ${o.shopName} to cart`}
            >
              <Text style={styles.haveText}>{o.cart.added ? 'තහවුරු කරන්න ›' : 'Cart එකට දමන්න'}</Text>
            </Pressable>
          )}
        </View>
        {open && (
          <View style={styles.offerFacts}>
            {o.facts.map((f) => (
              <Text key={f} style={styles.offerDetail}>{f}</Text>
            ))}
            <View style={styles.offerLinks}>
              {!!o.directions && (
                <Pressable style={styles.offerLink} onPress={() => Linking.openURL(o.directions)} accessibilityRole="button" accessibilityLabel={`Directions to ${o.shopName}`}>
                  <Text style={styles.offersMoreText}>🗺️ දිශාවන්</Text>
                </Pressable>
              )}
              <Pressable style={styles.offerLink} onPress={() => visit(o.shopId)} accessibilityRole="button" accessibilityLabel={`Open ${o.shopName}`}>
                <Text style={styles.offersMoreText}>වෙළඳසැල බලන්න ›</Text>
              </Pressable>
            </View>
          </View>
        )}
      </Pressable>
    );
  };
  const submitComment = () => {
    const text = comment.trim();
    if (!text) return;
    askRules.run(async () => {
      if (!(await allowed(text, 'comment'))) return;
      wall.addComment(post.id, text);
      setComment('');
    });
  };
  const submitReply = () => {
    askRules.run(async () => {
      if (await allowed(message, 'reply')) deliverReply();
    });
  };
  const deliverReply = () => {
    const amount = Number(price.replace(/[^\d]/g, ''));
    wall.sendReply(post.id, { price: amount > 0 ? amount : undefined, message: message.trim() });
    // The post only shows that someone has it, so it is seen as being answered; what was written and the price stay between the two in OnChat.
    wall.addComment(post.id, 'මා ළඟ මෙම කොටස තිබේ.', { author: 'ඔබ', kind: 'have' });
    setReplying(false);
    // A direct message to the poster is a conversation: it opens in OnChat, with what was written as its first message.
    const text = ['🙋 මෙම කොටස මා ළඟ තිබේ.', amount > 0 ? `මිල LKR ${amount.toLocaleString('en-US')}` : '', message.trim()].filter(Boolean).join(' · ');
    chat.openWith({ id: `feed:${post.id}`, title: post.author, subtitle: 'On Feed', profile: 'shop' }, text);
  };

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Avatar name={post.author} mine={post.mine} big />
        <View style={styles.flex1}>
          <Text style={styles.author} numberOfLines={1}>
            {post.mine ? 'ඔබ' : post.author}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {post.place ? `${post.place} · ` : ''}{km !== undefined ? `${km < 10 ? km.toFixed(1) : Math.round(km)} km · ` : ''}{ago(now - post.at)}
          </Text>
        </View>
        {/* Share sits at the head's right, as on a social post, which leaves the action row to the answers. */}
        <Pressable style={styles.bookmark} onPress={sharePost} hitSlop={4} accessibilityLabel="Share post">
          <ActionIcon name="share" color={Colors.textMuted} />
        </Pressable>
        {post.mine && (post.onEdit || post.onDelete) && (
          <Pressable style={styles.bookmark} onPress={() => setMenu((m) => !m)} hitSlop={4} accessibilityLabel="My post options" accessibilityState={{ expanded: menu }}>
            <Text style={styles.moreDots}>⋯</Text>
          </Pressable>
        )}
      </View>
      {/* Editing and deleting are rare, so they wait behind the ⋯ in the head. */}
      {menu && (
        <View style={styles.menu}>
          {post.onEdit && (
            <Pressable style={styles.menuRow} onPress={() => { setMenu(false); post.onEdit?.(); }} accessibilityLabel="Edit my post">
              <Text style={styles.menuText}>✎ සංස්කරණය</Text>
            </Pressable>
          )}
          {post.onDelete && (
            <Pressable style={styles.menuRow} onPress={() => { setMenu(false); setConfirmDelete(true); }} accessibilityLabel="Delete my post">
              <Text style={[styles.menuText, styles.menuDanger]}>🗑️ මකන්න</Text>
            </Pressable>
          )}
        </View>
      )}

      <ConfirmSheet
        visible={confirmDelete}
        title="මෙම පෝස්ට් එක මකන්නද?"
        subject={post.part}
        body="ඉල්ලීම අවලංගු වන අතර වෙළඳසැල්වලට තවදුරටත් නොපෙනේ."
        confirmLabel="ඔව්, මකන්න"
        confirmA11y="Confirm delete post"
        keepA11y="Keep post"
        onKeep={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          post.onDelete?.();
          notify({ icon: '🗑️', title: 'පෝස්ට් එක මකා දැමුවා', body: post.part, tone: 'primary' });
        }}
      />

      <View style={styles.textBlock}>
        <Text style={styles.part}>🔧 {post.part}</Text>
        <View style={styles.chipRow}>
          {!!post.vehicle && (
            <View style={styles.vehicleChip} accessibilityLabel={`Vehicle ${post.vehicle}`}>
              <Text style={styles.vehicleChipText} numberOfLines={1}>🚗 {post.vehicle}</Text>
            </View>
          )}
          {forMyVehicle && (
            <View style={[styles.vehicleChip, styles.mineChip]} accessibilityLabel="For your vehicle">
              <Text style={[styles.vehicleChipText, styles.mineChipText]}>ඔබේ වාහනයට</Text>
            </View>
          )}
          <View style={[styles.vehicleChip, status.found ? styles.foundChip : styles.lookingChip]} accessibilityLabel={status.found ? 'Found' : post.ended ? 'Ended' : 'Still looking'}>
            <Text style={[styles.vehicleChipText, status.found ? styles.foundChipText : styles.lookingChipText]}>{status.found ? '✓ හමුවුණා' : post.ended ? '⏳ කල් ඉකුත් විය' : 'හොයනවා'}</Text>
          </View>
        </View>
        {!!post.endsAt && !status.found && (
          <Text style={styles.meta}>
            {post.endsAt - now >= 86400000 ? `⏳ තවත් දින ${Math.ceil((post.endsAt - now) / 86400000)}ක් විවෘතයි` : `⏳ තවත් මිනිත්තු ${Math.max(1, Math.ceil((post.endsAt - now) / 60000))}ක් විවෘතයි`}
          </Text>
        )}
        {!!post.held && (
          <Pressable style={styles.offerLink} onPress={post.held.open} accessibilityRole="button" accessibilityLabel="See the order">
            <Text style={styles.offersMoreText}>{post.held.bought ? `🛍️ ${post.held.shopName} වෙතින් මිලදී ගත්තා` : `🔒 ${post.held.shopName} හි වෙන් කළා`} · ඇණවුම බලන්න ›</Text>
          </Pressable>
        )}
        {!!post.description && (
          <Pressable onPress={() => setMore((m) => !m)} accessibilityLabel={more ? 'Show less of the post' : 'Show all of the post'}>
            <Text style={styles.body} numberOfLines={more ? undefined : 3}>{post.description}</Text>
          </Pressable>
        )}
        {post.voiceNotes?.map((n, i) => <VoiceNotePlayer key={n.id} note={n} index={i} compact />)}
      </View>
      {photos.length > 0 && (
        <Pressable onPress={() => setViewing(true)} accessibilityRole="button" accessibilityLabel={`View ${post.part} photos`}>
          <Image source={{ uri: photos[0] }} style={styles.photo} resizeMode="cover" onError={() => setFailed((f) => [...f, photos[0]])} accessibilityLabel={`${post.part} photo`} />
          {/* The card crops the photo, so it says there is more to see: all of it, and any further photos. */}
          <View style={styles.photoTag} pointerEvents="none">
            <Text style={styles.photoTagText}>{photos.length > 1 ? `⤢ ඡායාරූප ${photos.length}` : '⤢ විශාලව'}</Text>
          </View>
        </Pressable>
      )}
      {viewing && <PhotoViewer photos={photos} title={post.part} open onClose={() => setViewing(false)} />}

      <View style={styles.actions}>
        {/* Each icon carries its own count; the answer button is the one labelled button, softly filled. */}
        {/* A need is not liked, it is shared: "me too" tells the poster and the shops how many people want this part. */}
        <Pressable style={styles.action} onPress={() => wall.toggleLike(post.id)} accessibilityLabel="Me too" accessibilityState={{ selected: liked }}>
          <ActionIcon name="metoo" color={liked ? Colors.primary : Colors.textMuted} filled={false} />
          <Text style={[styles.countText, liked && styles.actionOn]}>මටත් ඕනේ · {count}</Text>
        </Pressable>
        <Pressable style={styles.action} onPress={() => setShowComments((s) => !s)} accessibilityLabel="Comment on post">
          <ActionIcon name="comment" color={showComments ? Colors.primary : Colors.textMuted} />
          <Text style={[styles.countText, showComments && styles.actionOn]}>{comments.length}</Text>
        </Pressable>
        <View style={styles.flex1} />
        {post.mine ? (
          <>
            {!!post.offers?.length && (
              <Pressable style={styles.action} onPress={() => setAllOffers(true)} accessibilityRole="button" accessibilityLabel="All offers">
                <Text style={styles.countText}>☰ {post.offers.length}</Text>
              </Pressable>
            )}
          </>
        ) : status.found ? (
          <View style={[styles.haveBtn, styles.haveBtnSent]} accessibilityLabel="Found already">
            <Text style={[styles.haveText, styles.haveTextSent]}>හමුවුණා ✓</Text>
          </View>
        ) : (
          <Pressable style={[styles.haveBtn, styles.haveSoft, sent && styles.haveBtnSent]} hitSlop={4} onPress={() => setReplying((r) => !r)} accessibilityLabel="I have this part">
            <Text style={[styles.haveText, styles.haveSoftText, sent && styles.haveTextSent]} numberOfLines={1}>{sent ? '✓ දැනුම් දුන්නා' : '🙋 මා ළඟ තියෙනවා'}</Text>
          </Pressable>
        )}
      </View>

      {!!sent && (
        <View style={styles.sent}>
          <Text style={styles.sentText}>
            ✓ ඔබ {post.author} වෙත සෘජුවම දැනුම් දුන්නා{sent.price ? ` · ${money(sent.price)}` : ''}
            {sent.message ? ` · “${sent.message}”` : ''}
          </Text>
        </View>
      )}

      {replying && !sent && (
        <View style={styles.reply}>
          <Text style={styles.replyTitle}>මෙම කොටස ඔබ ළඟ තිබේද? පෝස්ට් කළ අයට පෞද්ගලිකව දැනුම් දෙන්න.</Text>
          <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="number-pad" placeholder="ඔබේ මිල (LKR ) — අත්‍යවශ්‍ය නැත" placeholderTextColor={Colors.textMuted} />
          <TextInput style={[styles.input, styles.inputTall]} value={message} onChangeText={(t) => { setMessage(t); setBlocked(null); }} multiline placeholder="තත්වය, ස්ථානය, වෙනත් විස්තර…" placeholderTextColor={Colors.textMuted} />
          {blocked?.box === 'reply' && <Text style={styles.blocked}>{blocked.why}</Text>}
          <Pressable style={styles.send} onPress={submitReply} accessibilityLabel="Send reply to poster">
            <Text style={styles.sendText}>සෘජුවම දැනුම් දෙන්න</Text>
          </Pressable>
        </View>
      )}

      {askRules.sheet}

      {/* The shops' priced answers to the owner's own request: only the leading one on the post, so the feed stays short; all of them in a sheet, one short row each. */}
      {!!post.offers?.length && (
        <View style={styles.offers}>
          {!status.found && offerRow(post.offers[0])}
          {(status.found || post.offers.length > 1) && (
            <Pressable style={styles.offersMore} onPress={() => setAllOffers(true)} accessibilityRole="button" accessibilityLabel="See all offers">
              <Text style={styles.offersMoreText}>{status.found ? `පිළිතුරු ${post.offers.length}ක් ලැබුණා ›` : `පිළිතුරු ${post.offers.length}ම බලන්න ›`}</Text>
            </Pressable>
          )}
        </View>
      )}
      <Sheet visible={allOffers} title={`පිළිතුරු ${post.offers?.length ?? 0}`} subtitle={post.part} onClose={() => setAllOffers(false)} scrollTarget={scrollTo}>
        <View>
          {post.offers?.map((o) => (
            <View key={o.id} onLayout={(e) => { rowY.current[o.id] = e.nativeEvent.layout.y; }}>
              {offerRow(o)}
            </View>
          ))}
        </View>
      </Sheet>

      {/* Only the poster says the part was found: asked after the offers, quieter than reserving. A reserved or bought post needs no asking. */}
      {askStill ? (
        // An old open post: the owner says whether it is still wanted, so the feed does not fill with finished searches.
        <View style={styles.still} accessibilityLabel="Still looking question">
          <Text style={styles.stillText}>තවමත් මේ කොටස හොයනවද?</Text>
          <View style={styles.stillRow}>
            <Pressable style={[styles.foundBtn, styles.stillBtn]} onPress={() => markFound()} accessibilityLabel="Mark as found">
              <Text style={styles.foundBtnText}>✓ හමුවුණා</Text>
            </Pressable>
            <Pressable
              style={[styles.foundBtn, styles.stillBtn, styles.stillYes]}
              onPress={() => {
                lookAgain();
                notify({ icon: '🔍', title: 'තවම හොයනවා ලෙස තබා ඇත', body: post.part, tone: 'primary' });
              }}
              accessibilityLabel="Still looking for this part"
            >
              <Text style={styles.haveText}>ඔව්, හොයනවා</Text>
            </Pressable>
          </View>
        </View>
      ) : post.mine && !post.bought && !(showComments && status.found && status.bestId) && (
        <Pressable style={styles.foundBtn} onPress={() => (status.found ? lookAgain() : markFound())} accessibilityLabel={status.found ? 'Look again for this part' : 'Mark as found'}>
          <Text style={styles.foundBtnText}>{status.found ? '↺ නැවත හොයන්න' : '✓ කොටස හමුවුණා'}</Text>
        </Pressable>
      )}

      {!showComments && comments.length > 0 && (
        <Pressable style={styles.comments} onPress={() => setShowComments(true)} accessibilityLabel="Show all comments">
          <View style={styles.commentRow}>
            <Avatar name={comments[0].author} mine={comments[0].author === 'ඔබ'} />
            {bubbleFor(comments[0], 2)}
          </View>
          {comments.length > 1 && <Text style={styles.moreComments}>සියලුම පිළිතුරු {comments.length} බලන්න</Text>}
        </Pressable>
      )}

      {showComments && (
        <View style={styles.comments}>
          {comments.map((c) => (
            <View key={c.id} style={styles.commentRow}>
              <Avatar name={c.author} mine={c.author === 'ඔබ'} />
              {bubbleFor(c)}
            </View>
          ))}
          {blocked?.box === 'comment' && <Text style={styles.blocked}>{blocked.why}</Text>}
          <View style={styles.commentInputRow}>
            <TextInput ref={commentBox} style={[styles.input, styles.flex1]} value={comment} onChangeText={(t) => { setComment(t); setBlocked(null); }} onSubmitEditing={submitComment} accessibilityLabel="Write a comment" placeholder="Comment" placeholderTextColor={Colors.textMuted} />
            <Pressable style={styles.commentSend} onPress={submitComment} accessibilityLabel="Post comment">
              <Text style={styles.sendText}>➤</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
};

/** The service-category buttons; MartScreen pins them under the header so they stay put while the posts scroll. */
// The categories sit on the header band, as the Bids page's chips do (the shared top-bar sizes): a white edge, the chosen one a thicker amber edge.
// Pills on the page under the blue band: a soft fill, the open one NAVY (the colours are read when drawn, so a theme switch applies).
const bandChip = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, paddingTop: 10, paddingBottom: 8, paddingHorizontal: 10 },
  chip: { height: 36, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 18 },
  text: { fontSize: 12, fontFamily: FONTS.bodySemiBold },
});

/** What the owner is hunting for on the wall: everything, what fits their vehicle, what nobody has answered yet, or what is still being looked for. */
export type WallTask = '' | 'vehicle' | 'unanswered';
export const WallFilters: React.FC<{ task: WallTask; onTask: (t: WallTask) => void; query: string; onQuery: (q: string) => void; nearest: boolean; onNearest: (on: boolean) => void }> = ({ task, onTask, query, onQuery, nearest, onNearest }) => {
  const [searching, setSearching] = useState(false);
  const [picker, setPicker] = useState(false);
  const { activeVehicle, vehicles, setActiveVehicleId } = useVehicles();
  const anchor = React.useRef<View>(null);
  // Choosing nothing shows everything: the chosen chip is tapped again to clear it. The vehicle chip carries the vehicle's name; with more than one vehicle, a second tap changes it.
  const many = vehicles.length > 1;
  const chip = (key: string, label: string, on: boolean, onPress: () => void, a11y: string, ref?: React.Ref<View>) => (
    <Pressable key={key} ref={ref} style={[bandChip.chip, { backgroundColor: on ? navy() : softFill() }]} onPress={onPress} accessibilityLabel={a11y} accessibilityState={{ selected: on }}>
      <Text style={[bandChip.text, { color: on ? '#ffffff' : Colors.textMain }]}>{label}</Text>
    </Pressable>
  );
  // A part is looked for by its name ("headlamp"), so a search takes the place of the old category chips.
  if (searching || query) {
    return (
      <View style={[bandChip.row, { alignItems: 'center' }]}>
        <TextInput style={styles.searchInput} value={query} onChangeText={onQuery} autoFocus placeholder="කොටසේ නම, වාහනය…" placeholderTextColor={Colors.textMuted} accessibilityLabel="Search the feed" returnKeyType="search" />
        <Pressable style={styles.searchClose} onPress={() => { onQuery(''); setSearching(false); }} hitSlop={8} accessibilityLabel="Close search">
          <Text style={styles.searchCloseText}>✕</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={bandChip.row}>
        {chip('search', '🔍 සොයන්න', false, () => setSearching(true), 'Search the feed')}
        {chip('vehicle', `🚗 ${activeVehicle.name}${many ? ' ▾' : ''}`, task === 'vehicle', () => (many && task === 'vehicle' ? setPicker(true) : onTask(task === 'vehicle' ? '' : 'vehicle')), 'Posts for my vehicle', anchor)}
        {chip('unanswered', '💬 පිළිතුරු නැති', task === 'unanswered', () => onTask(task === 'unanswered' ? '' : 'unanswered'), 'Posts nobody has answered')}
        {/* An order, not a filter: it stays on beside whichever filter is chosen. */}
        {chip('nearest', '📍 ළඟම', nearest, () => onNearest(!nearest), 'Nearest posts first')}
        <FeedRulesChip />
      </ScrollView>
      <VehiclePicker visible={picker} activeVehicle={activeVehicle.id} anchorRef={anchor} withAll={false} onSelect={(id) => setActiveVehicleId(id)} onClose={() => setPicker(false)} />
    </>
  );
};

/** The open wall, laid out like a social feed: a "what part do you need?" box, then everyone's posts, newest first. */
export const WallFeed: React.FC<{ myPosts: FeedPost[]; query: string; task: WallTask; now: number; onCompose: (photos?: string[]) => void; nearest: boolean; onOpenShop: (shopId: string) => void; shopOpen: boolean }> = ({ myPosts, query, task, now, onCompose, nearest, onOpenShop, shopOpen }) => {
  const wall = useWall();
  const { posts } = wall;
  // A post is for the owner's vehicle when it names its model ("Premio", "Alto"): the make alone says little about a part.
  const { activeVehicleId, findVehicle } = useVehicles();
  const mine = findVehicle(activeVehicleId);
  const key = (mine?.model || mine?.name || '').toLowerCase().split(' ')[0];
  const fits = (p: FeedPost) => !!key && p.vehicle.toLowerCase().includes(key);
  const [scope, setScope] = useState<'all' | 'mine' | 'following'>('all');
  // The posts the owner wants to come back to: ones they said "me too" to, answered, wrote to the poster about, or saved. (Sharing is not following.)
  const rec = wall.record();
  const followed = new Set([...rec.liked, ...rec.commented, ...rec.messaged, ...rec.saved]);
  // A found part sinks below the ones still being looked for (it keeps its green tag); within each the newest first, or the nearest
  // when that is chosen (the owner's own posts count as here).
  const { coords } = useUserLocation();
  const away = (p: FeedPost) => (p.mine ? 0 : p.coords ? distanceKm(coords, p.coords) : Number.MAX_SAFE_INTEGER);
  const isFound = (p: FeedPost) => (p.mine ? !!p.bought || !!p.closedFound : wall.statusFor(p.id).found);
  const all: FeedPost[] = [...myPosts, ...posts].sort((a, b) => Number(isFound(a)) - Number(isFound(b)) || (nearest ? away(a) - away(b) : 0) || b.at - a.at);
  // A dot on a tab says there is news there: answers on the owner's own posts, or a followed part found. Opening the tab clears it.
  const answers = myPosts.reduce((n, p) => n + (p.offers?.length ?? 0) + wall.commentsFor(p.id).filter((c) => c.author !== 'ඔබ').length, 0);
  const { newlyFound, seenFollowing, mineSeen, seeMine } = wall;
  useEffect(() => {
    if (scope === 'mine' || answers < mineSeen) seeMine(answers);
  }, [scope, answers, mineSeen, seeMine]);
  useEffect(() => {
    if (scope === 'following' && newlyFound.length) seenFollowing();
  }, [scope, newlyFound, seenFollowing]);
  const news = { all: false, mine: scope !== 'mine' && answers > mineSeen, following: scope !== 'following' && newlyFound.length > 0 };
  const shown = all
    .filter((p) => (scope === 'all' ? !p.ended : scope === 'mine' ? p.mine : !p.mine && followed.has(p.id)))
    .filter((p) => feedMatches([p.part, p.description, p.vehicle, p.author].join(' '), query))
    .filter((p) => task === '' || (task === 'vehicle' ? fits(p) : task === 'unanswered' ? wall.commentsFor(p.id).length === 0 && !p.offers?.length : !isFound(p)));

  return (
    <>
      <View style={styles.compose}>
        <Avatar name="ඔබ" mine />
        <Pressable style={styles.composeBox} onPress={() => onCompose()} accessibilityLabel="What part do you need?">
          <Text style={styles.composeText} numberOfLines={1}>මොන කොටසද ඔබට අවශ්‍ය?</Text>
          {/* The camera takes the photo first, for a part the owner cannot name; the post then opens with it. */}
          <Pressable hitSlop={10} onPress={() => void pickPhotos(5).then((ph) => ph.length && onCompose(ph))} accessibilityRole="button" accessibilityLabel="Post with a photo">
            <Text style={styles.composePhoto}>📷</Text>
          </Pressable>
        </Pressable>
      </View>
      <View style={styles.scope}>
        {[
          { id: 'all', label: '🌐 සියලු' },
          { id: 'mine', label: `👤 මගේ (${myPosts.length})` },
          { id: 'following', label: `🔔 අනුගමනය (${[...followed].filter((id) => posts.some((p) => p.id === id)).length})` },
        ].map((s) => {
          const on = scope === s.id;
          return (
            <Pressable key={s.id} style={[styles.scopeTab, on && styles.scopeTabOn]} onPress={() => setScope(s.id as 'all' | 'mine' | 'following')} accessibilityLabel={s.label}>
              <Text style={[styles.scopeText, on && styles.scopeTextOn]} numberOfLines={1}>{s.label}</Text>
              {news[s.id as keyof typeof news] && <View style={styles.newsDot} accessibilityLabel={`New on ${s.id}`} />}
            </Pressable>
          );
        })}
      </View>
      {/* On my posts: a question that offers to add another rare part (it opens the same form as the box above). */}
      {scope === 'mine' && (
        <Pressable style={styles.addChip} onPress={() => onCompose()} accessibilityLabel="Add a new rare part">
          <Text style={styles.addChipPlus}>＋</Text>
          <Text style={styles.addChipText} numberOfLines={1}>
            අලුතින් දුර්ලභ කොටසක් එකතු කරන්නද?
          </Text>
        </Pressable>
      )}
      {shown.length === 0 ? (
        <EmptyPage inline icon={scope === 'mine' ? '📭' : '🔍'} title={scope === 'mine' ? 'ඔබගේ පෝස්ට් නැත' : scope === 'following' ? 'අනුගමනය කරන පෝස්ට් නැත' : 'පෝස්ට් හමු නොවීය'} text={query ? 'වෙනත් වචනයකින් සොයන්න, නැතහොත් ඔබම පෝස්ට් එකක් දමන්න.' : scope === 'mine' ? 'ඔබ On Feed එකට දමන කොටස් මෙහි පෙන්වයි.' : scope === 'following' ? '“මටත් ඕනේ” ඔබා හෝ පිළිතුරු දුන් පෝස්ට් මෙහි පෙන්වයි.' : 'තවම පෝස්ට් නැත.'} post={scope === 'mine' || !!query ? () => onCompose() : undefined} postLabel="කොටසක් පෝස්ට් කරන්න" />
      ) : (
        shown.map((p) => <PostCard key={p.id} post={p} now={now} forMyVehicle={!p.mine && fits(p)} onOpenShop={onOpenShop} shopOpen={shopOpen} />)
      )}
    </>
  );
};

const styles = themedStyles(() =>
  StyleSheet.create({
    flex1: { flex: 1 },
    compose: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    addChip: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, height: 38, borderRadius: 19, backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : martSwap('#eaf1fc'), borderWidth: 1, borderColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.3)' : martSwap('#bcd3f4') },
    addChipPlus: { fontSize: 16, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#8db1ff' : martInk() },
    addChipText: { fontSize: 13, fontFamily: FONTS.bodyBold, color: getThemeMode() === 'dark' ? '#8db1ff' : martInk() },
    scope: { flexDirection: 'row', borderRadius: 8, overflow: 'hidden', backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline() },
    scopeTab: { flex: 1, height: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
    newsDot: { position: 'absolute', top: 4, right: 4, width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.errorText },
    scopeTabOn: { backgroundColor: getThemeMode() === 'dark' ? 'rgba(141, 177, 255, 0.16)' : martSwap('#eaf1fc') },
    scopeText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    scopeTextOn: { color: getThemeMode() === 'dark' ? '#8db1ff' : martInk() },
    composePhoto: { fontSize: 20 },
    composeBox: { flex: 1, height: 46, borderRadius: 23, paddingLeft: 16, paddingRight: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), ...elevation1() },
    composeText: { flex: 1, fontSize: 14, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    // A Material post card: 16px of inner padding for text, the photo full width, a reactions row and equal action buttons.
    card: { paddingTop: 16, paddingBottom: 8, borderRadius: 12, overflow: 'hidden', backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), ...elevation1() },
    textBlock: { paddingHorizontal: 16, gap: 12, paddingBottom: 16 },
    rule: { height: 1, marginHorizontal: 16, backgroundColor: getThemeMode() === 'dark' ? Colors.borderColor : '#dadce0' },
    avatarBig: { width: 40, height: 40, borderRadius: 20 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 12 },
    avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
    avatarMine: { backgroundColor: softFill() },
    avatarText: { fontSize: 15, fontFamily: FONTS.titleBold, color: '#ffffff' },
    author: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain },
    meta: { fontSize: 12.5, fontFamily: FONTS.bodyRegular, color: Colors.textMuted, marginTop: 4, lineHeight: 18 },
    moreDots: { fontSize: 20, fontFamily: FONTS.titleBold, color: Colors.textMuted },
    menu: { alignSelf: 'flex-end', minWidth: 180, marginRight: 16, marginBottom: 8, borderRadius: 12, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), ...elevation1() },
    menuRow: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
    menuText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    menuDanger: { color: Colors.errorText },
    foundBtn: { height: 44, marginHorizontal: 16, marginTop: 12, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: softFill() },
    still: { marginHorizontal: 16, marginTop: 12, padding: 16, borderRadius: 16, backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#fef7e0' },
    stillText: { fontSize: 13, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    stillRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
    stillBtn: { flex: 1, marginHorizontal: 0, marginTop: 0 },
    stillYes: { backgroundColor: martInk() },
    foundBtnText: { fontSize: 13, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    part: { fontSize: 16, fontFamily: FONTS.titleBold, color: Colors.textMain },
    body: { fontSize: 14, lineHeight: 22, fontFamily: FONTS.bodyRegular, color: Colors.textSoft },
    vehicleText: { fontSize: 12.5, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
    photo: { width: '100%', height: 200, backgroundColor: softFill() },
    photoTag: { position: 'absolute', right: 8, bottom: 8, height: 26, paddingHorizontal: 12, borderRadius: 13, justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.6)' },
    photoTagText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
    countGroup: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    counts: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16, paddingHorizontal: 16, paddingVertical: 10 },
    searchInput: { flex: 1, height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: softFill(), color: Colors.textMain, fontSize: 13, fontFamily: FONTS.bodyRegular, outlineWidth: 0 } as never,
    searchClose: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    searchCloseText: { fontSize: 15, fontFamily: FONTS.bodyBold, color: Colors.textMuted },
    catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 16 },
    bookmark: { width: 36, height: 40, alignItems: 'center', justifyContent: 'center' },
    vehicleChip: { alignSelf: 'flex-start', maxWidth: '100%', height: 28, paddingHorizontal: 10, borderRadius: 14, justifyContent: 'center', backgroundColor: softFill() },
    vehicleChipText: { fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.textSoft },
    haveBtn: { height: 40, paddingHorizontal: 12, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: MART_GREEN },
    // Answering someone else's post is offered, not pushed: solid green is kept for the steps of a purchase.
    haveSoft: { height: 36, backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#eef8e3' },
    haveSoftText: { color: getThemeMode() === 'dark' ? Colors.success : MART_GREEN },
    haveBtnSent: { backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#e6f4ea' },
    haveText: { fontSize: 13, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    haveTextSent: { color: Colors.success },
    moreComments: { marginTop: 8, fontSize: 12, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted, paddingLeft: 38 },
    countText: { fontSize: 13, fontFamily: FONTS.bodyMedium, color: Colors.textMuted },
    actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', flexWrap: 'wrap', gap: 4, paddingHorizontal: 8, paddingVertical: 4 },
    // The icons sit together at the left (no longer spread over the whole width), with a small space between them.
    // The word sits in the middle of the bubble's body (the part above its tail).
    onChatIcon: { width: 44, height: 26, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 5.5 },
    onChatWord: { fontSize: 7, lineHeight: 9, fontFamily: FONTS.bodyBold, letterSpacing: 0.1 },
    action: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 44, paddingHorizontal: 8, borderRadius: 8 },
    actionText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    actionOn: { color: Colors.primary },
    actionHave: { color: Colors.success },
    sent: { padding: 16, borderRadius: 16, backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#e6f4ea', marginHorizontal: 16 },
    sentText: { lineHeight: 20, fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.success },
    reply: { gap: 12, padding: 16, borderRadius: 16, backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#f1f3f4', marginHorizontal: 16 },
    replyTitle: { lineHeight: 20, fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    input: { minHeight: 44, paddingHorizontal: 16, borderRadius: 12, backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: outline(), color: Colors.textMain, fontSize: 13.5, fontFamily: FONTS.bodyRegular },
    inputTall: { minHeight: 64, paddingTop: 8, textAlignVertical: 'top' },
    send: { height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.success },
    sendText: { fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: '#ffffff' },
    comments: { gap: 12, paddingTop: 8, marginHorizontal: 16 },
    commentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    bubble: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#f1f3f4' },
    authorRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
    roleBadge: { marginRight: 8, height: 20, paddingHorizontal: 8, borderRadius: 10, justifyContent: 'center', backgroundColor: martSwap('#eaf1fc') },
    roleBadgeText: { fontSize: 11, fontFamily: FONTS.bodyBold, color: martInk() },
    haveTag: { marginRight: 8, height: 20, paddingHorizontal: 8, borderRadius: 10, justifyContent: 'center', backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#e6f4ea' },
    haveTagText: { fontSize: 11, fontFamily: FONTS.bodyBold, color: Colors.success },
    offers: { gap: 8, marginHorizontal: 16, paddingTop: 12 },
    // No gap here: the house card rule widens a card's gap to 24, and these lines belong together.
    blocked: { fontSize: 12.5, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
    offerCart: { height: 44, marginTop: 12 },
    offerLinks: { flexDirection: 'row', justifyContent: 'space-between' },
    offerLink: { minHeight: 44, justifyContent: 'center' },
    offerPriceRow: { marginTop: 8 },
    offerFacts: { marginTop: 12 },
    offer: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: softFill() },
    offerShop: { fontSize: 13, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    offerDetail: { marginTop: 8, fontSize: 12.5, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    offerPrice: { fontSize: 15, fontFamily: FONTS.titleBold, color: Colors.success },
    offersMore: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    offersMoreText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    bubbleBest: { backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#e6f4ea' },
    markBest: { marginTop: 4, fontSize: 12, fontFamily: FONTS.bodyBold, color: Colors.success },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    mineChip: { backgroundColor: martSwap('#eaf1fc') },
    mineChipText: { color: martInk() },
    foundChip: { backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#e6f4ea' },
    foundChipText: { color: Colors.success },
    lookingChip: { backgroundColor: getThemeMode() === 'dark' ? Colors.subtleFill : '#fff4d6' },
    lookingChipText: { color: getThemeMode() === 'dark' ? '#fcd535' : '#8a5a00' },
    commentTime: { fontSize: 12, fontFamily: FONTS.bodyRegular, color: Colors.textMuted },
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 8 },
    bestTag: { height: 20, paddingHorizontal: 8, marginRight: 8, borderRadius: 10, justifyContent: 'center', backgroundColor: MART_GREEN },
    bestTagText: { fontSize: 11, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    commentActions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
    commentAction: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: 8 },
    commentActionText: { marginLeft: 4, fontSize: 12.5, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    commentHelped: { marginLeft: 'auto' },
    commentAuthor: { fontSize: 12.5, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    commentText: { marginTop: 8, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodyRegular, color: Colors.textMain },
    commentInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    commentSend: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary },
  })
);
