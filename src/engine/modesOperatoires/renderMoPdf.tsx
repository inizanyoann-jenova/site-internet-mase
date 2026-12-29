import { Document, Text, View } from '@react-pdf/renderer';
import type { ModeOperatoire, PhaseStep } from '../../types/modesOperatoires';
import { OPERATION_TYPE_LABELS } from '../../types/modesOperatoires';
import { C, DocPage, H2, Puce, Signatures, Tableau, k, nomFichier, pdfDate, pdfText, telechargerPdf } from '../pdf/kit';

const STATUTS: Record<ModeOperatoire['status'], string> = { brouillon: 'Brouillon', valide: 'Validé', archive: 'Archivé' };

function Liste({ titre, items }: { titre: string; items: string[] }) {
  if (items.length === 0) return null;
  return <View><H2>{titre}</H2>{items.map((t, i) => <Puce key={i}>{t}</Puce>)}</View>;
}

function Phase({ titre, etapes }: { titre: string; etapes: PhaseStep[] }) {
  if (etapes.length === 0) return null;
  return (
    <View style={{ marginBottom: 8 }}>
      <Text style={{ backgroundColor: C.ink, color: C.white, fontWeight: 700, padding: 6 }} minPresenceAhead={40}>{titre}</Text>
      {etapes.map((e) => {
        const detail = [e.acteur, e.outil].filter(Boolean).join(', ');
        return (
          <View key={e.id} wrap={false} style={[k.tr, { padding: 6, alignItems: 'flex-start' }, e.critique ? { backgroundColor: '#fef2f2' } : {}]}>
            <Text style={{ width: 22, fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 14, lineHeight: 1.1, color: e.critique ? C.red : C.green }}>{e.ordre}</Text>
            <View style={{ flex: 1 }}>
              <Text>{pdfText(e.consigne)}</Text>
              {detail ? <Text style={{ fontSize: 8.5, color: C.soft }}>{pdfText(detail)}</Text> : null}
            </View>
            <View style={{ width: 84, alignItems: 'flex-end', gap: 2 }}>
              {e.critique ? <Text style={[k.badge, { backgroundColor: C.red, color: C.white }]}>Étape critique</Text> : null}
              {e.pointControle ? <Text style={[k.badge, { backgroundColor: C.amber, color: C.ink }]}>Point de contrôle</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function MoPdfDocument({ mo }: { mo: ModeOperatoire }) {
  const type = OPERATION_TYPE_LABELS[mo.operationType] ?? mo.operationType;
  const epis = mo.epis.filter((e) => e.obligatoire);
  return (
    <Document title={`Mode opératoire ${mo.title}`} language="fr">
      <DocPage titre={mo.title} sousTitre={`Mode opératoire, ${type}`} pied={['Mode opératoire', mo.reference, `révision ${(mo.revisionFrequency ?? 'annuelle').toLowerCase()}`].filter(Boolean).join(', ')}
        meta={[[mo.reference, mo.version].filter(Boolean).join(', '), `${pdfDate(mo.documentDate)}, ${STATUTS[mo.status] ?? mo.status}`]}>
        <View style={{ flexDirection: 'row', gap: 18 }}>
          <View style={{ flex: 1 }}>
            <Liste titre="Risques" items={mo.consignesSSE.risques} />
            <Liste titre="Permis nécessaires" items={mo.consignesSSE.permisRequis} />
            <Liste titre="Habilitations" items={mo.habilitations.length ? [mo.habilitations.join(', ')] : []} />
          </View>
          <View style={{ flex: 1 }}>
            <Liste titre="Équipements obligatoires" items={epis.map((e) => (e.norme ? `${e.designation} (${e.norme})` : e.designation))} />
          </View>
        </View>
        <Liste titre="Règles de sécurité" items={mo.consignesSSE.reglesSecurite} />
        <Liste titre="Protection de l'environnement" items={mo.consignesSSE.consignesEnv} />

        <H2>Déroulement</H2>
        <Phase titre="Préparer" etapes={mo.phases.preparation} />
        <Phase titre="Réaliser" etapes={mo.phases.execution} />
        <Phase titre="Terminer" etapes={mo.phases.finTache} />

        {mo.urgences.length > 0 ? <H2>En cas d'urgence</H2> : null}
        {mo.urgences.map((u) => (
          <View key={u.id} wrap={false} style={{ backgroundColor: '#fef2f2', borderLeftWidth: 4, borderLeftColor: C.red, padding: 8, marginBottom: 6 }}>
            <Text style={{ fontWeight: 700, color: C.red }}>{pdfText(u.scenario)}</Text>
            <Text>{pdfText(u.conduite)}</Text>
            {u.contacts.map((c) => (
              <Text key={c.id} style={k.bold}>{pdfText([c.role, c.nom].filter(Boolean).join(', '))} : {pdfText(c.telephone)}</Text>
            ))}
          </View>
        ))}
        {mo.pointRassemblement ? <Text><Text style={k.bold}>Point de rassemblement : </Text>{pdfText(mo.pointRassemblement)}</Text> : null}

        <H2>Approbation</H2>
        <Signatures cases={mo.approvers} />
        {mo.revisions.length > 0 ? <H2>Historique des versions</H2> : null}
        {mo.revisions.length > 0 ? <Tableau entetes={['Version', 'Date', 'Auteur', 'Modification']} largeurs={[13, 17, 25, 45]} lignes={mo.revisions.map((r) => [r.version, pdfDate(r.date), r.auteur, r.nature])} /> : null}
      </DocPage>
    </Document>
  );
}

export function downloadMoPdf(mo: ModeOperatoire): Promise<void> {
  return telechargerPdf(<MoPdfDocument mo={mo} />, `${nomFichier('mode-operatoire', mo.title, mo.reference, mo.version)}.pdf`);
}
