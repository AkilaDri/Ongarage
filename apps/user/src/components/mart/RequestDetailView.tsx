import React, { useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActionButton, ago, hoursText, requestHours, cartLeftMin, Colors, directionsUrl, FONTS, getAi, getThemeMode, GoogleMap, martShop, money, partCategoryOfBrief, PhotoStrip, ringKm, SEARCH_RINGS, shopCoverage, SUGGEST_MIN_CONFIDENCE, themedStyles, VoiceNotePlayer, zoomToFit, type ShopCoverage } from '@ongarage/shared';
import { useMart, type MartEnquiry } from '../../context/MartContext';
import { useUserLocation } from '../../context/LocationContext';
import { useVehicles } from '../../context/VehiclesContext';
import { countdown } from '../../utils/format';
import { CountLabel, DetailFrame, RowsToggle, SubjectCard, TimeChip, TimeRow, useDetailFade } from '../DetailFrame';
import { Sheet } from '../Sheet';
import { TxnTag } from '../TxnTag';
import { CartPanel } from './CartSheet';
import type { EnquiryPrefill } from './EnquirySheet';
import { PartCategoryIcon } from './PartCategoryGrid';
import { ReachPanel } from './ReachPanel';
import { hasIt, kmText, OfferRow, requestStyles, rowTerms, timeLeft } from './SingleRequestCard';
import { martInk, martSwap } from '../../utils/martInk';
import { ProfileName } from '../ProfileName';

const MAP_H = 150;
const rowsOf = (items: MartEnquiry[]) => [...items].sort((a, b) => (a.enquiry.batchIndex ?? 0) - (b.enquiry.batchIndex ?? 0));

/**
 * Everything about one of the owner's part requests, as the job's details are laid out: what was asked and for which vehicle, how long is left, what the shops answered
 * (the ones that have it, to choose from, cheapest first), where they are, what the owner sent and where the request went. Opens by a request's card and follows it live.
 */
