import { state, statusLabels, type Campaign, type Parcel } from '../data';

export function Badge({ parcel, year }: { parcel: Parcel; year: Campaign }) {
  const tone = state(parcel, year);
  return <span className={`badge ${tone}`}><i/>{statusLabels[tone]}</span>;
}
