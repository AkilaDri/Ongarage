import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNotice } from './NoticeContext';

// The open wall for rare parts: other owners' posts (seeded here until the backend exists), plus likes,
// comments and private "I have it" replies to the poster. The owner's own wall requests come from MartContext.

/** `role`: the answer comes from a shop or a garage (shown with a badge); `kind: 'have'`: it is an "I have this part" answer (the price stays between the two, in OnChat). */
export type WallComment = { id: string; author: string; text: string; at: number; role?: 'shop' | 'garage'; kind?: 'have'; /** The shop's id, so its badge opens its page. */ shopId?: string };

export type WallPost = {
  id: string;
  author: string;
  place: string;
  /** Where the poster is, for the distance on the post and the nearest-first order. */
  coords?: { latitude: number; longitude: number };
  at: number;
  part: string;
  description: string;
  vehicle: string;
  photos: string[];
  baseLikes: number;
  /** SERVICE_CATEGORIES id the part belongs to, for the wall's category filters. */
  categoryId?: string;
};

export type WallReply = { price?: number; message: string; at: number };

const H = 3600000;
const T0 = Date.now();

// Demo photos of the parts themselves, from Wikimedia Commons, all public domain or CC0 (no credit needed).
const COMMONS = 'https://upload.wikimedia.org/wikipedia/commons';
const THUMB = 'https://thumb.wikimedia.org/wikipedia/commons/thumb';
const PHOTO = {
  headlamp: `${COMMONS}/b/b3/Yellowed_headlight_of_a_Toyota_car.jpg`,
  ecu: `${COMMONS}/2/27/JECS_GA16DE_ECU.jpg`,
  battery: `${THUMB}/4/40/Toyota_Prius_PHV_battery.jpg/960px-Toyota_Prius_PHV_battery.jpg`,
  batteryBay: `${THUMB}/e/e4/HybridsPlusPriusBatteries.jpg/960px-HybridsPlusPriusBatteries.jpg`,
  turbo: `${THUMB}/7/76/Turbocharger.jpg/960px-Turbocharger.jpg`,
  mirror: `${THUMB}/7/7d/Wing_mirror_2014_%28Unsplash%29.jpg/960px-Wing_mirror_2014_%28Unsplash%29.jpg`,
};

const SEED: WallPost[] = [
  {
    id: 'w1', author: 'නිමල් පෙරේරා', place: 'කොළඹ 05', coords: { latitude: 6.8883, longitude: 79.865 }, at: T0 - 1 * H, categoryId: '2', part: 'Toyota Aqua headlamp (වම)',
    description: 'ගිය සතියේ අනතුරකින් වම් headlamp එක කැඩුණා. Genuine හෝ හොඳ used එකක් හොයනවා. කාටහරි තියෙනවද?',
    vehicle: 'Toyota Aqua 2014', photos: [PHOTO.headlamp], baseLikes: 12,
  },
  {
    id: 'w2', author: 'සුනිල් ප්‍රනාන්දු', place: 'ගම්පහ', coords: { latitude: 7.0917, longitude: 79.9999 }, at: T0 - 5 * H, categoryId: '2', part: 'Suzuki Wagon R ECU',
    description: 'ECU එක fail වෙලා. Part No. 33920-72K10 වගේ එකක්. Used හෝ reconditioned කමක් නෑ.',
    vehicle: 'Suzuki Wagon R FX 2012', photos: [PHOTO.ecu], baseLikes: 5,
  },
  {
    id: 'w3', author: 'චමරි ජයසිංහ', place: 'කුරුණෑගල', coords: { latitude: 7.4863, longitude: 80.3647 }, at: T0 - 9 * H, categoryId: '3', part: 'Honda Fit Hybrid IMA battery',
    description: 'IMA battery එකේ cells පරණ වෙලා. Replacement එකක් හෝ rebuilt එකක් තියෙන කෙනෙක් දන්නවනම් කියන්න.',
    vehicle: 'Honda Fit GP1 2011', photos: [PHOTO.battery, PHOTO.batteryBay], baseLikes: 21,
  },
  {
    id: 'w4', author: 'LKR න් සිල්වා', place: 'ගාල්ල', coords: { latitude: 6.0535, longitude: 80.221 }, at: T0 - 26 * H, categoryId: '1', part: 'Nissan Sunny B13 timing cover',
    description: 'පරණ Sunny B13 එකකට timing cover එක ඕනේ. අලුත් හම්බවෙන්නේ නෑ, හොඳ used එකක් වුනත් ඇති.',
    vehicle: 'Nissan Sunny B13 1994', photos: [], baseLikes: 8,
  },
  {
    id: 'w5', author: 'දිනේෂ් බණ්ඩාර', place: 'මහනුවර', coords: { latitude: 7.2906, longitude: 80.6337 }, at: T0 - 50 * H, categoryId: '1', part: 'Mitsubishi L200 turbo',
    description: 'L200 (4D56) turbo charger එක ගිහින්. Used හොඳ තත්වයේ එකක් හෝ rebuilt එකක් ඕනේ.',
    vehicle: 'Mitsubishi L200 2008', photos: [PHOTO.turbo], baseLikes: 3,
  },
  {
    id: 'w6', author: 'රුවන් ප්‍රේමසිරි', place: 'ගාල්ල', coords: { latitude: 6.0535, longitude: 80.221 }, at: T0 - 3 * H, categoryId: '2', part: 'Premio side mirror (දකුණ)',
    description: 'දකුණු පැත්තේ wing mirror එක කැඩිලා. Electric folding, සුදු පාට Premio එකට ගැලපෙන used එකක් ඕනේ.',
    vehicle: 'Toyota Premio 2010', photos: [PHOTO.mirror], baseLikes: 4,
  },
  {
    id: 'w7', author: 'නදීෂා රණසිංහ', place: 'මාතර', coords: { latitude: 5.9549, longitude: 80.555 }, at: T0 - 30 * H, categoryId: '1', part: 'Alto K6A radiator fan',
    description: 'Radiator fan motor එක අවුල්. Alto K6A (2019) එකට ගැලපෙන එකක් කාටහරි තියෙනවද?',
    vehicle: 'Suzuki Alto K6A 2019', photos: [], baseLikes: 2,
  },
];