export const RequestDetailView: React.FC<{
  /** The request (or basket) shown: its batch id, or its own id. */
  requestKey: string | null;
  onClose: () => void;
  onOpenShop: (shopId: string) => void;
  onEdit: (prefill: EnquiryPrefill) => void;
  onResent: (wallOnly: boolean) => void;
}> = ({ requestKey, onClose, onOpenShop, onEdit, onResent }) => {
  const { enquiries, offers, cart, addToCart, removeFromCart, cancelEnquiry, postToWall, searchWithin, createEnquiry, createBatch } = useMart();
  const { vehicles } = useVehicles();
  const user = useUserLocation();
  const live = requestKey ? rowsOf(enquiries.filter((m) => (m.enquiry.batchId ?? m.enquiry.id) === requestKey)) : [];
  // The last request shown stays on screen while the view fades out.
  const [last, setLast] = useState<MartEnquiry[]>([]);
  if (live.length && live !== last && live.map((m) => m.enquiry.id + m.enquiry.status).join() !== last.map((m) => m.enquiry.id + m.enquiry.status).join()) setLast(live);
  const items = live.length ? live : last;
  const { mounted, fade } = useDetailFade(requestKey && live.length ? requestKey : null);
  const [now] = useState(Date.now);
  const [tick, setTick] = useState(0);
  React.useEffect(() => {
    if (!mounted) return;
    const t = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [mounted]);
  const [cartOpen, setCartOpen] = useState(false);
  const [rowsView, setRowsView] = useState(false);
  const [rangeOpen, setRangeOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [wallText, setWallText] = useState('');
  const [wallError, setWallError] = useState<string | null>(null);

  // A request that was sent again (or whose parts left for Orders) is gone from the list: the view closes.
  React.useEffect(() => {
    if (requestKey && live.length === 0 && last.length > 0) onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live.length, requestKey]);

  if (!mounted || items.length === 0) return null;
  void tick;
  const t = Date.now();
  const many = items.length > 1;
  const first = items[0].enquiry;
  const brief = first.briefs[0];
  const vehicle = brief.vehicle;
  const ids = items.map((m) => m.enquiry.id);
  const mine = offers.filter((o) => ids.includes(o.enquiryId));
  const openItems = items.filter((m) => m.enquiry.status === 'open' && m.enquiry.quoteUntil > t);
  const openIds = openItems.map((m) => m.enquiry.id);
  const taken = items.filter((m) => m.enquiry.status === 'reserved' || m.enquiry.status === 'bought');
  const isOpen = openItems.length > 0;
  const covers = shopCoverage(openIds, mine).filter((c) => c.have.length > 0);
  const offerAt = (shop: string, id: string) => mine.find((o) => o.shop.id === shop && o.enquiryId === id && hasIt(o))!;
  const shopOf = (c: ShopCoverage) => offerAt(c.shopId, c.have[0]).shop;
  const priced = (c: ShopCoverage) => (c.total ? c.total : Number.MAX_SAFE_INTEGER);
  const listed = [...covers].sort((a, b) => b.have.length - a.have.length || priced(a) - priced(b));
  const most = Math.max(0, ...covers.map((c) => c.have.length));
  const comparable = covers.filter((c) => c.have.length === most && !c.unpriced);
  const lowest = comparable.length > 1 ? [...comparable].sort((a, b) => a.total - b.total)[0].shopId : undefined;
  const myCart = cart.filter((l) => ids.includes(l.enquiryId));
  const cartTotal = myCart.reduce((s, l) => s + (mine.find((o) => o.id === l.offerId)?.total ?? 0), 0);
  const asked = [...new Set(items.flatMap((m) => m.askedShopIds))];
  const answeredIds = new Set(mine.map((o) => o.shop.id));
  const haveIds = new Set(covers.map((c) => c.shopId));
  // Where each asked shop stands, as numbers and words (not colour alone).
  const looking = asked.filter((id) => mine.some((o) => o.shop.id === id && o.reply === 'check') && !haveIds.has(id)).length;
  const waiting = asked.filter((id) => !answeredIds.has(id)).length;
  const none = asked.filter((id) => answeredIds.has(id) && !haveIds.has(id) && !mine.some((o) => o.shop.id === id && o.reply === 'check')).length;
  const left = Math.min(...(isOpen ? openItems : items).map((m) => m.enquiry.quoteUntil)) - t;
  const ended = !isOpen && taken.length === 0;
  const status = items.every((m) => m.enquiry.status === 'cancelled') ? 'අවලංගු කළා' : 'කල් ඉකුත් විය';
  const validHours = requestHours(first.createdAt, first.quoteUntil);
  const valid = validHours / 24;
  const ring = SEARCH_RINGS.find((r) => r.ring === first.ring);
  const category = partCategoryOfBrief(brief);
  const kindLabel = (b: typeof brief) => (b.partType === 'GarageChoice' ? 'ඕනෑම වර්ගයක්' : b.partType);
  const onlyShop = items[items.length - 1].onlyShopIds;
  const audience = onlyShop?.length ? martShop(onlyShop[0])?.name ?? 'තෝරාගත් වෙළඳසැල' : first.audience === 'wall' ? 'On Feed එක' : first.audience === 'both' ? `${ring?.label ?? ''} සහ On Feed එක` : ring?.label ?? '';
  const photos = items.flatMap((m) => m.enquiry.briefs[0].photos ?? []);
  const voices = items.flatMap((m) => m.enquiry.briefs[0].voiceNotes ?? []);
  const currentKm: number | 'all' = first.radiusKm ?? (ringKm(first.ring) === Infinity ? 'all' : ringKm(first.ring));
  const wide = currentKm === 'all' || currentKm >= 100;
  const unfound = openItems.filter((m) => !m.searching && !mine.some((o) => o.enquiryId === m.enquiry.id && (hasIt(o) || o.reply === 'check')));
  const wallable = wide ? unfound.filter((m) => m.enquiry.audience === 'shops') : [];
  const ranged = openItems.filter((m) => m.enquiry.audience !== 'wall' && !m.onlyShopIds?.length);
  const range: Record<string, 'good' | 'bad' | 'look' | 'wait'> = {};
  for (const id of asked) {
    const o = mine.filter((x) => x.shop.id === id);
    range[id] = !o.length ? 'wait' : o.some(hasIt) ? 'good' : o.some((x) => x.reply === 'check') ? 'look' : 'bad';
  }

  const edit = () => {
    const briefs = items.map((m) => m.enquiry.briefs[0]);
    const lastItem = items[items.length - 1];
    onClose();
    onEdit({
      brief: briefs[briefs.length - 1],
      more: briefs.slice(0, -1),
      batchTitle: first.batchTitle,
      vehicleId: vehicles.find((v) => v.plate === vehicle.plate)?.id,
      audience: lastItem.enquiry.audience,
      ring: first.ring,
      days: valid,
      onlyShopIds: lastItem.onlyShopIds,
      shopName: lastItem.onlyShopIds?.length ? martShop(lastItem.onlyShopIds[0])?.name : undefined,
      jobRef: many ? undefined : first.jobRef,
      replaces: many ? ids : ids[0],
    });
  };
  const sendAgain = () => {
    onClose();
    if (many) {
      createBatch(
        items.map((m) => {
          const { id: _id, ...b } = m.enquiry.briefs[0];
          return { brief: b, audience: m.enquiry.audience, ring: m.enquiry.ring, onlyShopIds: m.onlyShopIds, validDays: valid, jobRef: m.enquiry.jobRef, replaces: ids };
        }),
        first.batchTitle,
      );
    } else {
      const { id: _id, ...b } = brief;
      createEnquiry({ brief: b, audience: first.audience, ring: first.ring, onlyShopIds: items[0].onlyShopIds, validDays: valid, jobRef: first.jobRef, replaces: ids[0] });
    }
    onResent(items.every((m) => m.enquiry.audience === 'wall'));
  };
  const post = async (m: MartEnquiry) => {
    if (wallText.trim()) {
      const off = await getAi().checkOffPlatform(wallText);
      if (off.confidence >= SUGGEST_MIN_CONFIDENCE && off.value.flagged) {
        setWallError('දුරකථන අංක, ගෙවීම් හෝ වෙනත් යෙදුම් පණිවිඩ එක් නොකරන්න.');
        return;
      }
    }
    setWallError(null);
    setWallText('');
    postToWall(m.enquiry.id, wallText);
  };

  const shopRow = (c: ShopCoverage) => {
    const shop = shopOf(c);
    const own = c.have.map((id) => offerAt(c.shopId, id));
    const ownIds = own.map((o) => o.id);
    const added = ownIds.every((id) => myCart.some((l) => l.offerId === id));
    const unfit = own.filter((o) => !o.fitmentConfirmed).length;
    const referred = items.some((m) => m.enquiry.jobRef?.recommendedShopIds.includes(c.shopId));
    const warn = [unfit ? (many ? `ගැළපීම තහවුරු නැති කොටස් ${unfit}` : 'ගැළපීම තහවුරු නැත') : '', referred ? '🤝 ගරාජ් නිර්දේශයකි' : ''].filter(Boolean).join(' · ');
    return (
      <OfferRow
        key={c.shopId}
        name={c.shopName}
        sub={`★ ${shop.rating.toFixed(1)} · ${kmText(shop.distanceKm)} km${many ? ` · ඇත ${c.have.length}/${openIds.length}` : ` · ${own[0].partType}`}`}
        terms={rowTerms(own)}
        warn={warn}
        price={c.total ? `${money(c.total)}${c.unpriced ? ' +' : ''}` : 'කවුන්ටරයේදී'}
        action={many ? `＋ කොටස් ${c.have.length}` : '＋ Cart'}
        added={added}
        lowest={lowest === c.shopId}
        onDetails={() => onOpenShop(c.shopId)}
        onToggle={isOpen ? () => (added ? c.have.forEach(removeFromCart) : addToCart(ownIds, { silent: true })) : undefined}
        a11y={`Detail cart ${c.shopName}`}
      />
    );
  };

  // A shop's answer as a full card, laid out as a bid on the job's details: who, the price, what the part is, then the one action. The rows view folds these to one line each.
  const shopCard = (c: ShopCoverage) => {
    const shop = shopOf(c);
    const own = c.have.map((id) => offerAt(c.shopId, id));
    const ownIds = own.map((o) => o.id);
    const added = ownIds.every((id) => myCart.some((l) => l.offerId === id));
    const unfit = own.filter((o) => !o.fitmentConfirmed).length;
    const isLowest = lowest === c.shopId;
    const first = own[0];
    return (
      <View key={c.shopId} style={[requestStyles.offer, isLowest && requestStyles.offerLowest]} accessibilityLabel={`Offer card ${c.shopName}`}>
        <Pressable style={requestStyles.who} onPress={() => onOpenShop(c.shopId)} accessibilityRole="button" accessibilityLabel={`Offer from ${c.shopName}`}>
          <View style={requestStyles.avatar}>
            <Text style={requestStyles.avatarText}>{c.shopName.charAt(0)}</Text>
          </View>
          <View style={requestStyles.flex1}>
            <ProfileName shop={c.shopName}  style={requestStyles.shopName} numberOfLines={2}>{c.shopName}</ProfileName>
            <Text style={requestStyles.rating} numberOfLines={1}>
              <Text style={requestStyles.stars}>{'★'.repeat(Math.round(shop.rating))}{'☆'.repeat(5 - Math.round(shop.rating))}</Text> {shop.rating.toFixed(1)}
            </Text>
          </View>
        </Pressable>
        <View style={requestStyles.pad}>
          <View style={requestStyles.priceBox}>
            <View style={requestStyles.priceRow}>
              <Text style={requestStyles.priceLabel}>{many ? `කොටස් ${c.have.length}/${openIds.length}` : 'මිල'}</Text>
              {c.total ? <Text style={requestStyles.price}>{money(c.total)}{c.unpriced ? ' +' : ''}</Text> : <Text style={requestStyles.priceAsk}>කවුන්ටරයේදී</Text>}
            </View>
          </View>
          {!many && !!first && (
            <Text style={requestStyles.facts}>
              {first.partType}{first.brand ? ` · ${first.brand}` : ''}{isLowest ? ' · 💰 අඩුම මිල' : ''}
            </Text>
          )}
          {many && isLowest && <Text style={requestStyles.facts}>💰 අඩුම මිල</Text>}
          {!many && !!first && (
            <Text style={requestStyles.facts}>
              🛡️ {first.warrantyMonths ? `මාස ${first.warrantyMonths} වගකීම` : 'වගකීමක් නැත'} · ⏱️ මිනි. {first.readyInMin}
            </Text>
          )}
          {unfit > 0 && <Text style={requestStyles.warn}>{many ? `ගැළපීම තහවුරු නැති කොටස් ${unfit}` : 'ගැළපීම තහවුරු නැත'}</Text>}
          <Text style={requestStyles.muted}>📍 {kmText(shop.distanceKm)} km</Text>
        </View>
        <View style={requestStyles.actions}>
          <Pressable style={requestStyles.linkAction} onPress={() => onOpenShop(c.shopId)} accessibilityLabel={`Shop ${c.shopName}`}>
            <Text style={requestStyles.linkActionText}>🏪 වෙළඳසැල</Text>
          </Pressable>
          {isOpen && (
            <Pressable
              style={[requestStyles.action, requestStyles.actionMain, requestStyles.acceptOnly, isLowest && requestStyles.actionLowest, added && requestStyles.actionDone]}
              onPress={() => (added ? c.have.forEach(removeFromCart) : addToCart(ownIds, { silent: true }))}
              accessibilityRole="button"
              accessibilityState={{ selected: added }}
              accessibilityLabel={`Detail cart ${c.shopName}`}
            >
              <Text style={[requestStyles.actionText, requestStyles.actionMainText]} numberOfLines={1}>{added ? '✓ Cart එකේ' : 'Cart එකට දමන්න'}</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  const farthest = covers.length ? Math.max(...covers.map((c) => shopOf(c).distanceKm)) : 3;
  const footer = ended ? (
    <View style={styles.footerButtons}>
      <ActionButton label="නැවත යවන්න" icon="🔁" variant="sos" onPress={sendAgain} />
      <ActionButton label="සංස්කරණය කර යවන්න" icon="📝" variant="ghost" onPress={edit} />
    </View>
  ) : isOpen && covers.length === 0 && taken.length === 0 ? (
    <ActionButton label="සංස්කරණය කර නැවත යවන්න" icon="📝" variant="primary" onPress={edit} />
  ) : myCart.length > 0 ? (
    <Pressable style={styles.cartBar} onPress={() => setCartOpen(true)} accessibilityRole="button" accessibilityLabel="Open the cart from details">
      <View style={requestStyles.flex1}>
        <Text style={styles.cartTitle}>🛒 Cart ({myCart.length}) · {cartTotal ? money(cartTotal) : 'කවුන්ටරයේදී'}</Text>
        <Text style={styles.cartTime}>⏳ මිනි. {Math.min(...myCart.map((l) => cartLeftMin(l.addedAt, t)))} ක් ඉතිරියි</Text>
      </View>
      <Text style={styles.cartGo}>තහවුරු කරන්න ›</Text>
    </Pressable>
  ) : undefined;

  return (
    <>
      <DetailFrame fade={fade} title="ඉල්ලීම් විස්තර" onClose={onClose} footer={footer}>
        <SubjectCard
          photo={
            <View style={styles.picture}>
              <PartCategoryIcon id={category?.id ?? ''} vehicleType={vehicle.type} />
            </View>
          }
          name={many ? first.batchTitle || `කොටස් ${items.length} ක ඉල්ලීම` : `${brief.name}${brief.qty > 1 ? ` ×${brief.qty}` : ''}`}
          meta={`${ago(t - Math.min(...items.map((m) => m.enquiry.createdAt)))} පළ කළා`}
          text={many ? undefined : `වර්ගය: ${[kindLabel(brief), brief.partNo ? `කොටස් අංකය ${brief.partNo}` : '', brief.note ?? ''].filter(Boolean).join(' · ')}`}
          vehicle={{ plate: vehicle.plate, name: vehicle.name }}
          tag={<TxnTag kind="REQ" source={first.batchId ?? first.id} />}
        >
          {many &&
            items.map((m) => {
              const b = m.enquiry.briefs[0];
              const n = mine.filter((o) => o.enquiryId === m.enquiry.id && hasIt(o)).length;
              const state = m.enquiry.status === 'bought' ? '✓ මිලදී ගත්තා' : m.enquiry.status === 'reserved' ? '🔒 වෙන් කළා' : m.enquiry.status !== 'open' || m.enquiry.quoteUntil <= t ? '✕ ' + (m.enquiry.status === 'cancelled' ? 'අවලංගු' : 'කල් ඉකුත්') : n ? `✓ වෙළඳසැල් ${n}ක ළඟ ඇත` : '⏳ බලාපොරොත්තුවෙන්';
              return (
                <View key={m.enquiry.id} style={styles.partLine}>
                  <Text style={styles.partName} numberOfLines={2}>
                    {b.name}
                    {b.qty > 1 ? ` ×${b.qty}` : ''}
                  </Text>
                  <Text style={requestStyles.billSub}>{state}</Text>
                </View>
              );
            })}
        </SubjectCard>

        {isOpen ? (
          <TimeRow right={listed.length > 1 ? <RowsToggle on={rowsView} onPress={() => setRowsView((v) => !v)} what="offers" /> : undefined}>
            <TimeChip label="Time left for offers" urgent={left < 3600000} text={`⏱️ ${left >= 86400000 ? timeLeft(left) : countdown(left)} ඉතිරියි`} />
          </TimeRow>
        ) : <TimeChip label="Request ended" urgent text={taken.length ? '🔒 කොටස් වෙන් කර ඇත' : `✕ ${status}`} />}

        {isOpen && asked.length > 0 && (
          <View style={styles.counts} accessibilityLabel="Answers so far">
            <Count n={covers.length} label="ඇත" icon="✓" tone="good" />
            <Count n={none} label="නැත" icon="✕" tone="bad" />
            <Count n={looking + waiting} label="බලමින්" icon="⏳" tone="wait" />
          </View>
        )}

        {isOpen && listed.length > 0 && <CountLabel text={`වෙළඳසැල් ${listed.length}ක ළඟ ඇත · තෝරන්න`} />}
        {isOpen && listed.length === 0 && (
          <View style={styles.wait}>
            <View style={styles.dot} />
            <Text style={styles.waitText}>{asked.length ? `වෙළඳසැල් ${asked.length}කට යැව්වා. පිළිතුරු එනතෙක් රැඳී\u00a0සිටී.` : 'පිළිතුරු එනතෙක් රැඳී\u00a0සිටී.'}</Text>
          </View>
        )}
        {isOpen && listed.map(rowsView ? shopRow : shopCard)}

        {isOpen && covers.length > 0 && (
          <GoogleMap
            style={[styles.map, { height: MAP_H }]}
            center={user.coords}
            zoom={zoomToFit(farthest * 2.4, user.coords.latitude, MAP_H)}
            renderOverlay={(project) => {
              const me = project(user.coords);
              return (
                <>
                  {!!me && <View style={[styles.me, { left: me.x - 7, top: me.y - 7 }]} pointerEvents="none" />}
                  {(() => {
                    // Shops close together would hide each other's price: a pin that would sit on one already placed moves down.
                    const placed: { x: number; y: number }[] = [];
                    return covers
                      .flatMap((c) => {
                        const shop = martShop(c.shopId);
                        const p = shop && project(shop.coords);
                        return p ? [{ c, x: p.x, y: p.y }] : [];
                      })
                      .sort((a, b) => a.y - b.y)
                      .map((pin) => {
                        while (placed.some((q) => Math.abs(q.x - pin.x) < 84 && Math.abs(q.y - pin.y) < 24)) pin.y += 3;
                        placed.push({ x: pin.x, y: pin.y });
                        return (
                          <View key={pin.c.shopId} style={[styles.pinAnchor, { left: pin.x, top: pin.y }]} pointerEvents="none">
                            <View style={[styles.pricePin, lowest === pin.c.shopId && styles.pricePinBest]}>
                              <Text style={styles.pricePinText}>{pin.c.total ? money(pin.c.total) : 'කවුන්ටරයේදී'}</Text>
                            </View>
                          </View>
                        );
                      });
                  })()}
                </>
              );
            }}
          />
        )}

        {isOpen && unfound.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>නැති කොටස්{many ? ` · ${unfound.map((m) => m.enquiry.briefs[0].name).join(', ')}` : ''}</Text>
            {ranged.some((m) => m.enquiry.ring !== 'nationwide') && <ActionButton label="සෙවුම් පරාසය විශාල කරන්න" icon="🔭" variant="primary" compact onPress={() => setRangeOpen(true)} />}
            {wallable.map((m) => (
              <View key={m.enquiry.id} style={styles.wall}>
                <Text style={requestStyles.facts}>📣 {m.enquiry.briefs[0].name} On Feed එකට දමන්න</Text>
                <TextInput style={styles.input} multiline placeholder="මාදිලිය, වර්ෂය, කොටස් අංකය…" placeholderTextColor={Colors.textMuted} value={wallText} onChangeText={setWallText} maxLength={200} accessibilityLabel={`Wall description ${m.enquiry.briefs[0].name}`} />
                {!!wallError && <Text style={requestStyles.warn}>{wallError}</Text>}
                <ActionButton label="පෝස්ට් එකක් ලෙස දමන්න" icon="📣" variant="primary" compact onPress={() => void post(m)} />
              </View>
            ))}
            {unfound.length > 0 && !wide && ranged.length === 0 && <Text style={requestStyles.muted}>100 km දක්වා සෙවූ පසු On Feed එකට දැමිය හැක.</Text>}
          </View>
        )}

        <Text style={styles.heading}>ඔබ එවූ විස්තර</Text>
        <View style={styles.card}>
          {photos.length > 0 && <PhotoStrip photos={photos} height={96} />}
          {voices.map((n, i) => (
            <VoiceNotePlayer key={n.id} note={n} index={i} />
          ))}
          {photos.length === 0 && voices.length === 0 && <Text style={requestStyles.muted}>ඡායාරූප හෝ හඬ සටහන් එවා නැත</Text>}
          <View style={styles.line} />
          {!many && <Fact icon="🔩" label="කොටස් වර්ගය" value={kindLabel(brief)} />}
          <Fact icon="🏪" label="ලැබෙන්නේ" value={audience} />
          <Fact icon="⏱️" label={'ඉල්ලීම්\u00a0කාලය'} value={hoursText(validHours)} />
          {isOpen && ranged.length > 0 && (
            <Pressable style={styles.changeRange} onPress={() => setRangeOpen(true)} accessibilityRole="button" accessibilityLabel="Change the search range">
              <Text style={requestStyles.link}>📍 සෙවුම් පරාසය වෙනස් කරන්න ›</Text>
            </Pressable>
          )}
        </View>

        {isOpen && (
          <Pressable style={styles.cancel} onPress={() => setCancelling(true)} accessibilityRole="button" accessibilityLabel="Cancel enquiry">
            <Text style={styles.cancelText}>{taken.length ? 'ඉතිරි කොටස් අවලංගු කරන්න' : 'ඉල්ලීම අවලංගු කරන්න'}</Text>
          </Pressable>
        )}
      </DetailFrame>

      <Sheet visible={cartOpen} title="Cart" subtitle={many ? first.batchTitle : brief.name} onClose={() => setCartOpen(false)}>
        <CartPanel items={items} />
      </Sheet>
      <Sheet visible={rangeOpen} title="සෙවුම් පරාසය" subtitle="රවුම ඔබට ඕන තරමට වෙනස් කර සොයන්න" onClose={() => setRangeOpen(false)}>
        <ReachPanel
          coords={(ranged[0] ?? items[0]).enquiry.coords}
          status={range}
          current={currentKm}
          searchCount={unfound.filter((m) => ranged.includes(m)).length}
          onApply={(to) => {
            searchWithin(unfound.filter((m) => ranged.includes(m)).map((m) => m.enquiry.id), to);
            setRangeOpen(false);
          }}
        />
      </Sheet>
      <Sheet
        visible={cancelling}
        noClose
        title={taken.length ? 'ඉතිරි කොටස් අවලංගු කරන්නද?' : 'ඉල්ලීම අවලංගු කරන්නද?'}
        subtitle={many ? first.batchTitle : brief.name}
        onClose={() => setCancelling(false)}
        footer={
          <View style={styles.footerButtons}>
            <ActionButton
              label="ඔව්, අවලංගු කරන්න"
              icon="✕"
              variant="sos"
              onPress={() => {
                setCancelling(false);
                openIds.forEach(cancelEnquiry);
              }}
            />
            <ActionButton label="තබා ගන්න" variant="ghost" onPress={() => setCancelling(false)} />
          </View>
        }
      >
        <Text style={requestStyles.facts}>{taken.length ? 'තවම වෙන් නොකළ කොටස් අවලංගු වේ. වෙන් කළ කොටස් වෙනස් නොවේ.' : 'වෙළඳසැල්වලින් තවත් පිළිතුරු නොලැබේ.\nඉල්ලීම Expired හි තිබේ — නැවත යැවිය\u00a0හැක.'}</Text>
      </Sheet>
    </>
  );
};

const Count: React.FC<{ n: number; label: string; icon: string; tone: 'good' | 'bad' | 'wait' }> = ({ n, label, icon, tone }) => (
  <View style={[styles.count, tone === 'good' && styles.countGood, tone === 'bad' && styles.countBad]}>
    <Text style={[styles.countText, tone === 'good' && { color: Colors.successText }, tone === 'bad' && { color: Colors.errorText }]} numberOfLines={1}>
      {icon} {n} {label}
    </Text>
  </View>
);

const Fact: React.FC<{ icon: string; label: string; value: string }> = ({ icon, label, value }) => (
  <View style={styles.fact}>
    <Text style={styles.factIcon}>{icon}</Text>
    <Text style={styles.factLabel}>{label}</Text>
    <Text style={styles.factValue}>{value}</Text>
  </View>
);

const styles = themedStyles(() => {
  const dark = getThemeMode() === 'dark';
  return StyleSheet.create({
    picture: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.subtleFill },
    partLine: { gap: 2 },
    partName: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    counts: { flexDirection: 'row', gap: 8 },
    count: { flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, borderRadius: 18, backgroundColor: Colors.subtleFill },
    countGood: { backgroundColor: 'rgba(16, 185, 129, 0.14)' },
    countBad: { backgroundColor: 'rgba(239, 68, 68, 0.1)' },
    countText: { fontSize: 12.5, lineHeight: 18, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    wait: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.warning },
    waitText: { flex: 1, fontSize: 13.5, lineHeight: 21, fontFamily: FONTS.bodySemiBold, color: Colors.textMuted },
    map: { borderRadius: 22, overflow: 'hidden' },
    me: { position: 'absolute', width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: '#ffffff', backgroundColor: martSwap('#1a73e8') },
    pinAnchor: { position: 'absolute', transform: [{ translateX: '-50%' }, { translateY: '-50%' }] },
    pricePin: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: Colors.primary, borderWidth: 2, borderColor: '#fff' },
    pricePinBest: { backgroundColor: Colors.success },
    pricePinText: { fontSize: 10.5, fontWeight: '800', color: '#fff' },
    card: { gap: 10, padding: 14, borderRadius: 26, borderWidth: 1, borderColor: dark ? Colors.borderColor : '#f3f4f6', backgroundColor: Colors.bgCard, shadowColor: martInk(), shadowOffset: { width: 0, height: 10 }, shadowOpacity: dark ? 0.6 : 0.16, shadowRadius: 22, elevation: 6 },
    cardTitle: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: Colors.textMain },
    wall: { gap: 8 },
    input: { minHeight: 72, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: Colors.borderColor, backgroundColor: Colors.bgCard, color: Colors.textMain, fontSize: 14, fontFamily: FONTS.bodyRegular, textAlignVertical: 'top' },
    heading: { fontSize: 16, fontFamily: FONTS.bodyBold, color: Colors.textMain, marginTop: 12, marginBottom: 2 },
    line: { height: 1, backgroundColor: Colors.borderColor },
    fact: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 },
    factIcon: { fontSize: 14, width: 20, textAlign: 'center' },
    factLabel: { fontSize: 12, fontFamily: FONTS.bodyMedium, color: Colors.textMuted, width: 104 },
    factValue: { flex: 1, fontSize: 13, lineHeight: 20, fontFamily: FONTS.bodySemiBold, color: Colors.textMain },
    changeRange: { minHeight: 44, justifyContent: 'center' },
    cancel: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
    cancelText: { fontSize: 13, fontFamily: FONTS.bodySemiBold, color: Colors.errorText },
    footerButtons: { gap: 8 },
    cartBar: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, backgroundColor: martInk(), borderWidth: 1.5, borderColor: martSwap('#facc15') },
    cartTitle: { fontSize: 14, lineHeight: 21, fontFamily: FONTS.bodyBold, color: '#ffffff' },
    cartTime: { fontSize: 12, lineHeight: 18, fontFamily: FONTS.bodyRegular, color: '#fde68a' },
    cartGo: { fontSize: 13, fontFamily: FONTS.bodyBold, color: '#ffffff' },
  });
});
