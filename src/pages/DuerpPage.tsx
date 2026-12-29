import { useContext, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import EtapeActions from '../components/duerp/EtapeActions';
import EtapeDocument from '../components/duerp/EtapeDocument';
import EtapeEntreprise from '../components/duerp/EtapeEntreprise';
import EtapeEquipes from '../components/duerp/EtapeEquipes';
import EtapeEvaluation from '../components/duerp/EtapeEvaluation';
import EtapeRisques from '../components/duerp/EtapeRisques';
import '../components/duerp/duerp.css';
import { SessionContext } from '../contexts/SessionContext';
import { useDuerp, type EtatSauvegarde } from '../hooks/useDuerp';

const ETAPES = ['Entreprise', 'Équipes', 'Risques', 'Évaluation', 'Actions', 'Document'];

const MESSAGES: Record<EtatSauvegarde, string> = {
  vide: '',
  appareil: 'Enregistré sur cet appareil',
  compte: 'Enregistré dans votre compte',
  echec: "Non enregistré : gardez cette page ouverte",
};

export default function DuerpPage() {
  const session = useContext(SessionContext) as Session | null;
  const { doc, update, etat } = useDuerp(session);
  const etape = Math.min(Math.max(doc.etape, 0), ETAPES.length - 1);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [etape]);

  const aller = (n: number) => update({ etape: n });
  const sansRisque = doc.unites.find((u) => !doc.risques.some((r) => r.uniteId === u.id));
  const bloque = [
    !doc.entreprise.trim() || !doc.metier ? "Indiquez le nom et le métier de l'entreprise." : '',
    doc.unites.length === 0 ? 'Choisissez au moins une équipe.' : '',
    sansRisque ? `Choisissez au moins un risque pour « ${sansRisque.nom} ».` : '',
    doc.risques.some((r) => !r.evalue) ? 'Évaluez tous les risques.' : '',
    '', '',
  ];
  const accessible = (n: number) => n <= etape || bloque.slice(0, n).every((b) => !b);
  const props = { doc, update };

  return (
    <div className="du">
      <header className="du-top">
        <div className="du-top-in">
          <Link to="/">CertifMASE</Link>
          <span className="du-save" role="status">{MESSAGES[etat]}</span>
        </div>
      </header>
      <nav className="du-steps" aria-label="Étapes">
        <ol>
          {ETAPES.map((nom, i) => (
            <li key={nom}>
              <button type="button" aria-label={nom} aria-current={i === etape ? 'step' : undefined} disabled={!accessible(i)} onClick={() => aller(i)}>
                <span className="n">{i + 1}</span><span className="t">{nom}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <main className="du-main" key={etape}>
        {etape === 0 && <EtapeEntreprise {...props} />}
        {etape === 1 && <EtapeEquipes {...props} />}
        {etape === 2 && <EtapeRisques {...props} />}
        {etape === 3 && <EtapeEvaluation {...props} onRetour={() => aller(2)} onTermine={() => aller(4)} />}
        {etape === 4 && <EtapeActions {...props} />}
        {etape === 5 && <EtapeDocument {...props} session={session} onAller={aller} />}
      </main>

      {/* L'évaluation a son propre pied de page : elle avance risque par risque. */}
      {etape !== 3 && <footer className="du-foot">
        <div>
          {etape > 0 ? <button type="button" className="du-btn alt" onClick={() => aller(etape - 1)}>Retour</button> : <span />}
          <span className="du-hint">{bloque[etape]}</span>
          {etape < ETAPES.length - 1
            ? <button type="button" className="du-btn" disabled={Boolean(bloque[etape])} onClick={() => aller(etape + 1)}>Continuer</button>
            : <span />}
        </div>
      </footer>}
    </div>
  );
}
