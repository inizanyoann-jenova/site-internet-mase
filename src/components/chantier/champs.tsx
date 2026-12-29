import { useState, type ReactNode } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { DOMAINES, basculer } from '../../engine/chantier/commun';
import { METIERS } from '../../engine/duerp/library';
import type { Domaine } from '../../types/chantier';
import type { MetierId } from '../../types/duerp';

interface ChampProps {
  label: string; valeur: string; onChange: (v: string) => void;
  aide?: string; type?: string; exemple?: string; auto?: string; long?: boolean; min?: string;
}
export function Champ({ label, valeur, onChange, aide, type = 'text', exemple, auto, long, min }: ChampProps) {
  return (
    <label className="du-field">
      {label} {aide && <small>({aide})</small>}
      {long
        ? <textarea className="du-input du-area" value={valeur} placeholder={exemple} onChange={(e) => onChange(e.target.value)} />
        : <input className="du-input" type={type} min={min} inputMode={type === 'number' ? 'numeric' : undefined} value={valeur} placeholder={exemple} autoComplete={auto} onChange={(e) => onChange(e.target.value)} />}
    </label>
  );
}

export function Liste<T extends string>({ label, valeur, options, onChange }: { label: string; valeur: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <label className="du-field">{label}
      <select className="du-input" value={valeur} onChange={(e) => onChange(e.target.value as T)}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

export function ChoixMetier({ valeur, onChange, titre = 'Quel est votre métier principal ?' }: { valeur: MetierId | null; onChange: (m: MetierId) => void; titre?: string }) {
  return (
    <div>
      <p className="du-q" id="ch-metier">{titre}</p>
      <div className="du-chips" role="radiogroup" aria-labelledby="ch-metier">
        {METIERS.map(({ id, label }) => (
          <button key={id} type="button" role="radio" aria-checked={valeur === id} className="du-chip" onClick={() => onChange(id)}>{label}</button>
        ))}
      </div>
    </div>
  );
}

export function Bloc({ titre, aide, children }: { titre: string; aide?: string; children: ReactNode }) {
  return <section><h2>{titre}</h2>{aide && <p className="du-sub">{aide}</p>}{children}</section>;
}

export const Etiquette = ({ domaine }: { domaine: Domaine }) => <span className={`du-tag ${domaine}`}>{DOMAINES[domaine]}</span>;

export function Ajout({ label, exemple, onAjout }: { label: string; exemple?: string; onAjout: (v: string) => void }) {
  const [texte, setTexte] = useState('');
  return (
    <form className="du-add" style={{ marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); if (texte.trim()) { onAjout(texte.trim()); setTexte(''); } }}>
      <Champ label={label} valeur={texte} exemple={exemple} onChange={setTexte} />
      <button className="du-btn alt" disabled={!texte.trim()}><Plus size={18} aria-hidden /> Ajouter</button>
    </form>
  );
}

/** Phrases à cocher ; celles ajoutées à la main restent dans la liste. */
export function Phrases({ options, choisies, onChange, ajout, exemple }: { options: string[]; choisies: string[]; onChange: (v: string[]) => void; ajout?: string; exemple?: string }) {
  const toutes = [...options, ...choisies.filter((c) => !options.includes(c))];
  return (
    <div>
      {toutes.map((o) => {
        const mis = choisies.includes(o);
        return (
          <button key={o} type="button" className="du-check" aria-pressed={mis} onClick={() => onChange(basculer(choisies, o))}>
            {o}<i className="du-tick" aria-hidden>{mis && <Check size={16} />}</i>
          </button>
        );
      })}
      {ajout && <Ajout label={ajout} exemple={exemple} onAjout={(v) => { if (!choisies.includes(v)) onChange([...choisies, v]); }} />}
    </div>
  );
}

export interface Carte { id: string; titre: string; detail: string; domaine?: Domaine }
/** Cartes à cocher, une seule réponse si `unique`. */
export function Cartes({ cartes, choisies, onChoix, unique }: { cartes: Carte[]; choisies: string[]; onChoix: (id: string) => void; unique?: boolean }) {
  return (
    <div className="du-grid" role={unique ? 'radiogroup' : undefined} style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' }}>
      {cartes.map((c) => {
        const mis = choisies.includes(c.id);
        return (
          <button key={c.id} type="button" className="du-pick" onClick={() => onChoix(c.id)}
            {...(unique ? { role: 'radio', 'aria-checked': mis } : { 'aria-pressed': mis })}>
            <div><strong>{c.titre}</strong><span>{c.detail}</span>{c.domaine && <div style={{ marginTop: 6 }}><Etiquette domaine={c.domaine} /></div>}</div>
            {!unique && <i className="du-tick" aria-hidden>{mis && <Check size={16} />}</i>}
          </button>
        );
      })}
    </div>
  );
}

export function Retirer({ quoi, onClick }: { quoi: string; onClick: () => void }) {
  return <button type="button" className="du-icon" aria-label={`Retirer ${quoi}`} title="Retirer" onClick={onClick}><Trash2 size={19} /></button>;
}
