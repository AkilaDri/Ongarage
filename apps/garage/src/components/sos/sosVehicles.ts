/**
 * The vehicle groups a garage takes on SOS. A garage that works on cars works on SUVs too, and one that takes lorries
 * takes vans too, so each pair is one choice.
 */
export type VehicleChip = { id: string; label: string };

export const VEHICLE_CHIPS: VehicleChip[] = [
  { id: 'car', label: 'Car / SUV' },
  { id: 'van', label: 'Van / Lorry' },
  { id: 'motorbike', label: 'Motorbike' },
  { id: 'tuk', label: 'Tuk' },
];

/** The group a vehicle belongs to, from the type the owner gave (Sedan, Hatchback, SUV, Van, Motorbike, …). */
export const vehicleGroup = (type: string | undefined): string => {
  const t = (type ?? '').toLowerCase();
  if (t.includes('bike')) return 'motorbike';
  if (t.includes('tuk') || t.includes('three')) return 'tuk';
  if (/van|lorry|truck|commercial/.test(t)) return 'van';
  return 'car';
};

/** Range choices (km) from the mock-up. */
export const RANGE_CHOICES = [3, 5, 10, 15];
