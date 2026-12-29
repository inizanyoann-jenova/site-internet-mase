import { Document, Page, Text, View } from '@react-pdf/renderer';
import type { DuerpDoc, RisqueEvalue, TypeMesure } from '../../types/duerp';
import { Bande, C, DocPage, H2, Puce, Signatures, Tableau, k, nomFichier, pdfDate, pdfText, telechargerPdf } from '../pdf/kit';
import { GRAVITES, MESURE_LABELS, PROBABILITES, compterNiveaux, niveauDe, parPriorite, scoreBrut, scoreResiduel } from './duerp';
import { METIERS } from './library';
import { NIVEAUX_DU_PLUS_GRAVE, getNiveau } from './scoring';

const TITRE = "Document unique d'évaluation des risques professionnels";
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;

function Score({ risque }: { risque: RisqueEvalue }) {
  const n = niveauDe(risque);
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 19, lineHeight: 1.1, color: n.color }}>{scoreResiduel(risque)}</Text>
      <Text style={[k.badge, { fontSize: 7, textAlign: 'center', color: n.color, backgroundColor: n.bg, borderWidth: 0.75, borderColor: n.border }]}>{n.label}</Text>
    </View>
  );
}

function Couverture({ doc }: { doc: DuerpDoc }) {
  const version = doc.revisions[doc.revisions.length - 1];
  const infos: [string, string][] = [
    ['Activité', METIERS.find((m) => m.id === doc.metier)?.label ?? ''],
    ['Effectif', doc.effectif ? pluriel(Number(doc.effectif), 'salarié') : ''],
    ['Adresse', doc.adresse],
    ['Responsable du document', doc.responsable],
    ['Personnes consultées', doc.participants],
    ["Date de l'évaluation", pdfDate(doc.date)],
  ];
  return (
    <Page size="A4" style={{ fontFamily: 'Barlow', color: C.ink, backgroundColor: C.white }}>
      <View style={{ backgroundColor: C.green, height: 450, padding: 48, justifyContent: 'flex-end' }}>
        <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 52, lineHeight: 1, color: C.white }}>Document unique</Text>
        <Text style={{ fontSize: 18, lineHeight: 1.3, color: '#d3e7d9', marginTop: 10 }}>Évaluation des risques professionnels</Text>
      </View>
      <Bande largeur={596} hauteur={14} />
      <View style={{ padding: 48, paddingTop: 34 }}>
        <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 32, lineHeight: 1.1, marginBottom: 18 }}>{pdfText(doc.entreprise)}</Text>
        {infos.filter(([, v]) => v).map(([label, valeur]) => (
          <View key={label} style={{ flexDirection: 'row', fontSize: 11, marginBottom: 7 }}>
            <Text style={{ width: 160, color: C.soft }}>{label}</Text>
            <Text style={{ flex: 1, fontWeight: 600 }}>{pdfText(valeur)}</Text>
          </View>
        ))}
        <Text style={{ fontSize: 11, color: C.soft, marginTop: 14 }}>Version {version.version} du {pdfDate(version.date)}</Text>
      </View>
    </Page>
  );
}

function Matrice({ risques }: { risques: RisqueEvalue[] }) {
  return (
    <View>
      {[4, 3, 2, 1].map((g) => (
        <View key={g} style={{ flexDirection: 'row' }}>
          <Text style={{ width: 74, fontSize: 8, color: C.soft, paddingTop: 11 }}>{GRAVITES[g - 1]}</Text>
          {[1, 2, 3, 4].map((p) => {
            const n = getNiveau(g * p);
            const nb = risques.filter((r) => r.gravite === g && r.probabilite === p).length;
            return (
              <View key={p} style={{ width: 44, height: 34, margin: 1.5, borderRadius: 3, backgroundColor: n.bg, borderWidth: 0.75, borderColor: n.border, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 16, lineHeight: 1, color: n.color }}>{nb > 0 ? nb : ''}</Text>
              </View>
            );
          })}
        </View>
      ))}
      <View style={{ flexDirection: 'row', marginLeft: 74 }}>
        {PROBABILITES.map((p) => <Text key={p} style={{ width: 47, fontSize: 7.5, color: C.soft, textAlign: 'center' }}>{p}</Text>)}
      </View>
    </View>
  );
}

const COLONNES = [31, 40, 13, 16];

