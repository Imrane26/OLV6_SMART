import { PageHeader } from '../components/PageHeader';
import { ParcelMap } from '../components/ParcelMap';
import { ParcelTable } from '../components/ParcelTable';
import type { Campaign, Parcel } from '../data';
import type { SelectParcel } from '../types';
import { TreeTracking } from '../components/TreeTracking';

export function ParcelsPage({ year, selected, select }: { year: Campaign; selected: Parcel | null; select: SelectParcel }) {
  return <><PageHeader title="Parcelles" subtitle="Consultez les parcelles et leurs observations de campagne."/>
    <TreeTracking/>
    <ParcelMap year={year} selected={selected} select={select}/>
    <ParcelTable year={year} page="parcels" select={select}/>
  </>;
}