/** Posts the poster has already got an answer to (the seed's demo of a post marked "found", with the answer that helped). */
const SEED_FOUND: Record<string, { bestId?: string }> = { w3: { bestId: 'c2' } };

const BASE_COMMENTS: Record<string, WallComment[]> = {
  w2: [{ id: 'c4', author: 'Galle Auto Parts', shopId: 'ps1', role: 'shop', kind: 'have', text: 'Wagon R FX ECU (33920-72K10) reconditioned එකක් අපේ ළඟ තියෙනවා. Chat එකෙන් මිල කියන්නම්.', at: T0 - 2 * H }],
  w6: [{ id: 'c6', author: 'AutoTech Motors', role: 'garage', text: 'Premio mirror එක ගන්න ගියාම අපේ garage එකෙන් සවි කරලා දෙන්නත් පුළුවන්.', at: T0 - 1 * H }],
  w7: [{ id: 'c5', author: 'Lanka Genuine Parts', shopId: 'ps4', role: 'shop', kind: 'have', text: 'Alto K6A fan assembly එක තියෙනවා, අද ම ගන්න පුළුවන්.', at: T0 - 20 * H }],
  w1: [{ id: 'c1', author: 'කසුන් ලියනගේ', text: 'Pettah පැත්තේ ඇහුවොත් තියෙන්න ඉඩ තියෙනවා.', at: T0 - 40 * 60000 }],
  w3: [
    { id: 'c2', author: 'අජිත් ද සිල්වා', text: 'මම rebuilt battery එකක් දැකලා තියෙනවා, ගාන ටිකක් වැඩියි.', at: T0 - 6 * H },
    { id: 'c3', author: 'තිලිණි', text: 'මටත් ඕනේ, follow කරනවා 👍', at: T0 - 5 * H },
  ],
};

type WallState = {
  posts: WallPost[];
  likes: (id: string, base: number) => { count: number; liked: boolean };
  toggleLike: (id: string) => void;
  /** Whether the owner saved a post (the bookmark on it), and switching that on or off. */
  isSaved: (id: string) => boolean;
  toggleSave: (id: string) => void;
  /** The owner shared a post (the share button). */
  markShared: (id: string) => void;
  /** The record of what the owner did on the feed: the ids of the posts they liked, commented on, shared, wrote to and saved. */
  record: () => { liked: string[]; commented: string[]; shared: string[]; messaged: string[]; saved: string[]; sharedAt: Record<string, number> };
  commentsFor: (id: string) => WallComment[];
  addComment: (id: string, text: string, extra?: Pick<WallComment, 'author' | 'role' | 'kind'>) => void;
  replyFor: (id: string) => WallReply | undefined;
  sendReply: (id: string, reply: Omit<WallReply, 'at'>) => void;
  /** Whether the poster found the part, and which answer helped (if they marked one). Only the poster marks it. */
  statusFor: (id: string) => { found: boolean; bestId?: string };
  markFound: (id: string, bestId?: string) => void;
  reopen: (id: string) => void;
  /** Followed posts found since the owner last opened the following tab, and the count of answers on their own posts when they last opened "mine". */
  newlyFound: string[];
  seenFollowing: () => void;
  mineSeen: number;
  seeMine: (answers: number) => void;
  /** When the owner last said they are still looking for their own post's part, and saying so now. */
  stillAt: (id: string) => number | undefined;
  keepLooking: (id: string) => void;
};

/** Simulated until the backend: how long after the owner follows someone's open post its poster marks it found. */
const FOLLOWED_FOUND_MS = 30000;

const WallContext = createContext<WallState | null>(null);

