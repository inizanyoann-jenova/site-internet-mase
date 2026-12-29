import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { GRAVITES, MESURE_LABELS, PROBABILITES, niveauDe, scoreBrut, scoreResiduel } from '../../engine/duerp/duerp';
import { getModele } from '../../engine/duerp/library';
import type { Mesure, RisqueEvalue, TypeMesure } from '../../types/duerp';
import type { EtapeProps } from './shared';

const TYPES: TypeMesure[] = ['epc', 'orga', 'epi'];

function Echelle({ titre, choix, valeur, onChange }: { titre: string; choix: string[]; valeur: number; onChange: (n: number) => void }) {
  return (
    <div role="radiogroup" aria-label={titre}>
      <p className="du-q">{titre}</p>
      <div className="du-scale">
        {choix.map((label, i) => (
          <button key={label} type="button" role="radio" aria-checked={valeur === i + 1} onClick={() => onChange(i + 1)}><b>{i + 1}</b>{label}</button>
        ))}
      </div>
    </div>
  );
}

export default function EtapeEvaluation({ doc, update, onRetour, onTermine }: EtapeProps & { onRetour: () => void; onTermine: () => void }) {
  const ordre = doc.unites.flatMap((u) => doc.risques.filter((r) => r.uniteId === u.id));
  const [courant, setCourant] = useState(() => Math.max(0, ordre.findIndex((r) => !r.evalue)));
  const [libre, setLibre] = useState('');
  const [typeLibre, setTypeLibre] = useState<TypeMesure>('orga');
  const index = Math.min(courant, ordre.length - 1);
  const risque = ordre[index];

  if (!risque) return (
    <>
      <h1>Évaluation</h1>
      <p className="du-lead">Choisissez d'abord des risques à l'étape précédente.</p>
      <footer className="du-foot"><div><button type="button" className="du-btn alt" onClick={onRetour}>Retour</button></div></footer>
    </>
  );

  const unite = doc.unites.find((u) => u.id === risque.uniteId);
  const niveau = niveauDe(risque);
  const proposees = getModele(risque.modeleId)?.mesures ?? [];
  const mesures = [...proposees, ...risque.mesures.filter((m) => !proposees.some((p) => p.label === m.label))];
  const faits = ordre.filter((r) => r.evalue).length;

  const modifier = (patch: Partial<RisqueEvalue>) =>
    update((d) => ({ risques: d.risques.map((r) => (r.id === risque.id ? { ...r, ...patch } : r)) }));
  const basculer = (m: Mesure) => modifier({
    mesures: risque.mesures.some((x) => x.label === m.label) ? risque.mesures.filter((x) => x.label !== m.label) : [...risque.mesures, m],
  });
  const aller = (i: number) => { setCourant(i); setLibre(''); window.scrollTo({ top: 0 }); };
  const valider = () => {
    modifier({ evalue: true });
    const reste = ordre.findIndex((r, i) => i > index && !r.evalue);
    const debut = ordre.findIndex((r, i) => i !== index && !r.evalue);
    if (reste >= 0) aller(reste);
    else if (debut >= 0) aller(debut);
    else onTermine();
  };
  const ajouterLibre = () => {
    const label = libre.trim();
    if (!label || mesures.some((m) => m.label === label)) return;
    modifier({ mesures: [...risque.mesures, { type: typeLibre, label }] });
    setLibre('');
  };

  return (
    <>
      <p className="du-hint" style={{ margin: '0 0 8px' }}>{faits} sur {ordre.length} risques évalués</p>
      <div className="du-dots">
        {ordre.map((r, i) => {
          const n = niveauDe(r);
          return (
            <button key={r.id} type="button" aria-current={i === index || undefined} onClick={() => aller(i)}
              aria-label={`${r.danger}, ${doc.unites.find((u) => u.id === r.uniteId)?.nom}${r.evalue ? `, ${n.label}` : ', à évaluer'}`}
              title={r.danger} style={r.evalue ? { background: n.bg, borderColor: n.color, color: n.color } : undefined}>
              {r.evalue ? scoreResiduel(r) : ''}
            </button>
          );
        })}
      </div>

      <div className="du-eval" key={risque.id}>
        <div className="du-card">
          <span className="du-hint">{unite?.nom}</span>
          <h1 style={{ fontSize: 38 }}>{risque.danger}</h1>
          <p style={{ margin: '0 0 22px', color: 'var(--soft)' }}>{risque.situation}</p>

          <Echelle titre="Sans aucune protection, quelle serait la conséquence ?" choix={GRAVITES} valeur={risque.gravite} onChange={(gravite) => modifier({ gravite })} />
          <Echelle titre="Sans aucune protection, est-ce que cela peut arriver ?" choix={PROBABILITES} valeur={risque.probabilite} onChange={(probabilite) => modifier({ probabilite })} />

          <p className="du-q">Qu'avez-vous déjà mis en place ?</p>
          <p className="du-hint" style={{ marginTop: -8 }}>Cochez seulement ce qui existe vraiment aujourd'hui.</p>
          {TYPES.map((type) => {
            const liste = mesures.filter((m) => m.type === type);
            return liste.length > 0 && (
              <div key={type}>
                <strong style={{ fontSize: 15 }}>{MESURE_LABELS[type]}</strong>
                <div className="du-chips">
                  {liste.map((m) => {
                    const mis = risque.mesures.some((x) => x.label === m.label);
                    return (
                      <button key={m.label} type="button" className="du-chip" aria-pressed={mis} onClick={() => basculer(m)}>
                        {mis && <Check size={15} aria-hidden style={{ display: 'inline', marginRight: 6 }} />}{m.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <details>
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Ajouter une autre protection</summary>
            <div className="du-row2" style={{ alignItems: 'end' }}>
              <label className="du-field">Protection<input className="du-input" value={libre} onChange={(e) => setLibre(e.target.value)} /></label>
              <label className="du-field">Type
                <select className="du-input" value={typeLibre} onChange={(e) => setTypeLibre(e.target.value as TypeMesure)}>
                  {TYPES.map((t) => <option key={t} value={t}>{MESURE_LABELS[t]}</option>)}
                </select>
              </label>
              <button type="button" className="du-btn alt" disabled={!libre.trim()} onClick={ajouterLibre}><Plus size={18} /> Ajouter</button>
            </div>
          </details>
        </div>

        <aside className="du-panel" aria-live="polite" style={{ background: niveau.bg, borderColor: niveau.border, color: niveau.color }}>
          <span className="du-cond">{scoreResiduel(risque)}</span>
          <div>
            <strong style={{ fontSize: 20 }}>{niveau.label}</strong>
            <p style={{ fontSize: 15 }}>Sans protection : {scoreBrut(risque)} sur 16</p>
          </div>
        </aside>
      </div>

      <footer className="du-foot">
        <div>
          <button type="button" className="du-btn alt" onClick={() => (index > 0 ? aller(index - 1) : onRetour())}>Retour</button>
          <button type="button" className="du-btn" onClick={valider}>{faits + (risque.evalue ? 0 : 1) >= ordre.length ? 'Voir les actions' : 'Risque suivant'}</button>
        </div>
      </footer>
    </>
  );
}
