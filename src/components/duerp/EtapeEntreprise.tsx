import { Factory, HardHat, Laptop, PlugZap, Sparkles, Trees, Truck, Wrench, type LucideIcon } from 'lucide-react';
import { METIERS } from '../../engine/duerp/library';
import type { MetierId } from '../../types/duerp';
import type { EtapeProps } from './shared';

const ICONES: Record<MetierId, LucideIcon> = {
  btp: HardHat, electricite: PlugZap, maintenance: Wrench, soudure: Factory,
  nettoyage: Sparkles, logistique: Truck, 'espaces-verts': Trees, bureau: Laptop,
};

export default function EtapeEntreprise({ doc, update }: EtapeProps) {
  return (
    <>
      <h1>Votre entreprise</h1>
      <p className="du-lead">Votre métier nous sert à vous proposer les bons risques. Vous pourrez tout modifier ensuite.</p>

      <label className="du-field" style={{ maxWidth: 520 }}>
        Nom de l'entreprise
        <input className="du-input" value={doc.entreprise} autoComplete="organization" onChange={(e) => update({ entreprise: e.target.value })} />
      </label>

      <p className="du-q" id="du-metier" style={{ marginTop: 28 }}>Quel est votre métier principal ?</p>
      <div className="du-grid" role="radiogroup" aria-labelledby="du-metier">
        {METIERS.map(({ id, label, exemple }) => {
          const Icone = ICONES[id];
          return (
            <button key={id} type="button" role="radio" aria-checked={doc.metier === id} className="du-pick" onClick={() => update({ metier: id })}>
              <Icone size={26} aria-hidden />
              <div><strong>{label}</strong><span>{exemple}</span></div>
            </button>
          );
        })}
      </div>

      <div className="du-card du-grid" style={{ marginTop: 28 }}>
        <label className="du-field">
          Nombre de salariés
          <input className="du-input" type="number" min={1} inputMode="numeric" value={doc.effectif} onChange={(e) => update({ effectif: e.target.value })} />
        </label>
        <label className="du-field">
          Adresse
          <input className="du-input" value={doc.adresse} autoComplete="street-address" onChange={(e) => update({ adresse: e.target.value })} />
        </label>
        <label className="du-field">
          Responsable du document
          <input className="du-input" value={doc.responsable} autoComplete="name" onChange={(e) => update({ responsable: e.target.value })} />
        </label>
        <label className="du-field">
          Personnes consultées <small>(salariés, CSE)</small>
          <input className="du-input" value={doc.participants} onChange={(e) => update({ participants: e.target.value })} />
        </label>
        <label className="du-field">
          Date de l'évaluation
          <input className="du-input" type="date" value={doc.date} onChange={(e) => update({ date: e.target.value })} />
        </label>
      </div>
    </>
  );
}
