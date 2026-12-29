import { PageHeader } from '../components/PageHeader';
import { InspectionWorkspace } from '../components/InspectionWorkspace';
import { LiveNotice } from '../components/LiveDashboard';
import type { LiveData } from '../liveData';

export function InspectionsPage({ data }: { data: LiveData }) {
  return <><PageHeader title="Inspections" subtitle="Planifiez les inspections et consignez les décisions agronomiques." demo={false}/>
    <LiveNotice data={data}/><InspectionWorkspace trees={data.trees} missions={data.missions}/>
  </>;
}
