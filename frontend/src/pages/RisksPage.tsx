import { PageHeader } from '../components/PageHeader';
import { Priorities } from '../components/Priorities';
import { ParcelTable } from '../components/ParcelTable';
import type { Campaign } from '../data';
import type { SelectParcel } from '../types';
import { RiskHistory } from '../components/RiskHistory';

export function RisksPage({ year, select }: { year: Campaign; select: SelectParcel }) {
  return <><PageHeader title="Risques" subtitle="Identifiez les parcelles à surveiller sur le terrain."/>
    <RiskHistory/>
    <Priorities year={year} select={select}/><ParcelTable year={year} page="risks" select={select}/>
  </>;
}
