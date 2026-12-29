import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { risqueDepuisModele } from '../../engine/duerp/duerp';
import { FAMILLES, risquesPour } from '../../engine/duerp/library';
import type { RisqueEvalue } from '../../types/duerp';
import type { EtapeProps } from './shared';

export default function EtapeRisques({ doc, update }: EtapeProps) {
  const [actif, setActif] = useState(0);
  const [perso, setPerso] = useState({ danger: '', situation: '', famille: 'Autre' });
  const index = Math.min(actif, doc.unites.length - 1);
  const unite = doc.unites[index];

  if (!unite) return <><h1>Vos risques</h1><p className="du-lead">Choisissez d'abord au moins une équipe à l'étape précédente.</p></>;

  const siens = doc.risques.filter((r) => r.uniteId === unite.id);
  const suivante = doc.unites[index + 1];

  const retirer = (r: RisqueEvalue) => {
    if (r.evalue && !window.confirm(`Retirer « ${r.danger} » et son évaluation ?`)) return;
    update((d) => ({ risques: d.risques.filter((x) => x.id !== r.id) }));
  };
  const ajouterPerso = () => {
    if (!perso.danger.trim()) return;
    update((d) => ({
      risques: [...d.risques, {
        id: crypto.randomUUID(), uniteId: unite.id, famille: perso.famille, danger: perso.danger.trim(),
        situation: perso.situation.trim(), dommage: '', gravite: 2, probabilite: 2, mesures: [], evalue: false,
      }],
    }));
    setPerso({ danger: '', situation: '', famille: 'Autre' });
  };

  return (
    <>
      <h1>À quoi vos équipes sont-elles exposées ?</h1>
      <p className="du-lead">Cochez ce qui peut arriver, même rarement et même si vous avez déjà des protections. On les notera à l'étape suivante.</p>

      <div className="du-tabs" role="tablist" aria-label="Équipes">
        {doc.unites.map((u, i) => (
          <button key={u.id} type="button" role="tab" aria-selected={i === index} className="du-tab" onClick={() => setActif(i)}>
            {u.nom} ({doc.risques.filter((r) => r.uniteId === u.id).length})
          </button>
        ))}
      </div>

      <div className="du-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 310px), 1fr))' }}>
        {risquesPour(unite.lieu, doc.metier).map((m) => {
          const choisi = siens.find((r) => r.modeleId === m.id);
          return (
            <button key={m.id} type="button" className="du-pick" aria-pressed={Boolean(choisi)}
              onClick={() => (choisi ? retirer(choisi) : update((d) => ({ risques: [...d.risques, risqueDepuisModele(m, unite.id)] })))}>
              <div><strong>{m.danger}</strong><span>{m.situation}</span></div>
              <i className="du-tick" aria-hidden>{choisi && <Check size={16} />}</i>
            </button>
          );
        })}
        {siens.filter((r) => !r.modeleId).map((r) => (
          <button key={r.id} type="button" className="du-pick" aria-pressed onClick={() => retirer(r)}>
            <div><strong>{r.danger}</strong><span>{r.situation || r.famille}</span></div>
            <i className="du-tick" aria-hidden><Check size={16} /></i>
          </button>
        ))}
      </div>

      <details className="du-card" style={{ marginTop: 18 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Il manque un risque ? Ajoutez-le</summary>
        <div className="du-grid" style={{ marginTop: 12, alignItems: 'end' }}>
          <label className="du-field">Danger<input className="du-input" value={perso.danger} onChange={(e) => setPerso({ ...perso, danger: e.target.value })} /></label>
          <label className="du-field">Quand cela arrive<input className="du-input" value={perso.situation} onChange={(e) => setPerso({ ...perso, situation: e.target.value })} /></label>
          <label className="du-field">Famille
            <select className="du-input" value={perso.famille} onChange={(e) => setPerso({ ...perso, famille: e.target.value })}>
              {FAMILLES.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
          <button type="button" className="du-btn alt" disabled={!perso.danger.trim()} onClick={ajouterPerso}><Plus size={18} /> Ajouter</button>
        </div>
      </details>

      {suivante && (
        <p style={{ marginTop: 22 }}>
          <button type="button" className="du-btn alt" onClick={() => { setActif(index + 1); window.scrollTo({ top: 0 }); }}>Équipe suivante : {suivante.nom}</button>
        </p>
      )}
    </>
  );
}
