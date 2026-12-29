import { Fragment } from 'react';
import { Document, Text, View } from '@react-pdf/renderer';
import type { AccueilDoc, Arrivant } from '../../types/chantier';
import { METIERS } from '../duerp/library';
import { C, DocPage, H2, Puce, Tableau, k, nomFichier, pdfDate, pdfText, telechargerPdf } from '../pdf/kit';
import { estRenforce, fichesChoisies, questionnaire, seuilReussite } from './accueil';
import { BlocSignatures, CaseACocher, Couverture, Encadre, Etiquette, Infos, LignesVides } from './pdf';

export type PartieAccueil = 'livret' | 'controle' | 'corrige';
const LETTRES = ['A', 'B', 'C'];

const NUMEROS: [string, string][] = [['15', 'SAMU'], ['18', 'Pompiers'], ['112', "Toutes urgences"], ['114', 'Urgences par SMS']];

function Livret({ doc, page }: { doc: AccueilDoc; page: Entete }) {
  const contacts: [string, string][] = [
    ['Direction', doc.dirigeant], ['Accueil et suivi', doc.responsable], ['Sécurité, santé, environnement', doc.referentSse],
    ['Secouristes', doc.secouristes], ['Représentants du personnel', doc.representants], ['Service de santé au travail', doc.santeTravail],
  ];
  return (
    <>
      <Couverture titre="Livret d'accueil" sousTitre="Sécurité, santé et environnement" entreprise={doc.entreprise}
        infos={[['Activité', METIERS.find((m) => m.id === doc.metier)?.label ?? ''], ['Accueil assuré par', doc.responsable], ['Version', `${doc.version} du ${pdfDate(doc.date)}`]]}
        note="Ce livret est expliqué à chaque nouvel arrivant avant sa prise de poste, puis à chaque changement de poste ou retour après une longue absence." />

      <DocPage {...page}>
        <Text style={k.h1}>Bienvenue</Text>
        <Text>Vous rejoignez {pdfText(doc.entreprise)}. Ce livret contient ce qu'il faut savoir pour travailler sans vous blesser, sans blesser les autres et sans polluer. Posez toutes vos questions : personne ne vous reprochera de vous arrêter pour vérifier.</Text>
        <H2>Qui fait quoi</H2>
        <Infos lignes={contacts} largeur={170} />
        <Encadre>
          <Text style={k.bold}>Le service de santé au travail</Text>
          <Text>Il suit votre santé et conseille l'entreprise. Vous pouvez demander à voir le médecin du travail à tout moment, et ce que vous lui dites reste confidentiel.</Text>
        </Encadre>
        <H2>Les règles de base</H2>
        {doc.regles.map((r) => <Puce key={r}>{r}</Puce>)}
        <View style={{ flexDirection: 'row', gap: 22 }}>
          <View style={{ flex: 1 }}><H2>Interdit sans autorisation</H2>{doc.interdits.map((r) => <Puce key={r}>{r}</Puce>)}</View>
          <View style={{ flex: 1 }}><H2>Circuler en sécurité</H2>{doc.circulation.map((r) => <Puce key={r}>{r}</Puce>)}</View>
        </View>
        <H2>Les documents à connaître</H2>
        <Infos largeur={170} lignes={[['Analyse des risques (Document Unique, plan de prévention, PPSPS)', doc.accesAnalyse], ['Règlement intérieur', doc.reglement], ['Formations demandées par nos clients', doc.exigencesClients]]} />
      </DocPage>

      <DocPage {...page}>
        <Text style={k.h1}>Vos risques et les bons gestes</Text>
        {fichesChoisies(doc).map((f) => (
          <View key={f.id} wrap={false} style={{ borderWidth: 0.75, borderColor: C.line, borderRadius: 4, padding: 10, marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Text style={{ flex: 1, fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 15, lineHeight: 1.15 }}>{pdfText(f.titre)}</Text>
              <Etiquette domaine={f.domaine} />
            </View>
            <Text style={{ color: C.soft, marginBottom: 5 }}>{pdfText(f.enjeu)}</Text>
            {f.points.map((p) => <Puce key={p}>{p}</Puce>)}
          </View>
        ))}
      </DocPage>

      <DocPage {...page}>
        <Text style={k.h1}>En cas de problème</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {NUMEROS.map(([n, nom]) => (
            <View key={n} style={{ flex: 1, backgroundColor: C.green, borderRadius: 4, padding: 9 }}>
              <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 30, lineHeight: 1, color: C.white }}>{n}</Text>
              <Text style={{ color: '#d3e7d9' }}>{nom}</Text>
            </View>
          ))}
        </View>
        <H2>Accident : protéger, alerter, secourir</H2>
        <Puce>Je protège la zone pour éviter un second accident.</Puce>
        <Puce>J'alerte les secours : lieu exact, nombre de victimes, état des victimes. Je ne raccroche pas le premier.</Puce>
        <Puce>{`Je préviens le secouriste${doc.secouristes ? ` (${doc.secouristes})` : ''} et mon responsable. Je ne déplace pas la victime, sauf danger immédiat.`}</Puce>
        {doc.trousse ? <Puce>{`La trousse de secours se trouve ici : ${doc.trousse}.`}</Puce> : null}
        <Puce>Tout accident, même léger, est déclaré à l'entreprise le jour même.</Puce>
        <H2>Danger grave et immédiat</H2>
        <Text>Je m'arrête, je me mets à l'abri et je préviens tout de suite mon responsable. Personne ne reprend tant que le danger n'est pas écarté.</Text>
        <H2>Situation dangereuse ou presqu'accident</H2>
        <Text>Si quelque chose aurait pu blesser quelqu'un ou polluer, je le signale le jour même. On cherche la cause, pas un coupable.</Text>
        <H2>Incendie et évacuation</H2>
        <Puce>Je donne l'alarme et j'appelle le 18 ou le 112.</Puce>
        <Puce>J'utilise un extincteur seulement si le feu est petit, si je sais m'en servir et si je garde une sortie derrière moi.</Puce>
        <Puce>Je sors sans récupérer mes affaires et sans prendre l'ascenseur.</Puce>
        <Encadre><Text style={k.bold}>Point de rassemblement : {pdfText(doc.rassemblement)}</Text></Encadre>
        <H2>Pollution</H2>
        <Text>J'arrête la fuite si c'est sans danger, je protège les regards d'eau, j'utilise le kit absorbant et je préviens mon responsable.</Text>
        <H2>Ce que nous avons appris</H2>
        {doc.rex.filter((r) => r.faits.trim()).map((r) => (
          <Encadre key={r.id} couleur={C.green} fond={C.greenSoft}>
            <Text style={{ fontSize: 8, color: C.soft }}>{r.type ? 'Situation type du métier' : "Retour d'expérience"}</Text>
            <Text>{pdfText(r.faits)}</Text>
            <Text style={{ fontWeight: 600, marginTop: 2 }}>{pdfText(`À retenir : ${r.lecon}`)}</Text>
          </Encadre>
        ))}
      </DocPage>
    </>
  );
}

