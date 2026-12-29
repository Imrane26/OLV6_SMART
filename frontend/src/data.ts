// Illustrative data for the visual prototype. These are not satellite measurements.
export type Campaign = '2019' | '2020' | '2021';
export type ParcelState = 'priority' | 'watch' | 'stable';
export interface Parcel {
  id: string;
  area: number;
  values: [number, number, number];
  shape: string;
  label: [number, number];
  crop: string;
}
export const campaigns: Campaign[] = ['2021', '2020', '2019'];
export const parcels: Parcel[] = [
  { id: 'P-014', area: 12.6, values: [.72, .68, .53], shape: '405,240 665,277 610,438 347,381', label: [510, 326], crop: '25% 30%' },
  { id: 'P-032', area: 8.9, values: [.69, .65, .56], shape: '683,300 915,365 890,499 642,445', label: [778, 400], crop: '50% 43%' },
  { id: 'P-021', area: 15.4, values: [.73, .69, .62], shape: '166,339 373,390 324,562 113,490', label: [245, 449], crop: '10% 44%' },
  { id: 'P-008', area: 11.2, values: [.70, .71, .70], shape: '358,607 595,511 722,625 466,727', label: [516, 615], crop: '35% 68%' },
  { id: 'P-026', area: 9.7, values: [.66, .68, .69], shape: '942,507 1126,421 1257,517 1130,630', label: [1090, 521], crop: '72% 52%' },
  { id: 'P-041', area: 13.1, values: [.75, .73, .72], shape: '736,644 918,550 1061,650 933,802 672,754', label: [855, 691], crop: '57% 72%' }
];
export const ndvi = (parcel: Parcel, year: Campaign) => parcel.values[Number(year) - 2019];
export function state(parcel: Parcel, year: Campaign): ParcelState {
  const drop = year === '2019' ? 0 : ndvi(parcel, year === '2021' ? '2020' : '2019') - ndvi(parcel, year);
  return drop >= .1 ? 'priority' : drop >= .05 ? 'watch' : 'stable';
}
export const statusLabels: Record<ParcelState, string> = { priority: 'À inspecter', watch: 'À surveiller', stable: 'Stable' };
export const format = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
