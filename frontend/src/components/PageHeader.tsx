import { Icon } from '../icons';

export function PageHeader({ title, subtitle, demo = true }: { title: string; subtitle: string; demo?: boolean }) {
  return <div className="page-title">
    <div>{demo && <div className="section-kicker"><span/> OBSERVATOIRE OLV6</div>}<h1>{title}</h1><p>{subtitle}</p></div>
    {demo && <span className="demo-label"><Icon name="layers" size={15}/> Aperçu illustratif</span>}
  </div>;
}