function Questionnaire({ doc, page, arrivant }: { doc: AccueilDoc; page: Entete; arrivant?: Arrivant }) {
  const questions = questionnaire(doc);
  return (
    <DocPage {...page} titre="Contrôle des connaissances">
      <View style={{ flexDirection: 'row', gap: 14, marginBottom: 10 }}>
        <Text style={{ flex: 2 }}>Nom et prénom : {arrivant ? <Text style={k.bold}>{pdfText(arrivant.nom)}</Text> : '................................................................'}</Text>
        <Text style={{ flex: 1 }}>Date : ...............................</Text>
        <Text style={{ width: 92, fontWeight: 700 }}>Note : ........ sur {questions.length}</Text>
      </View>
      <Text style={k.soft}>Une seule bonne réponse par question. Prenez votre temps, vous pouvez demander qu'on vous lise les questions.</Text>
      {questions.map((q, i) => (
        <View key={q.question} wrap={false} style={{ marginTop: 11 }}>
          <Text style={{ fontWeight: 700, marginBottom: 4 }}>{i + 1}. {pdfText(q.question)}</Text>
          {q.choix.map((c, j) => <CaseACocher key={c}>{`${LETTRES[j]}. ${c}`}</CaseACocher>)}
        </View>
      ))}
    </DocPage>
  );
}

const POINTS_TRACES = [
  "L'organisation de l'entreprise et les personnes à contacter", 'Les règles, le règlement intérieur et les travaux interdits sans autorisation',
  "L'accès à l'analyse des risques", 'Les risques du poste et les précautions à prendre, pour soi, les autres et l’environnement', 'Les règles de circulation',
  "La conduite à tenir en cas de danger, de presqu'accident, d'accident ou de pollution", "L'incendie et l'évacuation", "Les retours d'expérience",
  'Le rôle du service de santé au travail',
];

