import { niveauDe, parPriorite, scoreResiduel } from '../../engine/duerp/duerp';
import { getModele } from '../../engine/duerp/library';
import type { ActionPrevention, RisqueEvalue } from '../../types/duerp';
import type { EtapeProps } from './shared';

const VIDE: ActionPrevention = { label: '', pilote: '', echeance: '' };

export default function EtapeActions({ doc, update }: EtapeProps) {
  const evalues = parPriorite(doc.risques.filter((r) => r.evalue));
  const prioritaires = evalues.filter((r) => scoreResiduel(r) >= 5);
  const autres = evalues.filter((r) => scoreResiduel(r) < 5);

  const modifier = (r: RisqueEvalue, patch: Partial<ActionPrevention>) =>
    update((d) => ({ risques: d.risques.map((x) => (x.id === r.id ? { ...x, action: { ...VIDE, pilote: d.responsable, ...x.action, ...patch } } : x)) }));

  const carte = (r: RisqueEvalue) => {
    const n = niveauDe(r);
    return (
      <div key={r.id} className="du-card" style={{ marginBottom: 14, borderLeft: `6px solid ${n.color}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'start' }}>
          <div>
            <h2 style={{ fontSize: 25, margin: 0 }}>{r.danger}</h2>
            <span className="du-hint">{doc.unites.find((u) => u.id === r.uniteId)?.nom}</span>
          </div>
          <span className="du-badge" style={{ color: n.color, background: n.bg, borderColor: n.border, whiteSpace: 'nowrap' }}>{scoreResiduel(r)} · {n.label}</span>
        </div>
        <div className="du-chips" style={{ margin: '14px 0 0' }}>
          {(getModele(r.modeleId)?.actions ?? []).map((a) => (
            <button key={a} type="button" className="du-chip" aria-pressed={r.action?.label === a} onClick={() => modifier(r, { label: r.action?.label === a ? '' : a })}>{a}</button>
          ))}
        </div>
        <div className="du-row2">
          <label className="du-field">Action prévue<input className="du-input" value={r.action?.label ?? ''} placeholder="Choisissez ci-dessus ou écrivez la vôtre" onChange={(e) => modifier(r, { label: e.target.value })} /></label>
          <label className="du-field">Qui s'en occupe<input className="du-input" value={r.action?.pilote ?? ''} onChange={(e) => modifier(r, { pilote: e.target.value })} /></label>
          <label className="du-field">Pour quand<input className="du-input" type="date" value={r.action?.echeance ?? ''} onChange={(e) => modifier(r, { echeance: e.target.value })} /></label>
        </div>
      </div>
    );
  };

  return (
    <>
      <h1>Que va-t-on améliorer ?</h1>
      <p className="du-lead">Les risques les plus forts sont en haut. Une action, un nom et une date suffisent.</p>
      {evalues.length === 0 && <p className="du-alert">Évaluez d'abord vos risques à l'étape précédente.</p>}
      {evalues.length > 0 && prioritaires.length === 0 && <p className="du-alert">Tous vos risques sont à un niveau acceptable. Vous pouvez quand même prévoir des améliorations.</p>}
      {prioritaires.map(carte)}
      {autres.length > 0 && (
        <details style={{ marginTop: 20 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700, marginBottom: 14 }}>Risques déjà acceptables ({autres.length})</summary>
          {autres.map(carte)}
        </details>
      )}
    </>
  );
}