function LigneRisque({ risque }: { risque: RisqueEvalue }) {
  const types: TypeMesure[] = ['epc', 'orga', 'epi'];
  return (
    <View style={k.tr} wrap={false}>
      <View style={[k.td, { width: `${COLONNES[0]}%` }]}>
        <Text style={k.bold}>{pdfText(risque.danger)}</Text>
        {risque.situation ? <Text style={{ fontSize: 8.5 }}>{pdfText(risque.situation)}</Text> : null}
        {risque.dommage ? <Text style={{ fontSize: 8.5, color: C.soft }}>{pdfText(risque.dommage)}</Text> : null}
      </View>
      <View style={[k.td, { width: `${COLONNES[1]}%`, fontSize: 8.5 }]}>
        {risque.mesures.length === 0 ? <Text style={{ color: C.red, fontWeight: 600 }}>Aucune protection en place</Text> : null}
        {types.map((t) => {
          const liste = risque.mesures.filter((m) => m.type === t).map((m) => m.label);
          return liste.length ? <Text key={t} style={{ marginBottom: 2 }}><Text style={{ fontWeight: 600 }}>{MESURE_LABELS[t]} : </Text>{pdfText(liste.join(', '))}</Text> : null;
        })}
      </View>
      <View style={[k.td, { width: `${COLONNES[2]}%`, alignItems: 'center' }]}>
        <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 19, lineHeight: 1.1 }}>{scoreBrut(risque)}</Text>
        <Text style={{ fontSize: 7.5, color: C.soft }}>G{risque.gravite} x P{risque.probabilite}</Text>
      </View>
      <View style={[k.td, { width: `${COLONNES[3]}%` }]}><Score risque={risque} /></View>
    </View>
  );
}

/** Une même action, même responsable et même échéance, ne forme qu'une ligne. */
function regrouperActions(risques: RisqueEvalue[]): RisqueEvalue[][] {
  const groupes = new Map<string, RisqueEvalue[]>();
  for (const r of risques) {
    if (!r.action?.label.trim()) continue;
    const cle = JSON.stringify([r.action.label.trim(), r.action.pilote.trim(), r.action.echeance]);
    groupes.set(cle, [...(groupes.get(cle) ?? []), r]);
  }
  return [...groupes.values()];
}