export const WallProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [shared, setShared] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, WallComment[]>>({});
  const [replies, setReplies] = useState<Record<string, WallReply>>({});
  // The posts the poster has marked found (null: reopened, so the seed's own mark no longer counts).
  const [foundMarks, setFoundMarks] = useState<Record<string, { bestId?: string } | null>>({});

  const { notify } = useNotice();
  const [newlyFound, setNewlyFound] = useState<string[]>([]);
  const [mineSeen, setMineSeen] = useState(0);
  const seenFollowing = useCallback(() => setNewlyFound((n) => (n.length ? [] : n)), []);
  const seeMine = useCallback((answers: number) => setMineSeen(answers), []);

  // Followers are told when a part they follow is found. Until the backend, the poster of a followed post finds it a while later;
  // a post unfollowed in the meantime says nothing.
  const followed = useRef(new Set<string>());
  followed.current = new Set([...Object.keys(liked).filter((id) => liked[id]), ...Object.keys(saved).filter((id) => saved[id]), ...Object.keys(comments).filter((id) => comments[id]?.length), ...Object.keys(replies)]);
  const marks = useRef(foundMarks);
  marks.current = foundMarks;
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  useEffect(() => {
    for (const post of SEED) {
      const id = post.id;
      if (!followed.current.has(id) || timers.current[id] || SEED_FOUND[id]) continue;
      timers.current[id] = setTimeout(() => {
        if (!followed.current.has(id)) {
          delete timers.current[id];
          return;
        }
        if (marks.current[id]) return;
        setFoundMarks((m) => ({ ...m, [id]: {} }));
        setNewlyFound((n) => [...n, id]);
        notify({ icon: '✓', title: 'ඔබ අනුගමනය කළ කොටස හමුවුණා', body: `${post.part} · ${post.author}`, tone: 'success' });
      }, FOLLOWED_FOUND_MS);
    }
  }, [liked, saved, comments, replies, notify]);
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);

  const [still, setStill] = useState<Record<string, number>>({});
  const keepLooking = useCallback((id: string) => setStill((m) => ({ ...m, [id]: Date.now() })), []);

  const toggleLike = useCallback((id: string) => setLiked((l) => ({ ...l, [id]: !l[id] })), []);
  const markShared = useCallback((id: string) => setShared((m) => ({ ...m, [id]: Date.now() })), []);
  const toggleSave = useCallback((id: string) => setSaved((m) => ({ ...m, [id]: !m[id] })), []);
  const addComment = useCallback(
    (id: string, text: string, extra?: Pick<WallComment, 'author' | 'role' | 'kind'>) =>
      setComments((c) => ({ ...c, [id]: [...(c[id] ?? []), { id: `${id}-${Date.now()}`, text, at: Date.now(), ...extra, author: extra?.author ?? 'ඔබ' }] })),
    []
  );
  const markFound = useCallback((id: string, bestId?: string) => setFoundMarks((m) => ({ ...m, [id]: { bestId } })), []);
  const reopen = useCallback((id: string) => setFoundMarks((m) => ({ ...m, [id]: null })), []);
  const sendReply = useCallback((id: string, reply: Omit<WallReply, 'at'>) => setReplies((r) => ({ ...r, [id]: { ...reply, at: Date.now() } })), []);

  const value = useMemo<WallState>(
    () => ({
      posts: SEED,
      likes: (id, base) => ({ count: base + (liked[id] ? 1 : 0), liked: !!liked[id] }),
      toggleLike,
      isSaved: (id) => !!saved[id],
      toggleSave,
      markShared,
      record: () => ({
        liked: Object.keys(liked).filter((id) => liked[id]),
        commented: Object.keys(comments).filter((id) => comments[id]?.length),
        shared: Object.keys(shared),
        messaged: Object.keys(replies),
        saved: Object.keys(saved).filter((id) => saved[id]),
        sharedAt: shared,
      }),
      commentsFor: (id) => [...(BASE_COMMENTS[id] ?? []), ...(comments[id] ?? [])],
      addComment,
      replyFor: (id) => replies[id],
      sendReply,
      statusFor: (id) => {
        const mark = id in foundMarks ? foundMarks[id] : SEED_FOUND[id];
        return mark ? { found: true, bestId: mark.bestId } : { found: false };
      },
      markFound,
      reopen,
      newlyFound,
      seenFollowing,
      mineSeen,
      seeMine,
      stillAt: (id) => still[id],
      keepLooking,
    }),
    [liked, saved, shared, comments, replies, foundMarks, toggleLike, toggleSave, markShared, addComment, sendReply, markFound, reopen, newlyFound, seenFollowing, mineSeen, seeMine, still, keepLooking]
  );
  return <WallContext.Provider value={value}>{children}</WallContext.Provider>;
};

export const useWall = () => {
  const ctx = useContext(WallContext);
  if (!ctx) throw new Error('useWall must be used inside WallProvider');
  return ctx;
};
