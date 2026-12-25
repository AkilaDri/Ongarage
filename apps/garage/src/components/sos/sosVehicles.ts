import type { ImageSourcePropType } from 'react-native';
/**
 * The vehicle groups a garage takes on SOS, one tile each. A garage that works on cars works on SUVs too, and vans and
 * buses, or lorries and trucks, go together in the same way.
 */
export type VehicleChip = {
  id: string;
  label: string;
  /** Whose photo stands for the group (a `VehicleIcon3D` type). */
  photo?: string;
  /** Its own picture, where the shared set has none. */
  image?: ImageSourcePropType;
};

export const VEHICLE_CHIPS: VehicleChip[] = [
  { id: 'car', label: 'Car | SUV', photo: 'Sedan' },
  { id: 'van', label: 'Van | Bus', photo: 'Van' },
  { id: 'lorry', label: 'Lorry | Truck', photo: 'Lorry' },
  { id: 'motorbike', label: 'Motorbike', photo: 'Motorbike' },
  { id: 'tuk', label: 'Tuk', photo: 'Three-wheeler' },
  // A drawn stand-in until there is a photo in the style of the others.
  { id: 'heavy', label: 'Heavy | Construction', image: require('../../../assets/vehicles/excavator.png') },
];

/** The group a vehicle belongs to, from the type the owner gave (Sedan, Hatchback, SUV, Van, Motorbike, …). */
export const vehicleGroup = (type: string | undefined): string => {
  const t = (type ?? '').toLowerCase();
  if (t.includes('bike')) return 'motorbike';
  if (t.includes('tuk') || t.includes('three')) return 'tuk';
  if (/construction|excavator|tractor|backhoe|crane|jcb|heavy/.test(t)) return 'heavy';
  if (/lorry|truck/.test(t)) return 'lorry';
  if (/van|bus|commercial/.test(t)) return 'van';
  return 'car';
};

// The garage profile's vehicle list is grouped differently: its bus / lorry entry covers two tiles here, and it has nothing for construction vehicles.
const FROM_PROFILE: Record<string, string[]> = { car: ['car'], van: ['van'], heavy: ['van', 'lorry'], bike: ['motorbike'], tuk: ['tuk'] };

/** The groups this garage takes on SOS; empty means every one. Until it is changed here, the profile's answer is used. */
export const sosVehiclesOf = (profile: { sosVehicleIds?: string[]; vehicleTypes?: string[] }): string[] => {
  if (profile.sosVehicleIds) return profile.sosVehicleIds;
  const served = (profile.vehicleTypes ?? []).flatMap((t) => FROM_PROFILE[t] ?? []);
  const ids = VEHICLE_CHIPS.map((c) => c.id).filter((id) => served.includes(id));
  // Everything the profile can name is ticked: take it as "all", construction vehicles included.
  return ids.length >= VEHICLE_CHIPS.length - 1 ? [] : ids;
};

/** Range choices (km) from the mock-up. */
export const RANGE_CHOICES = [3, 5, 10, 15];