export function DuerpDocument({ doc }: { doc: DuerpDoc }) {
  const total = compterNiveaux(doc.risques);
  const tries = parPriorite(doc.risques);
  const actions = regrouperActions(tries);
  const nomUnite = (id: string) => doc.unites.find((u) => u.id === id)?.nom ?? '';
  const version = doc.revisions[doc.revisions.length - 1];
  const page = {
    titre: 'Document unique', sousTitre: doc.entreprise, pied: `${TITRE}, ${doc.entreprise}`,
    meta: [`Version ${version.version}`, pdfDate(version.date)],
  };

  return (
    <Document title={`${TITRE}, ${doc.entreprise}`} author={doc.entreprise} language="fr">
      <Couverture doc={doc} />

      <DocPage {...page}>
        <Text style={k.h1}>L'essentiel</Text>
        <Text>{pluriel(doc.risques.length, 'risque')} évalué{doc.risques.length > 1 ? 's' : ''} dans {pluriel(doc.unites.length, 'unité')} de travail, {pluriel(actions.length, 'action')} de prévention prévue{actions.length > 1 ? 's' : ''}.</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          {NIVEAUX_DU_PLUS_GRAVE.map((n) => (
            <View key={n.id} style={{ flex: 1, backgroundColor: n.bg, borderWidth: 0.75, borderColor: n.border, borderRadius: 4, padding: 9 }}>
              <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 27, lineHeight: 1.1, color: n.color }}>{total[n.id]}</Text>
              <Text style={{ color: n.color, fontWeight: 600 }}>{n.label}</Text>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 22 }}>
          <View style={{ width: 266 }}>
            <H2>Risques avant protection</H2>
            <Matrice risques={doc.risques} />
          </View>
          <View style={{ flex: 1 }}>
            <H2>À traiter en premier</H2>
            {tries.slice(0, 5).map((r) => (
              <View key={r.id} style={{ flexDirection: 'row', marginBottom: 6 }}>
                <Text style={{ width: 24, fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 15, lineHeight: 1.1, color: niveauDe(r).color }}>{scoreResiduel(r)}</Text>
                <View style={{ flex: 1 }}><Text style={{ fontWeight: 600 }}>{pdfText(r.danger)}</Text><Text style={{ fontSize: 8.5, color: C.soft }}>{pdfText(nomUnite(r.uniteId))}</Text></View>
              </View>
            ))}
          </View>
        </View>
        <H2>Unités de travail</H2>
        <Tableau entetes={['Unité de travail', 'Personnes', 'Risques', 'Niveau le plus élevé']} largeurs={[46, 14, 14, 26]}
          lignes={doc.unites.map((u) => {
            const siens = tries.filter((r) => r.uniteId === u.id);
            return [u.nom, String(u.effectif), String(siens.length), siens[0] ? niveauDe(siens[0]).label : ''];
          })} />
        <H2>Comment les risques sont notés</H2>
        <Text>Chaque risque reçoit une gravité et une probabilité de 1 à 4, comme s'il n'existait aucune protection. Leur produit donne la note avant protection. Elle est ensuite réduite selon les protections en place : la protection collective compte le plus, puis l'organisation et la formation, puis l'équipement individuel.</Text>
        <Text style={{ marginTop: 4 }}>De 1 à 4 : acceptable. De 5 à 8 : à surveiller. De 9 à 12 : action requise. À partir de 13 : inacceptable.</Text>
      </DocPage>

      <DocPage {...page}>
        <Text style={k.h1}>Évaluation par unité de travail</Text>
        {doc.unites.map((u) => (
          <View key={u.id}>
            <Text style={k.h2} minPresenceAhead={110}>{pdfText(u.nom)} ({pluriel(u.effectif, 'personne')})</Text>
            <View style={k.th} fixed>
              {['Danger et conséquences', 'Protections en place', 'Avant', 'Après protection'].map((t, i) => (
                <Text key={t} style={[k.td, { width: `${COLONNES[i]}%`, textAlign: i > 1 ? 'center' : 'left' }]}>{t}</Text>
              ))}
            </View>
            {tries.filter((r) => r.uniteId === u.id).map((r) => <LigneRisque key={r.id} risque={r} />)}
          </View>
        ))}
      </DocPage>

      <DocPage {...page}>
        <Text style={k.h1}>Plan d'actions de prévention</Text>
        <Tableau vide="Aucune action prévue." entetes={['Niveau', 'Action', 'Risque concerné', 'Responsable', 'Échéance', 'Fait le']} largeurs={[13, 31, 23, 14, 11, 8]}
          lignes={actions.map((g) => {
            const { label, pilote, echeance } = g[0].action!;
            const risques = [...new Set(g.map((r) => r.danger))].join(', ');
            const unites = [...new Set(g.map((r) => nomUnite(r.uniteId)))].join(', ');
            return [niveauDe(g[0]).label, label, `${risques} (${unites})`, pilote || 'À désigner', pdfDate(echeance) || 'À fixer', ''];
          })} />
        <H2>Vie du document</H2>
        <Puce>{"Ce document répond aux articles R4121-1 à R4121-4 du Code du travail."}</Puce>
        <Puce>{"Il est mis à jour au moins une fois par an à partir de 11 salariés, et lors de tout changement important ou de toute nouvelle information sur un risque."}</Puce>
        <Puce>{"Il est tenu à la disposition des salariés, des anciens salariés pour leur période d'activité, du CSE, de la médecine du travail et de l'inspection du travail."}</Puce>
        <Puce>{"Chaque version est conservée pendant 40 ans."}</Puce>
        <H2>Historique des versions</H2>
        <Tableau entetes={['Version', 'Date', 'Motif']} largeurs={[14, 18, 68]} lignes={doc.revisions.map((r) => [String(r.version), pdfDate(r.date), r.motif])} />
        <H2>Signatures</H2>
        <Signatures cases={[{ role: "L'employeur", nom: doc.responsable }, { role: 'Représentant des salariés' }]} />
      </DocPage>
    </Document>
  );
}

export function downloadDuerpPdf(doc: DuerpDoc): Promise<void> {
  const version = doc.revisions[doc.revisions.length - 1].version;
  return telechargerPdf(<DuerpDocument doc={doc} />, `${nomFichier('document-unique', doc.entreprise, `v${version}`)}.pdf`);
}
