import { Document, Text, View } from '@react-pdf/renderer';
import { C, DocPage, H2, k, pdfText } from '../../engine/pdf/kit';
import { computeRedundancy, getCoverageAlerts } from './matrice.utils';
import type { Comp, MatriceData } from './types';

const NIVEAUX = [
  { label: 'Non formé', bg: '#e6ebe7', color: C.soft },
  { label: 'En formation', bg: '#fde68a', color: '#78350f' },
  { label: 'Autonome', bg: '#8fc7a3', color: C.ink },
  { label: 'Expert', bg: C.green, color: C.white },
];
const COLONNES_PAR_PAGE = 10;
const LARGEUR_NOM = 134;
const LARGEUR_COL = 63;

function decouper<T>(liste: T[], taille: number): T[][] {
  return Array.from({ length: Math.ceil(liste.length / taille) }, (_, i) => liste.slice(i * taille, (i + 1) * taille));
}

export function MatricePDF({ data }: { data: MatriceData }) {
  const { config, comps, employees } = data;
  const redondance = computeRedundancy(comps, employees);
  const alertes = getCoverageAlerts(comps, employees);
  const categorie = (c: Comp) => config.categories.find((x) => x.id === c.categoryId);
  const ordonnees = [
    ...config.categories.flatMap((cat) => comps.filter((c) => c.categoryId === cat.id)),
    ...comps.filter((c) => !categorie(c)),
  ];
  const page = { titre: config.docTitle, sousTitre: config.company, meta: [new Date().toLocaleDateString('fr-FR')], pied: `${config.docTitle}, ${config.company}. Usage interne` };
  const compteurs = [
    { n: employees.length, label: `Collaborateur${employees.length > 1 ? 's' : ''}`, alerte: false },
    { n: comps.length, label: `Compétence${comps.length > 1 ? 's' : ''}`, alerte: false },
    { n: alertes.length, label: `Alerte${alertes.length > 1 ? 's' : ''}`, alerte: alertes.length > 0 },
  ];

  return (
    <Document title={config.docTitle} author={config.company} language="fr">
      {(comps.length && employees.length ? decouper(ordonnees, COLONNES_PAR_PAGE) : []).map((cols, n) => (
        <DocPage key={n} orientation="landscape" {...page}>
          <View style={{ flexDirection: 'row', gap: 14, marginBottom: 9 }}>
            {NIVEAUX.map((l, i) => (
              <View key={l.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Text style={{ width: 17, textAlign: 'center', fontWeight: 700, backgroundColor: l.bg, color: l.color, borderRadius: 2 }}>{i}</Text>
                <Text>{l.label}</Text>
              </View>
            ))}
          </View>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'stretch' }} fixed>
              <Text style={{ width: LARGEUR_NOM, fontWeight: 700, paddingTop: 14 }}>Collaborateur</Text>
              {cols.map((c) => (
                <View key={c.id} style={{ width: LARGEUR_COL - 2, marginRight: 2, padding: 4, backgroundColor: C.paper, borderTopWidth: 4, borderTopColor: categorie(c)?.color ?? C.soft }}>
                  <Text style={{ fontSize: 7, lineHeight: 1.1, color: C.soft }}>{pdfText(categorie(c)?.name ?? '')}</Text>
                  <Text style={{ fontSize: 8, lineHeight: 1.15, fontWeight: 700 }}>{pdfText(c.name)}</Text>
                  {c.isKey ? <Text style={{ fontSize: 7, lineHeight: 1.1, color: C.red, fontWeight: 600 }}>Poste clé</Text> : null}
                </View>
              ))}
            </View>
            {employees.map((e) => (
              <View key={e.id} style={{ flexDirection: 'row', marginTop: 2, alignItems: 'stretch' }} wrap={false}>
                <View style={{ width: LARGEUR_NOM, paddingVertical: 3, paddingRight: 6 }}>
                  <Text style={{ fontSize: 9.5, fontWeight: 600, lineHeight: 1.2 }}>{pdfText(e.name)}{e.isAbsent ? ' (absent)' : ''}</Text>
                  <Text style={{ fontSize: 8, lineHeight: 1.2, color: C.soft }}>{pdfText(e.role)}</Text>
                </View>
                {cols.map((c) => {
                  const niveau = e.skills[c.id] ?? 0;
                  const l = NIVEAUX[niveau] ?? NIVEAUX[0];
                  return (
                    <View key={c.id} style={{ width: LARGEUR_COL - 2, marginRight: 2, backgroundColor: l.bg, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 15, lineHeight: 1, color: l.color }}>{niveau}</Text>
                    </View>
                  );
                })}
              </View>
            ))}
            <View style={{ flexDirection: 'row', marginTop: 6 }} wrap={false}>
              <Text style={{ width: LARGEUR_NOM, fontWeight: 700, paddingVertical: 4 }}>Personnes autonomes</Text>
              {cols.map((c) => {
                const nb = redondance[c.id] ?? 0;
                const manque = c.isKey && nb < c.minBackups;
                return (
                  <Text key={c.id} style={{ width: LARGEUR_COL - 2, marginRight: 2, paddingVertical: 4, textAlign: 'center', fontWeight: 700, backgroundColor: manque ? C.red : C.greenSoft, color: manque ? C.white : C.ink }}>
                    {c.isKey ? `${nb} sur ${c.minBackups}` : nb}
                  </Text>
                );
              })}
            </View>
          </View>
        </DocPage>
      ))}

      <DocPage {...page}>
        <Text style={k.h1}>Couverture des compétences</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {compteurs.map((c) => (
            <View key={c.label} style={{ flex: 1, backgroundColor: c.alerte ? '#fef2f2' : C.greenSoft, borderRadius: 4, padding: 9 }}>
              <Text style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 27, lineHeight: 1.1, color: c.alerte ? C.red : C.green }}>{c.n}</Text>
              <Text>{c.label}</Text>
            </View>
          ))}
        </View>
        <H2>Compétences à renforcer</H2>
        {alertes.length === 0 ? <Text>Tous les postes clés sont couverts.</Text> : alertes.map((a) => {
          const critique = a.status === 'critical';
          return (
            <View key={a.comp.id} wrap={false} style={{ backgroundColor: critique ? '#fef2f2' : '#fefce8', borderLeftWidth: 4, borderLeftColor: critique ? C.red : C.amber, padding: 7, marginBottom: 5 }}>
              <Text style={k.bold}>{pdfText(a.comp.name)} : {critique ? 'critique' : 'attention'}</Text>
              <Text>{pdfText(a.reason)}</Text>
              {a.availableEmployees.length > 0 ? <Text style={k.soft}>Disponibles : {pdfText(a.availableEmployees.map((e) => e.name).join(', '))}</Text> : null}
            </View>
          );
        })}
        <H2>Personnes autonomes par compétence</H2>
        {ordonnees.map((c) => {
          const nb = redondance[c.id] ?? 0;
          const part = employees.length ? Math.min(100, Math.round((nb / employees.length) * 100)) : 0;
          return (
            <View key={c.id} wrap={false} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
              <Text style={{ width: 160 }}>{pdfText(c.name)}</Text>
              <View style={{ flex: 1, height: 8, backgroundColor: C.paper, borderRadius: 2 }}>
                <View style={{ width: `${part}%`, height: 8, borderRadius: 2, backgroundColor: c.isKey && nb < c.minBackups ? C.red : C.green }} />
              </View>
              <Text style={{ width: 52, textAlign: 'right' }}>{nb} sur {employees.length}</Text>
            </View>
          );
        })}
      </DocPage>
    </Document>
  );
}
