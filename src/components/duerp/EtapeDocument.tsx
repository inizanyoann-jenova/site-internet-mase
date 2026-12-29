import { useState } from 'react';
import { Download } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { aujourdhui, compterNiveaux, formatDate, pointsManquants } from '../../engine/duerp/duerp';
import { NIVEAUX_DU_PLUS_GRAVE } from '../../engine/duerp/scoring';
import { goToLogin } from '../../lib/login';
import type { EtapeProps } from './shared';

export default function EtapeDocument({ doc, update, session, onAller }: EtapeProps & { session: Session | null; onAller: (etape: number) => void }) {
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState(false);
  const [motif, setMotif] = useState('');
  const manquants = pointsManquants(doc);
  const total = compterNiveaux(doc.risques);
  const pret = manquants.length === 0;
  const version = doc.revisions[doc.revisions.length - 1];

  const telecharger = async () => {
    if (!session) { goToLogin('/document-unique'); return; }
    setEnCours(true);
    setErreur(false);
    try {
      const { downloadDuerpPdf } = await import('../../engine/duerp/renderDuerpPdf');
      await downloadDuerpPdf(doc);
    } catch (e) {
      console.error('Erreur PDF Document Unique :', e);
      setErreur(true);
    } finally {
      setEnCours(false);
    }
  };

  const nouvelleVersion = () => {
    if (!motif.trim()) return;
    const date = aujourdhui();
    update((d) => ({ date, revisions: [...d.revisions, { version: d.revisions[d.revisions.length - 1].version + 1, date, motif: motif.trim() }] }));
    setMotif('');
  };

  return (
    <>
      <h1>{pret ? 'Votre Document Unique est prêt' : 'Encore quelques points à compléter'}</h1>
      <p className="du-lead">{doc.entreprise || 'Votre entreprise'}, version {version.version} du {formatDate(version.date)}. {doc.unites.length} équipe{doc.unites.length > 1 ? 's' : ''}, {doc.risques.length} risque{doc.risques.length > 1 ? 's' : ''}.</p>

      <div className="du-tiles">
        {NIVEAUX_DU_PLUS_GRAVE.map((n) => (
          <div key={n.id} style={{ background: n.bg, borderColor: n.border, color: n.color }}><span className="du-cond">{total[n.id]}</span>{n.label}</div>
        ))}
      </div>

      {!pret && (
        <ul className="du-alert" style={{ listStyle: 'none' }}>
          {manquants.map((m) => (
            <li key={m.message}>{m.message} <button type="button" className="du-link" onClick={() => onAller(m.etape)}>Compléter</button></li>
          ))}
        </ul>
      )}
      {erreur && <p className="du-alert du-error" role="alert">Le PDF n'a pas pu être créé. Votre travail est conservé, réessayez.</p>}

      <button type="button" className="du-btn big" disabled={!pret || enCours} onClick={telecharger}>
        <Download size={22} /> {enCours ? 'Création du PDF…' : session ? 'Télécharger le PDF' : 'Se connecter et télécharger le PDF'}
      </button>
      {!session && <p className="du-hint" style={{ marginTop: 10 }}>Votre travail reste sur cet appareil. Ouvrez le lien de connexion sur ce même appareil pour le retrouver.</p>}

      <div className="du-card" style={{ marginTop: 34 }}>
        <h2 style={{ fontSize: 26, margin: '0 0 8px' }}>Et après ?</h2>
        <ul style={{ margin: 0, paddingLeft: 20, listStyle: 'disc' }}>
          <li>Signez le document et dites à vos salariés où le consulter.</li>
          <li>Mettez-le à jour au moins une fois par an à partir de 11 salariés, et à chaque changement important ou accident.</li>
          <li>Conservez chaque version pendant 40 ans.</li>
        </ul>
        <div style={{ display: 'flex', gap: 10, alignItems: 'end', marginTop: 18, flexWrap: 'wrap' }}>
          <label className="du-field" style={{ flex: '1 1 260px' }}>Créer une mise à jour : que s'est-il passé ?
            <input className="du-input" value={motif} placeholder="Mise à jour annuelle, nouvelle machine, accident" onChange={(e) => setMotif(e.target.value)} />
          </label>
          <button type="button" className="du-btn alt" disabled={!motif.trim()} onClick={nouvelleVersion}>Passer à la version {version.version + 1}</button>
        </div>
        <p className="du-hint" style={{ margin: '8px 0 0' }}>Téléchargez d'abord la version actuelle pour la conserver.</p>
      </div>
    </>
  );
}
