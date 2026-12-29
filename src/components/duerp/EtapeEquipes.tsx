import { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { nouvelleUnite } from '../../engine/duerp/duerp';
import { LIEUX, LIEUX_PAR_METIER } from '../../engine/duerp/library';
import type { LieuId, UniteTravail } from '../../types/duerp';
import type { EtapeProps } from './shared';

export default function EtapeEquipes({ doc, update }: EtapeProps) {
  const [nom, setNom] = useState('');
  const [lieu, setLieu] = useState<LieuId>('chantier');
  const lieux = doc.metier ? LIEUX_PAR_METIER[doc.metier] : (Object.keys(LIEUX) as LieuId[]);

  const retirer = (u: UniteTravail) => {
    const nb = doc.risques.filter((r) => r.uniteId === u.id).length;
    if (nb > 0 && !window.confirm(`Retirer « ${u.nom} » et ses ${nb} risques ?`)) return;
    update((d) => ({ unites: d.unites.filter((x) => x.id !== u.id), risques: d.risques.filter((r) => r.uniteId !== u.id) }));
  };
  const modifier = (id: string, patch: Partial<UniteTravail>) =>
    update((d) => ({ unites: d.unites.map((u) => (u.id === id ? { ...u, ...patch } : u)) }));

  const ajouter = () => {
    if (!nom.trim()) return;
    update((d) => ({ unites: [...d.unites, nouvelleUnite(lieu, nom.trim())] }));
    setNom('');
  };

  return (
    <>
      <h1>Où travaillent vos équipes ?</h1>
      <p className="du-lead">Cochez les situations qui existent chez vous. La loi parle d'« unités de travail » : des personnes exposées aux mêmes risques.</p>

      <div className="du-grid">
        {lieux.map((id) => {
          const unite = doc.unites.find((u) => u.lieu === id && u.nom === LIEUX[id].nom);
          return (
            <button key={id} type="button" className="du-pick" aria-pressed={Boolean(unite)}
              onClick={() => (unite ? retirer(unite) : update((d) => ({ unites: [...d.unites, nouvelleUnite(id)] })))}>
              <div><strong>{LIEUX[id].nom}</strong><span>{LIEUX[id].detail}</span></div>
              <i className="du-tick" aria-hidden>{unite && <Check size={16} />}</i>
            </button>
          );
        })}
      </div>

      {doc.unites.length > 0 && (
        <div className="du-card" style={{ marginTop: 28 }}>
          <h2 style={{ fontSize: 26, margin: '0 0 12px' }}>Combien de personnes ?</h2>
          {doc.unites.map((u) => (
            <div key={u.id} style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
              <span style={{ flex: 1, fontWeight: 600 }}>{u.nom}</span>
              <input className="du-input" style={{ width: 90, margin: 0 }} type="number" min={0} inputMode="numeric"
                aria-label={`Nombre de personnes, ${u.nom}`} value={u.effectif}
                onChange={(e) => modifier(u.id, { effectif: Math.max(0, Number(e.target.value) || 0) })} />
              <button type="button" className="du-btn alt" style={{ padding: 11 }} aria-label={`Retirer ${u.nom}`} onClick={() => retirer(u)}><Trash2 size={18} /></button>
            </div>
          ))}
        </div>
      )}

      <details className="du-card" style={{ marginTop: 16 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Ajouter une autre équipe</summary>
        <div className="du-row2" style={{ alignItems: 'end' }}>
          <label className="du-field">Nom<input className="du-input" value={nom} placeholder="Équipe de nuit" onChange={(e) => setNom(e.target.value)} /></label>
          <label className="du-field">Ressemble à
            <select className="du-input" value={lieu} onChange={(e) => setLieu(e.target.value as LieuId)}>
              {(Object.keys(LIEUX) as LieuId[]).map((id) => <option key={id} value={id}>{LIEUX[id].nom}</option>)}
            </select>
          </label>
          <button type="button" className="du-btn alt" disabled={!nom.trim()} onClick={ajouter}><Plus size={18} /> Ajouter</button>
        </div>
      </details>
    </>
  );
}
