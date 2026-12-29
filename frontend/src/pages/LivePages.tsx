import { PageHeader } from '../components/PageHeader';
import { TreeTracking } from '../components/TreeTracking';
import { ComparisonPanel } from '../components/ComparisonPanel';
import { ImageComparisonPanel } from '../components/ImageComparisonPanel';
import { RiskWorkspace } from '../components/RiskWorkspace';
import { LiveDashboard, LiveNotice, LiveTrend } from '../components/LiveDashboard';
import { GroveExplorer } from '../components/GroveExplorer';
import { TreePicker } from '../components/TreePicker';
import { SpadTrend } from '../components/SpadTrend';
import { RecentAnalyses } from '../components/RecentAnalyses';
import { FieldObservations } from '../components/FieldObservations';
import { latestObservation } from '../liveData';
import type { LiveData } from '../liveData';

type Props = { data: LiveData; year: string; selected: string; select: (id: string) => void };

export function LiveOverviewPage(props: Props) {
  return <><PageHeader demo={false} title="Observatoire des oliveraies" subtitle="Suivi spatial et temporel des observations enregistrées."/>
    <LiveDashboard {...props}/></>;
}

export function LiveParcelsPage({ openAnalysis, ...props }: Props & { openAnalysis: () => void }) {
  return <><PageHeader demo={false} title="Parcelles" subtitle="Explorez les positions et les mesures de terrain par arbre."/>
    <LiveNotice data={props.data}/>
    <GroveExplorer trees={props.data.trees} year={props.year} selected={props.selected} select={props.select}/>
    <div className="page-action-row"><button className="text-button" onClick={openAnalysis}>Ouvrir les analyses →</button></div>
    <FieldObservations trees={props.data.trees} year={props.year}/>
    <TreeTracking/>
  </>;
}

export function LiveAnalysisPage(props: Props) {
  const point = props.data.trees.find(t => t.tree_id === props.selected);
  const observation = point && latestObservation(point, props.year);
  const context = observation ? { tree: point!.tree_id, parcel: observation.parcelId } : {};
  const hasNdvi = props.data.trees.some(t => t.observations.some(o => typeof o.ndvi === 'number'));
  return <><PageHeader demo={false} title="Analyse temporelle" subtitle="Consultez les mesures et comparez les observations de deux dates."/>
    <LiveNotice data={props.data}/>
    <TreePicker trees={props.data.trees} year={props.year} selected={props.selected} select={props.select}/>
    <SpadTrend trees={props.data.trees} year={props.year} selected={props.selected}/>
    {hasNdvi && <LiveTrend trees={props.data.trees} selected={props.selected} select={props.select} year={props.year}/>}
    <ImageComparisonPanel key={'image-' + props.selected} {...context}/>
    <ComparisonPanel key={'series-' + props.selected} {...context}/>
    <RecentAnalyses jobs={props.data.analyses} year={props.year}/>
  </>;
}

export function LiveRisksPage(props: Props) {
  return <><PageHeader demo={false} title="Risques" subtitle="Consultez les scores enregistrés et évaluez les arbres à surveiller."/>
    <LiveNotice data={props.data}/>
    <RiskWorkspace trees={props.data.trees} scores={props.data.scores} year={props.year} selected={props.selected} select={props.select}/>
  </>;
}
