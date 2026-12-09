import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { FilterChips, type Garage } from '@ongarage/shared';
import { EmptyPage } from '../EmptyPage';
import { GARAGE_INFO } from '../../constants/home';
import { Sheet } from '../Sheet';
import { GarageTile } from './GarageTile';

/** Every garage in a Home row (or an offer's garages), as full-width tiles. */
export const GarageListSheet: React.FC<{
  list: { title: string; garages: Garage[]; ad?: boolean; /** Offer ways of ordering the garages (the nearby list): nearest first until one is chosen. `sort` opens with one chosen. */ sortable?: boolean; sort?: 'rating' | 'response' } | null;
  onClose: () => void;
  onOpen: (g: Garage) => void;
  onSaveChange: (g: Garage, saved: boolean) => void;
  /** The empty saved list's way forward: look at garages. */
  onFind?: () => void;
}> = ({ list, onClose, onOpen, onSaveChange, onFind }) => {
  const [shown, setShown] = useState(list);
  const [sort, setSort] = useState<'rating' | 'response' | null>(null);
  useEffect(() => {
    if (list) {
      setShown(list);
      setSort(list.sort ?? null);
    }
  }, [list]);
  const l = list ?? shown;
  if (!l) return null;
  // Within the list: nearest first, or re-ordered by the chosen chip (a nearby list is already in nearest order).
  const garages = !l.sortable || !sort
    ? l.sortable ? [...l.garages].sort((a, b) => a.distance - b.distance) : l.garages
    : [...l.garages].sort((a, b) => (sort === 'rating' ? b.rating - a.rating : (GARAGE_INFO[a.id]?.replyMin ?? 99) - (GARAGE_INFO[b.id]?.replyMin ?? 99)));
  return (
    <Sheet visible={!!list} title={l.title} subtitle={l.garages.length > 0 ? `ගරාජ ${l.garages.length}` : undefined} onClose={onClose}>
      {l.sortable && (
        <View style={{ marginHorizontal: -10, marginBottom: 6 }}>
          <FilterChips pill scroll items={[{ id: 'rating', label: 'ඉහළ ශ්‍රේණිය' }, { id: 'response', label: 'ඉක්මන් පිළිතුරු' }]} value={sort} onChange={(id) => setSort(id)} />
        </View>
      )}
      {l.garages.length === 0 && <EmptyPage inline icon="❤️" title="සුරැකි ගරාජ නැත" text="ගරාජයක ♡ ඔබා එය මෙහි තබා ගන්න." link={onFind ? { label: 'ගරාජ සොයන්න ›', onPress: onFind } : undefined} />}
      {garages.map((g) => (
        <GarageTile key={g.id} garage={g} width="100%" ad={l.ad} onOpen={() => onOpen(g)} onSaveChange={(s) => onSaveChange(g, s)} />
      ))}
    </Sheet>
  );
};
