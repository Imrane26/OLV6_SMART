import { PageHeader } from '../components/PageHeader';
import { Stats } from '../components/Stats';
import { ParcelMap } from '../components/ParcelMap';
import { Priorities } from '../components/Priorities';
import { Trend } from '../components/Trend';
import { Icon } from '../icons';
import type { Campaign, Parcel } from '../data';
import type { SelectParcel } from '../types';

export function OverviewPage({ year, selected, select, setSelected, openDetail }: {
  year: Campaign; selected: Parcel | null; select: SelectParcel;
  setSelected: (parcel: Parcel | null) => void; openDetail: (parcel: Parcel) => void;
}) {
  return <>
    <PageHeader title="Observatoire des oliveraies" subtitle="Suivi spatial et temporel de la vigueur des oliviers."/>
    <Stats year={year}/>
    <div className="dashboard-grid"><ParcelMap year={year} selected={selected} select={select}/><Priorities year={year} select={select}/></div>
    {selected && <div className="selection-strip"><span>Parcelle sélectionnée <strong>{selected.id}</strong></span>
      <button className="text-button" onClick={() => openDetail(selected)}>Ouvrir la fiche <Icon name="chevron" size={15}/></button>
      <button className="icon-button" aria-label="Effacer la sélection" onClick={() => setSelected(null)}><Icon name="close" size={16}/></button>
    </div>}
    <Trend year={year} selected={selected} onSelect={setSelected}/>
  </>;
}
