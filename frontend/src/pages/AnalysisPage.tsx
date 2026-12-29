import { PageHeader } from '../components/PageHeader';
import { Trend } from '../components/Trend';
import { ParcelTable } from '../components/ParcelTable';
import type { Campaign, Parcel } from '../data';
import type { SelectParcel } from '../types';
import { ComparisonPanel } from '../components/ComparisonPanel';

export function AnalysisPage({ year, selected, setSelected, select }: {
  year: Campaign; selected: Parcel | null; setSelected: (parcel: Parcel | null) => void; select: SelectParcel;
}) {
  return <><PageHeader title="Analyse temporelle" subtitle="Comparez l’évolution de la végétation au fil des campagnes."/>
    <ComparisonPanel/>
    <Trend year={year} selected={selected} onSelect={setSelected}/>
    <ParcelTable year={year} page="analysis" select={select}/>
  </>;
}
