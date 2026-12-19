import React, { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import { canonicalPartName, Colors, hoursText, MAX_BASKET_PARTS, partCategory, REQUEST_HOURS, SEARCH_RINGS, VEHICLE_TYPES, VehicleLine, type PartBrief, type PartCategoryOption, type PartType, type PartVehicle, type SearchRing, type Vehicle } from '@ongarage/shared';
import { CATEGORY_IMAGES } from '../../../constants/categoryImages';
import { MediaAttachments } from '../../MediaAttachments';
import { MART_GREEN } from '../martPalette';
import { FlowButton, RangeSlider, StepCard, Summary, Toggle, s, type SummaryRow } from './requestUi';

export type OtherCar = { type: string; make: string; model: string; year: string };
export const EMPTY_OTHER: OtherCar = { type: '', make: '', model: '', year: '' };
export const otherOk = (o: OtherCar) => o.type !== '' && o.make.trim().length > 0 && o.model.trim().length > 0 && o.year.length === 4;
export const UNKNOWN_PART = 'නම නොදන්නා කොටස';
export const RING_SHORT: Record<SearchRing, string> = { nearby: '10 km', wider: '50 km', nationwide: 'මුළු ලංකාව' };
export const TYPE_CHIPS: { id: PartType; label: string; help: string }[] = [
  { id: 'Genuine', label: 'Original', help: 'නිෂ්පාදකයාගේ මුල් කොටස පමණි.' },
  { id: 'OEM', label: 'OEM / Aftermarket', help: 'ගැලපෙන වෙනත් නිෂ්පාදකයෙකුගේ කොටස්.' },
  { id: 'Recon', label: 'Reconditioned', help: 'පරණ කොටස් අලුත්වැඩියා කළ ඒවා.' },
  { id: 'GarageChoice', label: 'ඕනෑම වර්ගයක්', help: 'වෙළඳසැල් ළඟ ඇති වර්ග සියල්ලේම මිල එවයි.' },
];
export const typeLabel = (t: PartType) => TYPE_CHIPS.find((x) => x.id === t)?.label ?? t;
export const categoryFields = (c?: PartCategoryOption) => ({ partCategoryId: c?.id, partGroupId: c?.groupId, categoryId: c?.serviceCategoryId });

/** Step 1: which vehicle: one of the jobs' vehicles, or another typed in; then what the shops get about it. */
export const VehicleStep: React.FC<{ vehicles: Vehicle[]; vehicleId: string; onChangeVehicle: (id: string) => void; other: OtherCar | null; onMine: () => void; onOther: () => void; onEditOther: (c: Partial<OtherCar>) => void; hasMine: boolean; make: string; model: string; year: string; onYear: (y: string) => void; error: boolean; vehicle?: Vehicle }> = (p) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Toggle
        value={!p.other}
        options={[
          { stays: true, label: 'මගේ වාහනය', about: 'වැඩ කරන වාහනයක් සඳහා කොටස ඉල්ලන්න.', a11y: 'Vehicle: mine' },
          { stays: false, label: 'වෙනත් වාහනයක්', about: 'ලැයිස්තුවේ නැති වාහනයක් සඳහා.', a11y: 'Vehicle: another' },
        ]}
        onChange={(mine) => (mine ? (p.hasMine ? p.onMine() : undefined) : p.onOther())}
      />
      {!p.other ? (
        <>
          <View style={s.vCard}>
            <View style={s.row}>
              <View style={s.flex1}>
                <Text style={s.vLabel}>වාහනය</Text>
                {p.vehicle && <VehicleLine vehicle={p.vehicle} textStyle={s.vTitle} />}
              </View>
              {p.vehicles.length > 1 && (
                <Pressable style={s.vBtn} onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityLabel="Change job vehicle">
                  <Text style={s.vBtnText}>වෙනස් කරන්න</Text>
                </Pressable>
              )}
            </View>
            {open && p.vehicles.map((v) => (
              <Pressable key={v.id} style={s.vPick} onPress={() => { p.onChangeVehicle(v.id); setOpen(false); }} accessibilityRole="button" accessibilityLabel={`Pick vehicle ${v.plate}`}>
                <Text style={s.strong}>{v.name} · {v.plate}</Text>
              </Pressable>
            ))}
          </View>
          <StepCard title="වෙළඳසැල්වලට යවන විස්තර" done={p.year.length === 4} optional>
            <View style={s.row}>
              <View style={s.flex1}>
                <Text style={s.help}>Brand</Text>
                <Text style={s.strong} numberOfLines={1}>{p.make}</Text>
              </View>
              <View style={s.flex1}>
                <Text style={s.help}>Model</Text>
                <Text style={s.strong} numberOfLines={1}>{p.model}</Text>
              </View>
            </View>
            <Text style={s.eyebrow}>නිෂ්පාදන වර්ෂය</Text>
            <TextInput style={s.input} value={p.year} onChangeText={(t) => p.onYear(t.replace(/[^0-9]/g, '').slice(0, 4))} placeholder="වර්ෂය · උදා: 2016" placeholderTextColor={Colors.textMuted} keyboardType="number-pad" accessibilityLabel="Vehicle year" />
            <Text style={s.help}>වර්ෂය දුන්නොත් වෙළඳසැල්වලට නිවැරදි කොටස ඉක්මනින් සොයා ගත හැක.</Text>
          </StepCard>
        </>
      ) : (
        <StepCard title="වෙනත් වාහනයේ විස්තර" done={otherOk(p.other)}>
          <Text style={s.eyebrow}>වාහන වර්ගය</Text>
          <View style={s.wrap}>
            {VEHICLE_TYPES.map((t) => {
              const on = p.other!.type === t.id;
              return (
                <Pressable key={t.id} style={[s.quick, on && s.quickOn]} onPress={() => p.onEditOther({ type: t.id })} accessibilityLabel={`Other vehicle type ${t.id}`} accessibilityState={{ selected: on }}>
                  <Text style={[s.quickText, on && s.onText]}>{t.icon} {t.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput style={s.input} value={p.other.make} onChangeText={(t) => p.onEditOther({ make: t })} placeholder="Brand · උදා: Toyota" placeholderTextColor={Colors.textMuted} accessibilityLabel="Other vehicle brand" />
          <TextInput style={s.input} value={p.other.model} onChangeText={(t) => p.onEditOther({ model: t })} placeholder="Model · උදා: Aqua" placeholderTextColor={Colors.textMuted} accessibilityLabel="Other vehicle model" />
          <TextInput style={s.input} value={p.other.year} onChangeText={(t) => p.onEditOther({ year: t.replace(/[^0-9]/g, '').slice(0, 4) })} placeholder="වර්ෂය · උදා: 2016" placeholderTextColor={Colors.textMuted} keyboardType="number-pad" accessibilityLabel="Other vehicle year" />
          {p.error && <Text style={s.error}>වාහන වර්ගය, brand, model සහ වර්ෂය දෙන්න</Text>}
        </StepCard>
      )}
    </>
  );
};

const SHOWN_FIRST = 7;
const CategoryGrid: React.FC<{ categories: PartCategoryOption[]; selectedId?: string; expanded: boolean; onExpanded: (e: boolean) => void; onSelect: (c: PartCategoryOption) => void }> = ({ categories, selectedId, expanded, onExpanded, onSelect }) => {
  const hidden = categories.findIndex((c) => c.id === selectedId) >= SHOWN_FIRST;
  const open = expanded || hidden;
  const shown = open ? categories : categories.slice(0, SHOWN_FIRST);
  const rest = categories.length - shown.length;
  return (
    <View>
      <View style={s.grid}>
        {shown.map((c) => {
          const on = c.id === selectedId;
          return (
            <Pressable key={c.id} style={s.gItem} onPress={() => onSelect(c)} accessibilityRole="button" accessibilityLabel={`Part category ${c.id}`} accessibilityState={{ selected: on }}>
              <View style={[s.gBox, on && s.gBoxOn]}>
                <Image source={CATEGORY_IMAGES[c.serviceCategoryId] ?? CATEGORY_IMAGES['1']} style={s.gArt} resizeMode="contain" />
                {on && (
                  <View style={s.gTick}>
                    <Text style={s.gTickText}>✓</Text>
                  </View>
                )}
              </View>
              <Text style={[s.gLabel, on && s.gLabelOn]} numberOfLines={2}>{c.short}</Text>
            </Pressable>
          );
        })}
        {rest > 0 && (
          <Pressable style={s.gItem} onPress={() => onExpanded(true)} accessibilityRole="button" accessibilityLabel={`Show ${rest} more part categories`}>
            <View style={s.gBox}>
              <Text style={s.gMore}>{`+${rest}`}</Text>
            </View>
            <Text style={s.gLabel}>{`තවත් ${rest}`}</Text>
          </Pressable>
        )}
      </View>
      {open && !hidden && categories.length > SHOWN_FIRST + 1 && (
        <Pressable style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 }} onPress={() => onExpanded(false)} accessibilityRole="button" accessibilityLabel="Show fewer part categories">
          <Text style={s.link}>අඩුවෙන් පෙන්වන්න ⌃</Text>
        </Pressable>
      )}
    </View>
  );
};

/** Step 2: the part: its category, its name (or a photo when the name is not known). */
export const PartStep: React.FC<{ b: PartBrief; title: string; index: number; categories: PartCategoryOption[]; expanded: boolean; onExpanded: (e: boolean) => void; set: (c: Partial<PartBrief>) => void; fieldsForName: (n: string) => object; tried: boolean; filled: boolean }> = ({ b, title, categories, expanded, onExpanded, set, fieldsForName, tried, filled }) => {
  const category = categories.find((c) => c.id === b.partCategoryId);
  const canonical = canonicalPartName(b.name);
  return (
    <StepCard title={title} done={filled}>
      <Text style={s.eyebrow}>කොටස් කාණ්ඩය</Text>
      <CategoryGrid categories={categories} selectedId={category?.id} expanded={expanded} onExpanded={onExpanded} onSelect={(c) => set({ ...categoryFields(c), name: category?.id === c.id ? b.name : '' })} />
      {!!category && category.parts.length > 0 && (
        <>
          <Text style={s.eyebrow}>{category.si}</Text>
          <View style={s.wrap}>
            {category.parts.map((n) => {
              const on = b.name === n;
              return (
                <Pressable key={n} style={[s.quick, on && s.quickOn]} onPress={() => set({ name: on ? '' : n })} accessibilityLabel={`Common part ${n}`} accessibilityState={{ selected: on }}>
                  <Text style={[s.quickText, on && s.onText]}>{n}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
      <Text style={s.eyebrow}>කොටසේ නම</Text>
      <TextInput
        style={s.input}
        value={b.name}
        onChangeText={(t) => {
          const known = canonicalPartName(t);
          set({ name: t, ...(known && partCategory(known) ? fieldsForName(known) : {}) });
        }}
        placeholder="කොටසේ නම · උදා: Brake pads"
        placeholderTextColor={Colors.textMuted}
        accessibilityLabel="Part name"
      />
      {!!canonical && canonical !== b.name && (
        <Pressable style={s.linkHit} onPress={() => set({ name: canonical, ...fieldsForName(canonical) })} accessibilityLabel={`Use ${canonical}`}>
          <Text style={s.link}>“{canonical}” ලෙස සොයන්න</Text>
        </Pressable>
      )}
      <Text style={s.eyebrow}>නම නොදන්නේ නම්</Text>
      <Text style={[s.help, { fontSize: 12.5, lineHeight: 19 }]}>පරණ කොටසේ හෝ එහි කොටස් අංකයේ ඡායාරූපයක් දැමුවොත් ගැලපෙන කොටස ඉක්මනින් හමුවේ.</Text>
      <MediaAttachments photos={b.photos ?? []} voiceNotes={b.voiceNotes ?? []} onPhotos={(photos) => set({ photos })} onVoiceNotes={(voiceNotes) => set({ voiceNotes })} />
      {tried && !filled && <Text style={s.error}>නමක්, ඡායාරූපයක් හෝ හඬ සටහනක් දෙන්න</Text>}
    </StepCard>
  );
};

/** Step 3: how the part should be: type, quantity, and (behind one link) part number and a note; more parts can be added. */
export const DetailsStep: React.FC<{ cards: PartBrief[]; ci: number; moreOpen: boolean; setMoreOpen: (v: boolean) => void; set: (c: Partial<PartBrief>) => void; onOpen: (i: number) => void; onAdd: () => void; onRemove: (i: number) => void }> = ({ cards, ci, moreOpen, setMoreOpen, set, onOpen, onAdd, onRemove }) => {
  const b = cards[ci];
  const total = cards.length;
  const kind = TYPE_CHIPS.find((k) => k.id === b.partType);
  const firstFolded = cards.findIndex((_, i) => i !== ci);
  return (
    <>
      {cards.map((c, i) =>
        i === ci ? (
          <StepCard key={`card-${i}`} number={ci + 1} active title={b.name.trim() || UNKNOWN_PART} done hint={total > 1 ? `දැන් විස්තර එක් කරන්න · කොටස ${ci + 1}/${total}` : undefined} optional>
            <Text style={s.eyebrow}>කැමති කොටස් වර්ගය</Text>
            <View style={s.wrap}>
              {TYPE_CHIPS.map((k) => {
                const on = b.partType === k.id;
                return (
                  <Pressable key={k.id} style={[s.choice, on && s.choiceOn]} onPress={() => set({ partType: k.id })} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`Type ${k.id}`}>
                    <Text style={[s.choiceText, on && s.onText]}>{k.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={s.help}>{kind?.help}</Text>
            <View style={s.row}>
              <Text style={[s.strong, s.flex1]}>ප්‍රමාණය</Text>
              <Pressable style={s.qtyBtn} onPress={() => set({ qty: Math.max(1, b.qty - 1) })} accessibilityLabel="Decrease quantity">
                <Text style={s.qtySign}>−</Text>
              </Pressable>
              <Text style={s.qty}>{b.qty}</Text>
              <Pressable style={s.qtyBtn} onPress={() => set({ qty: Math.min(20, b.qty + 1) })} accessibilityLabel="Increase quantity">
                <Text style={s.qtySign}>+</Text>
              </Pressable>
            </View>
            {moreOpen && (
              <>
                <Text style={s.eyebrow}>කොටස් අංකය (ඇත්නම්)</Text>
                <TextInput style={s.input} value={b.partNo ?? ''} onChangeText={(t) => set({ partNo: t || undefined })} placeholder="උදා: 04465-20520" placeholderTextColor={Colors.textMuted} autoCapitalize="characters" accessibilityLabel="Part number" />
                <Text style={s.eyebrow}>වෙළඳසැලට දැන ගැනීමට (විකල්ප)</Text>
                <TextInput style={s.note} value={b.note ?? ''} onChangeText={(t) => set({ note: t || undefined })} placeholder="වම් පැත්තේ, ඉදිරිපස… පැරණි කොටසේ තත්ත්වය" placeholderTextColor={Colors.textMuted} multiline accessibilityLabel="Note for the shop" />
              </>
            )}
            <View style={s.row}>
              {!moreOpen ? (
                <Pressable style={[s.linkHit, s.flex1]} onPress={() => setMoreOpen(true)} accessibilityLabel="More details">
                  <Text style={s.link}>තවත් විස්තර ›</Text>
                </Pressable>
              ) : (
                <View style={s.flex1} />
              )}
              {total > 1 && (
                <Pressable style={s.linkHit} onPress={() => onRemove(ci)} accessibilityLabel={`Remove part ${ci + 1}`}>
                  <Text style={s.help}>✕ ඉවත් කරන්න</Text>
                </Pressable>
              )}
            </View>
          </StepCard>
        ) : (
          <React.Fragment key={`card-${i}`}>
            {i === firstFolded && <Text style={s.eyebrow}>{`එකතු කළ කොටස් (${total - 1})`}</Text>}
            <Pressable style={s.fold} onPress={() => onOpen(i)} accessibilityLabel={`Open part ${i + 1}`}>
              <Text style={s.foldTick}>✓</Text>
              <View style={s.flex1}>
                <Text style={s.strong} numberOfLines={1}>{c.name.trim() || UNKNOWN_PART}</Text>
                <Text style={s.help}>{`${typeLabel(c.partType)}${c.qty > 1 ? ` · ×${c.qty}` : ''}`}</Text>
              </View>
              <Text style={s.link}>වෙනස් කරන්න</Text>
            </Pressable>
          </React.Fragment>
        )
      )}
      <FlowButton label="＋ තවත් කොටසක් එකතු කරන්න" variant="ghost" disabled={cards.length >= MAX_BASKET_PARTS} onPress={onAdd} a11y="Add another part" />
    </>
  );
};

/** Step 4: the request at a glance, with the reach (10 km by default) and how long it stays open. */
export const SummaryStep: React.FC<{ rows: SummaryRow[]; rangeShown: boolean; direct: boolean; ring: SearchRing; setRing: (r: SearchRing) => void; counts: Record<SearchRing, number>; hours: number; setHours: (h: number) => void; error: string | null }> = ({ rows, rangeShown, direct, ring, setRing, counts, hours, setHours, error }) => (
  <>
    <Summary title="ඔබේ කොටස් ඉල්ලීම" rows={rows}>
      {rangeShown && !direct && (
        <>
          <Text style={s.eyebrow}>වෙළඳසැල් කොච්චර දුරටද?</Text>
          <RangeSlider stops={SEARCH_RINGS.map((r) => ({ key: r.ring, label: RING_SHORT[r.ring], count: `${counts[r.ring]}ක්` }))} index={SEARCH_RINGS.findIndex((r) => r.ring === ring)} onChange={(i) => setRing(SEARCH_RINGS[i].ring)} />
        </>
      )}
      <View style={s.row}>
        <Text style={[s.eyebrow, s.flex1]}>ඉල්ලීම් කාලය</Text>
        <Text style={[s.strong, { fontSize: 20, lineHeight: 26, color: MART_GREEN }]}>{hoursText(hours)}</Text>
      </View>
      <RangeSlider stops={REQUEST_HOURS.map((h) => ({ key: String(h), label: hoursText(h) }))} index={Math.max(0, REQUEST_HOURS.indexOf(hours))} onChange={(i) => setHours(REQUEST_HOURS[i])} />
    </Summary>
    {!!error && <Text style={s.error}>{error}</Text>}
  </>
);