function Attestation({ doc, page, arrivant }: { doc: AccueilDoc; page: Entete; arrivant?: Arrivant }) {
  const nb = questionnaire(doc).length;
  const vide = '...............................................';
  const renforce = arrivant && estRenforce(arrivant);
  return (
    <DocPage {...page} titre="Attestation d'accueil sécurité">
      <Text style={k.h1}>{arrivant ? pdfText(arrivant.nom) : 'Attestation à compléter'}</Text>
      <Infos largeur={150} lignes={[
        ['Nom et prénom', arrivant?.nom ?? vide], ['Poste ou mission', arrivant?.poste || vide], ['Situation', arrivant?.statut ?? vide],
        ["Date de l'accueil", arrivant ? pdfDate(arrivant.date) || vide : vide], ['Accueil assuré par', doc.responsable], ['Livret remis', `Version ${doc.version} du ${pdfDate(doc.date)}`],
      ]} />
      <H2>Points expliqués pendant l'accueil</H2>
      <Text style={[k.soft, { marginBottom: 5 }]}>À cocher par la personne qui fait l'accueil, au fur et à mesure.</Text>
      {POINTS_TRACES.map((p) => <CaseACocher key={p}>{p}</CaseACocher>)}
      <CaseACocher>Visite des lieux : issues de secours, point de rassemblement, trousse, extincteurs, locaux du personnel</CaseACocher>
      <CaseACocher>Équipements de protection remis et essayés</CaseACocher>
      {renforce || !arrivant ? (
        <>
          <H2>Formation renforcée à la sécurité</H2>
          <Text style={{ marginBottom: 5 }}>{arrivant ? 'Ce poste présente des risques particuliers. ' : 'À remplir pour un CDD, un intérimaire, un apprenti ou un stagiaire sur un poste à risques particuliers. '}Précisez la formation donnée au poste, avec démonstration :</Text>
          <LignesVides nombre={2} />
        </>
      ) : null}
      <H2>Contrôle des connaissances</H2>
      <Text>Note : ........ sur {nb}. Résultat attendu : au moins {seuilReussite(nb)}. Chaque erreur est reprise avec la personne avant sa prise de poste.</Text>
      <View style={{ flexDirection: 'row', gap: 20, marginTop: 5 }}>
        <View style={{ flex: 1 }}><CaseACocher>Acquis</CaseACocher></View>
        <View style={{ flex: 2 }}><CaseACocher>À reprendre le : ............................</CaseACocher></View>
      </View>
      <BlocSignatures phrase="J'ai reçu le livret, j'ai pu poser mes questions et j'ai compris les consignes." cases={[{ role: 'La personne accueillie', nom: arrivant?.nom }, { role: "La personne qui fait l'accueil", nom: doc.responsable }]} />
    </DocPage>
  );
}

function Corrige({ doc, page }: { doc: AccueilDoc; page: Entete }) {
  const questions = questionnaire(doc);
  return (
    <DocPage {...page} titre="Corrigé du questionnaire" sousTitre="Réservé à la personne qui fait l'accueil">
      <Text style={{ marginBottom: 8 }}>Résultat attendu : au moins {seuilReussite(questions.length)} bonnes réponses sur {questions.length}. Reprenez chaque erreur avec la personne avant sa prise de poste.</Text>
      <Tableau entetes={['', 'Question', 'Bonne réponse', 'Pourquoi']} largeurs={[5, 31, 30, 34]}
        lignes={questions.map((q, i) => [String(i + 1), q.question, `${LETTRES[q.bonne]}. ${q.choix[q.bonne]}`, q.pourquoi])} />
    </DocPage>
  );
}

interface Entete { titre: string; sousTitre: string; pied: string; meta: string[] }

export function AccueilDocument({ doc, parties = ['livret', 'controle', 'corrige'] }: { doc: AccueilDoc; parties?: PartieAccueil[] }) {
  const page: Entete = {
    titre: "Livret d'accueil sécurité", sousTitre: doc.entreprise, pied: `Accueil sécurité, santé et environnement, ${doc.entreprise}`,
    meta: [`Version ${doc.version}`, pdfDate(doc.date)],
  };
  return (
    <Document title={`Accueil sécurité, ${doc.entreprise}`} author={doc.entreprise} language="fr">
      {parties.includes('livret') ? <Livret doc={doc} page={page} /> : null}
      {parties.includes('controle') ? (doc.arrivants.length ? doc.arrivants : [undefined]).map((a) => (
        <Fragment key={a?.id ?? 'vierge'}>
          <Questionnaire doc={doc} page={page} arrivant={a} />
          <Attestation doc={doc} page={page} arrivant={a} />
        </Fragment>
      )) : null}
      {parties.includes('corrige') ? <Corrige doc={doc} page={page} /> : null}
    </Document>
  );
}

export function telechargerAccueil(doc: AccueilDoc, parties?: PartieAccueil[]): Promise<void> {
  const nom = parties?.length === 1 ? { livret: 'livret-accueil', controle: 'questionnaire-attestation', corrige: 'corrige-questionnaire' }[parties[0]] : 'accueil-securite';
  return telechargerPdf(<AccueilDocument doc={doc} parties={parties} />, `${nomFichier(nom, doc.entreprise, `v${doc.version}`)}.pdf`);
}
