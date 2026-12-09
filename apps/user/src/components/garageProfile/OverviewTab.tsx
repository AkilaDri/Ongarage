import React from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton, businessKindOfGarage, Colors, directionsUrl, FONTS, GoogleMap, LevelBadge, LEVELS, type Garage } from '@ongarage/shared';
import { styles } from './styles';
import { avatarColor, initialsOf, offerEnds, REVIEW_CARD_W } from './helpers';
import { MakeLogoStrip } from '../MakeLogo';
import { BusinessBlock } from '../BusinessBlock';
import { BookedTag } from '../BookedTag';
import { EmptyPage } from '../EmptyPage';
import { RatingSummary, ReviewCard, ReviewsSection } from '../ReviewCard';
import { openShopFor } from '../../utils/martBridge';
import type { GarageOffer, garageProfileContent as GPC } from '../../constants/garageProfile';

export type Content = ReturnType<typeof GPC>;
export type Tab = 'overview' | 'info' | 'media' | 'reviews';

export const OverviewTab: React.FC<{ g: Garage; content: Content; level?: (typeof LEVELS)[number]; open: boolean; todayHours: string | null; closesAt?: string; bestOfferId?: string; totalJobs: number; focusCat?: { name: string }; tagRows: { id: string; name: string; isNew: boolean }[][]; setTab: (t: Tab) => void; setOfferOpen: (o: GarageOffer) => void; setScrollTarget: React.Dispatch<React.SetStateAction<{ y: number; key: number }>>; mapY: React.MutableRefObject<number>; wantHours: React.MutableRefObject<boolean>; userCoords: Garage['coords']; openOutside: (url: string, fail: string) => void }> = ({ g, content, level, open, todayHours, closesAt, bestOfferId, totalJobs, focusCat, tagRows, setTab, setOfferOpen, setScrollTarget, mapY, wantHours, userCoords, openOutside }) => (
  <>
      <View style={styles.gmList}>
          {/* ⌄ = a jump further down this page; › = more detail in another tab; the outlined verb = leaves the app (the phone's own mail app). */}
          <Pressable style={styles.gmRow} onPress={() => setScrollTarget((t) => ({ y: 250 + 4 + mapY.current - 12, key: t.key + 1 }))} accessibilityLabel="Address: show on the map below">
            <Text style={styles.gmIcon}>📍</Text>
            <View style={styles.flex1}><Text style={styles.gmText}>{g.address || g.name}</Text></View>
            <Text style={styles.gmChevron}>⌄</Text>
          </Pressable>
          <Pressable style={styles.gmRow} onPress={() => { wantHours.current = true; setTab('info'); }} accessibilityLabel="Hours: see all opening hours">
            <Text style={styles.gmIcon}>🕗</Text>
            <View style={styles.flex1}>
              <Text style={styles.gmText}>
                {todayHours ? (
                  <>
                    <Text style={open ? styles.placeOpen : styles.placeClosed}>{open ? 'දැන් විවෘතයි' : 'දැන් වසා ඇත'}</Text>
                    {open && closesAt ? ` · ${closesAt} දක්වා` : ` · අද ${todayHours}`}
                  </>
                ) : (
                  'අද වසා ඇත'
                )}
              </Text>
            </View>
            <Text style={styles.gmChevron}>›</Text>
          </Pressable>
          <Pressable style={styles.gmRow} onPress={() => openOutside(`mailto:${content.contact.email}`, 'ඊමේල් යෙදුමක් විවෘත කළ නොහැක')} accessibilityLabel="Write an email">
            <Text style={styles.gmIcon}>✉️</Text>
            <View style={styles.flex1}><Text style={styles.gmText} numberOfLines={1}>{content.contact.email}</Text></View>
            <View style={styles.gmPill}>
              <Text style={styles.gmPillText}>ලියන්න</Text>
            </View>
          </Pressable>
      </View>
      {content.offers.length > 0 && <Text style={styles.sectionTitle}>🎁 දැනට ඇති දීමනා</Text>}
      {content.offers.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
        {content.offers.map((o) => (
          <Pressable key={o.id} style={styles.offerCard} onPress={() => setOfferOpen(o)} accessibilityRole="button" accessibilityLabel={`Offer ${o.title}`}>
            <Text style={styles.offerCardIcon}>{o.icon}</Text>
            <Text style={styles.offerCardTitle} numberOfLines={2}>
              {o.title}
            </Text>
            <Text style={styles.offerCardDetail} numberOfLines={2}>
              {o.daysLeft !== null ? offerEnds(o.daysLeft) : o.detail}
            </Text>
            <Text style={styles.offerCardMore}>විස්තර ›</Text>
            {content.offers.length > 1 && o.id === bestOfferId && (
              <View style={styles.offerBest}>
                <Text style={styles.offerBestText}>හොඳම</Text>
              </View>
            )}
          </Pressable>
        ))}
      </ScrollView>}

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitleBare}>🛠️ ලබාදෙන සේවා{focusCat ? ` · ${focusCat.name}` : ''}</Text>
        <View style={styles.jobsPill}>
          <Text style={styles.jobsPillText}>✓ රැකියා {totalJobs}</Text>
        </View>
      </View>
      {/* The services as tags (a tint of the category's colour, no icon, no box) in four rows that scroll sideways together. */}
      {/* Two scrollers, each with two rows: the top pair and the bottom pair can be dragged sideways separately. */}
      <View style={styles.serviceTagGrid}>
        {[tagRows.slice(0, Math.ceil(tagRows.length / 2)), tagRows.slice(Math.ceil(tagRows.length / 2))]
          .filter((group) => group.length > 0)
          .map((group, g) => (
            <ScrollView key={g} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.serviceTagRows}>
              <View style={styles.serviceTagGrid}>
                {group.map((row, r) => (
                  <View key={r} style={styles.serviceTagRow}>
                    {row.map((sv) => (
                      <View key={sv.id} style={styles.serviceTag} accessibilityLabel={`Service ${sv.name}`}>
                        <Text style={styles.serviceTagText}>{sv.name}</Text>
                        {sv.isNew && (
                          <View style={styles.newBadge}>
                            <Text style={styles.newBadgeText}>අලුත්</Text>
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            </ScrollView>
          ))}
      </View>

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitleBare}>⚡ ගරාජය පළ කළ Gigs</Text>
        <Text style={styles.sub}>{content.gigs.length} පැකේජ</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
        {content.gigs.map((gg) => (
          <View key={gg.id} style={styles.gig} accessibilityLabel={`Gig ${gg.title}`}>
            <Image source={gg.image} style={styles.gigImg} resizeMode="cover" />
            <View style={styles.gigBody}>
              <Text style={styles.gigPrice}>LKR {gg.price.toLocaleString()}</Text>
              <Text style={styles.gigTitle} numberOfLines={2}>
                {gg.title}
              </Text>
              <Text style={styles.sub} numberOfLines={2}>
                {gg.detail}
              </Text>
              <View style={styles.gigMeta}>
                <Text style={styles.gigMetaText}>⏱️ පැය {gg.hours}</Text>
                <Text style={styles.gigMetaText}>★ {gg.rating.toFixed(1)} ({gg.orders})</Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>



      {/* A few of the reviews, at the foot of the overview: a touch on one goes to the main reviews tab. */}
      {!!g.recentReviews?.length && (
        <>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitleBare}>⭐ සමාලෝචන</Text>
            <Pressable onPress={() => setTab('reviews')} hitSlop={8} accessibilityLabel="See all reviews">
              <Text style={styles.seeAll}>සියල්ල ›</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={REVIEW_CARD_W + 10} decelerationRate="fast" contentContainerStyle={styles.reviewRail}>
          {g.recentReviews.slice(0, 5).map((r) => (
            <Pressable key={r.id} style={styles.reviewSlot} onPress={() => setTab('reviews')} accessibilityLabel={`Reviews: ${r.customer}`}>
              <View pointerEvents="none">
                <ReviewCard review={{ id: r.id, name: r.customer, rating: r.rating, at: r.at, text: r.text, meta: '✓ කේතයෙන් අවසන් කළ රැකියාවක්', reply: r.reply ? { by: g.name, text: r.reply.text, at: r.reply.at } : undefined }} />
              </View>
            </Pressable>
          ))}
          </ScrollView>
        </>
      )}

      <Text style={styles.sectionTitle}>📍 ගරාජය ඇති ස්ථානය</Text>
      <View style={styles.mapCard} onLayout={(e) => { mapY.current = e.nativeEvent.layout.y; }}>
        <View style={styles.mapBox}>
          <GoogleMap
            style={StyleSheet.absoluteFill}
            center={g.coords}
            zoom={15}
            renderOverlay={(project) => {
              const pt = project(g.coords);
              return pt ? (
                <View style={[styles.mapPin, { left: pt.x, top: pt.y }]} pointerEvents="none">
                  <Text style={styles.mapPinEmoji}>📍</Text>
                </View>
              ) : null;
            }}
          />
          {/* A touch on the small map opens the real map with the way there. */}
          <Pressable style={StyleSheet.absoluteFill} onPress={() => Linking.openURL(directionsUrl(g.coords, userCoords))} accessibilityRole="button" accessibilityLabel="Open the map" />
        </View>
        <View style={styles.mapFooter}>
          <View style={styles.flex1}>
            <Text style={styles.serviceName} numberOfLines={1}>
              {g.address || g.name}
            </Text>
            <Text style={styles.sub}>ඔබගෙන් {g.distance} km</Text>
          </View>
          <Pressable style={styles.dirBtn} onPress={() => Linking.openURL(directionsUrl(g.coords, userCoords))} accessibilityLabel="Directions to the garage">
            <Text style={styles.dirBtnText}>🗺️ දිශාවන්</Text>
          </Pressable>
        </View>
      </View>

      {level && (
        <View style={styles.box}>
          <LevelBadge level={level.id} />
          <Text style={styles.sub}>{level.note} · OnGarage මට්ටම් තීරණය වන්නේ අවසන් කළ රැකියා, ශ්‍රේණිය සහ ගැටලු අනුපාතය අනුවය.</Text>
        </View>
      )}
  </>
);
