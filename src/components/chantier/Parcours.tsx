import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import type { EtatBrouillon } from '../../hooks/useBrouillon';
import { goToLogin } from '../../lib/login';
import './chantier.css';

const MESSAGES: Record<EtatBrouillon, string> = {
  vide: '',
  appareil: 'Enregistré sur cet appareil',
  compte: 'Enregistré dans votre compte',
  echec: 'Non enregistré : gardez cette page ouverte',
};

export interface Etape { nom: string; /** Ce qui empêche de continuer ; vide si tout est bon. */ manque: string; contenu: ReactNode }

/** Cadre commun des outils guidés : étapes en haut, un seul bouton principal en bas. */
export function Parcours({ outil, etapes, etape, onAller, etat }: { outil: string; etapes: Etape[]; etape: number; onAller: (n: number) => void; etat: EtatBrouillon }) {
  // On ne rouvre jamais une étape dont les précédentes sont devenues incomplètes.
  const premierManque = etapes.findIndex((e) => e.manque);
  const limite = premierManque < 0 ? etapes.length - 1 : premierManque;
  const n = Math.min(Math.max(etape, 0), limite);
  const actuelle = etapes[n];

  useEffect(() => { window.scrollTo({ top: 0 }); }, [n]);
  useEffect(() => { const avant = document.title; document.title = `${outil} | CertifMASE`; return () => { document.title = avant; }; }, [outil]);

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
          {etapes.map((e, i) => (
            <li key={e.nom}>
              <button type="button" aria-label={e.nom} aria-current={i === n ? 'step' : undefined} disabled={i > limite} onClick={() => onAller(i)}>
                <span className="n">{i + 1}</span><span className="t">{e.nom}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <main className="du-main" key={n}>{actuelle.contenu}</main>
      <footer className="du-foot">
        <div>
          {n > 0 ? <button type="button" className="du-btn alt" onClick={() => onAller(n - 1)}>Retour</button> : <span />}
          <span className="du-hint" role="status">{actuelle.manque}</span>
          {n < etapes.length - 1 ? <button type="button" className="du-btn" disabled={Boolean(actuelle.manque)} onClick={() => onAller(n + 1)}>Continuer</button> : <span />}
        </div>
      </footer>
    </div>
  );
}

export interface Fichier { label: string; creer: () => Promise<void> }
interface FinalProps {
  titre: string;
  resume: string;
  /** Adresse à retrouver après la connexion. */
  chemin: string;
  connecte: boolean;
  principal: Fichier;
  autres?: Fichier[];
  conseils?: string[];
  suite: string[];
  children?: ReactNode;
}

/** Dernière étape : téléchargement, points à surveiller et suite à donner. */
export function Final({ titre, resume, chemin, connecte, principal, autres = [], conseils = [], suite, children }: FinalProps) {
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState(false);
  const lancer = async (f: Fichier) => {
    if (!connecte) { goToLogin(chemin); return; }
    setEnCours(true);
    setErreur(false);
    try { await f.creer(); } catch (e) { console.error('Erreur PDF :', e); setErreur(true); } finally { setEnCours(false); }
  };
  return (
    <>
      <h1>{titre}</h1>
      <p className="du-lead">{resume}</p>
      {conseils.length > 0 && <ul className="du-alert" style={{ listStyle: 'none' }}>{conseils.map((c) => <li key={c}>{c}</li>)}</ul>}
      {erreur && <p className="du-alert du-error" role="alert">Le PDF n'a pas pu être créé. Votre travail est conservé, réessayez.</p>}
      <button type="button" className="du-btn big" disabled={enCours} onClick={() => lancer(principal)}>
        <Download size={22} aria-hidden /> {enCours ? 'Création du PDF…' : connecte ? principal.label : 'Se connecter et télécharger'}
      </button>
      {connecte && autres.length > 0 && (
        <div className="du-second">{autres.map((f) => <button key={f.label} type="button" className="du-link" disabled={enCours} onClick={() => lancer(f)}>{f.label}</button>)}</div>
      )}
      {!connecte && <p className="du-hint" style={{ marginTop: 10 }}>Votre travail reste sur cet appareil. Ouvrez le lien de connexion sur ce même appareil pour le retrouver.</p>}
      <div className="du-card" style={{ marginTop: 34 }}>
        <h2 style={{ fontSize: 26, margin: '0 0 8px' }}>Et après ?</h2>
        <ul style={{ margin: 0, paddingLeft: 20, listStyle: 'disc' }}>{suite.map((s) => <li key={s}>{s}</li>)}</ul>
        {children}
      </div>
    </>
  );
}
