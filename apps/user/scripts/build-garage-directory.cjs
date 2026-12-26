/**
 * Builds src/constants/garageDirectory.ts from the Sri Lanka garage list (assets/Map Data/Ongarage_Garages_SriLanka.csv).
 * Run from the repo root: node apps/user/scripts/build-garage-directory.cjs
 * The list is not on OnGarage yet: every entry is marked `registered: false` until the garage signs up and claims it.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const csvPath = path.join(root, 'assets', 'Map Data', 'Ongarage_Garages_SriLanka.csv');
const outPath = path.join(root, 'src', 'constants', 'garageDirectory.ts');

/** A small CSV reader: quoted fields may hold commas and line breaks; a UTF-8 BOM is dropped. */
const parseCsv = (text) => {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
};

const text = fs.readFileSync(csvPath, 'utf8').replace(/^﻿/, '');
const [header, ...body] = parseCsv(text);
const col = (name) => header.indexOf(name);
const C = {
  district: col('District'),
  // The list calls the column "Name" (older lists used "Garage/Workshop Name").
  name: col('Name') >= 0 ? col('Name') : col('Garage/Workshop Name'),
  type: col('Type'),
  category: col('Category'),
  address: col('Address / Locality'),
  phone: col('Phone (Tel/WhatsApp)'),
  website: col('Website'),
  lat: col('Latitude'),
  lng: col('Longitude'),
  source: col('Data Source'),
  sourceLink: col('Source Link'),
};

/** The phone column can hold two numbers joined without a separator ("+9411...+9477..."). Split them; keep the first as the main number. */
const phonesOf = (raw) => (raw || '').split(/(?=\+94)/).map((p) => p.trim()).filter(Boolean);
const q = (s) => JSON.stringify(s ?? '');

// The source list was collected by searching for "tow", "garage" and "workshop", so it also holds towers, towns, and other
// places that do not repair vehicles. They are left out here. A lookalike
// with a phone number or a vehicle word in its name is kept unless it is named below.
const TOW_LOOKALIKE = /tower|town|stowe/i;
const VEHICLE_WORD = /\b(auto\w*|motors?|tyres?|tires?|garages?|vehicles?|cars?|service|parts|wheels?|towing|repairs?)\b/i;
const NOT_A_GARAGE = new Set([
  'B19 - Electronic Workshop and Electrical + Electronic Cafe', 'Baba Batiks', 'Candid Photoworks', 'Car parking', 'Carpenter WorkShop',
  'Carpentry Workshop', 'Colombo Downtown Monkey', 'Damen Wood Carving & Workshop', 'Department of Mechanical and Manufacturing Engineering', 'DW Garage Café',
  'Dune Towers', 'Faculty Workshop', 'Gamage homesty', 'Golden Town Hotel', 'Kandy Town Inn (Dorm)', 'Garage Road', 'Garage watte', 'Gayathiri Jewels Workshop', 'Government Retired Society',
  'Lanka Tiles Showroom', 'St. Alloysius College Ground', 'Town hall car park', 'Transparency International', 'Tyre Corp. Jct.',
  'Wijasiri Parking Garage', 'Workshop Rd',
  // Workshops that do not serve the public, vehicle rental, and entries too unclear to send a customer to (owner's decision, 2026-12-26).
  'Ambulance - Garage', 'Bus Garage', 'CEB Workshop', 'KMC Workshop', 'Police Garage', 'SLTB',
  'Motorbike rental', 'Rent Motorbike', 'Rent motorbike', 'Shane tours - scooter rent',
  'Air condition/Fridge repair', 'Demo', 'Garage and Construction area', 'The Washing Machine', 'Tyre center book shop',
]);
const notAGarage = (name, phones) => NOT_A_GARAGE.has(name) || (!phones.length && TOW_LOOKALIKE.test(name) && !VEHICLE_WORD.test(name));

const removed = [];
const entries = body
  .map((r, i) => {
    const phones = phonesOf(r[C.phone]);
    const lat = Number(r[C.lat]);
    const lng = Number(r[C.lng]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    // Some map entries have no name. They are kept, named by their kind and place, so no garage in the list is lost.
    const unnamed = !r[C.name];
    const place = r[C.address] || r[C.district];
    const name = unnamed ? `${r[C.category]} · ${place}` : r[C.name];
    return { i, r, phones, lat, lng, name, unnamed };
  })
  .filter(Boolean)
  .filter((e) => {
    // Ids come from the row number, so leaving a place out does not change the others.
    if (e.unnamed || !notAGarage(e.name, e.phones)) return true;
    removed.push(e);
    return false;
  });

const lines = entries.map(({ i, r, phones, lat, lng, name, unnamed }) => {
  const type = q(C.type >= 0 ? r[C.type] : '');
  const website = r[C.website] ? `, website: ${q(r[C.website])}` : '';
  const address = r[C.address] ? `, address: ${q(r[C.address])}` : '';
  return `  { id: 'dir-${i + 1}', district: ${q(r[C.district])}, name: ${q(name)}, type: ${type}, category: ${q(r[C.category])}${address}, phones: [${phones.map(q).join(', ')}], coords: { latitude: ${lat}, longitude: ${lng} }, source: ${q(r[C.source])}${website}${unnamed ? ', unnamed: true' : ''} },`;
});

const out = `// GENERATED by apps/user/scripts/build-garage-directory.cjs from assets/Map Data/Ongarage_Garages_SriLanka.csv. Do not edit by hand.
// These garages are not on OnGarage yet (registered: false). A garage that signs up and claims its entry replaces it.

export type DirectoryGarage = {
  id: string;
  district: string;
  name: string;
  /** What kind of place it is: Garage, Tyre Service Center, General Service Center, Vehicle Modification Shop, Spare Parts Shop or Towing Service. */
  type: string;
  /** The finer category label from the source list. */
  category: string;
  address?: string;
  /** The first is the main number; a second number, when the list had one, follows. Empty when the list had none. */
  phones: string[];
  coords: { latitude: number; longitude: number };
  /** Where the entry came from (OpenStreetMap, Rainbow Pages). */
  source: string;
  website?: string;
  /** The source had no name: the name here is the kind of place and its locality. */
  unnamed?: boolean;
};

export const GARAGE_DIRECTORY: DirectoryGarage[] = [
${lines.join('\n')}
];
`;

fs.writeFileSync(outPath, out);
console.log(`Wrote ${entries.length} garages to ${path.relative(root, outPath)}; left out ${removed.length} places that are not garages`);
if (process.argv.includes('--removed')) removed.forEach((e) => console.log(`${e.i + 1}\t${e.r[C.district]}\t${e.name}`));
