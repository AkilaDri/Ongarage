import type { CustomerVehicle } from '../../types';

export type VehicleKindId = CustomerVehicle['type'];

/**
 * Vehicle chips from the mock-up. A chip filters requests by the vehicle kind
 * the owner's vehicle already carries. Van / Lorry and Car / SUV share one kind
 * in the data today, so each pair filters the same requests.
 */
export type VehicleChip = { id: string; label: string; kind: VehicleKindId };

export const VEHICLE_CHIPS: VehicleChip[] = [
  { id: 'car', label: 'Car', kind: 'car' },
  { id: 'van', label: 'Van', kind: 'commercial' },
  { id: 'suv', label: 'SUV', kind: 'car' },
  { id: 'motorbike', label: 'Motorbike', kind: 'bike' },
  { id: 'tuk', label: 'Tuk', kind: 'threewheeler' },
  { id: 'lorry', label: 'Lorry', kind: 'commercial' },
];

/** Range choices (km) from the mock-up. */
export const RANGE_CHOICES = [3, 5, 10, 15];
