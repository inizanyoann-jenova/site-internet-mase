# Modes Opératoires — Plan C : Étapes 5-7, PDF, IA, Mode terrain, Navigation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Prérequis :** Plans A et B terminés et validés (types, hook, table, wizard étapes 1-4 + SVG fonctionnels).

**Goal:** Compléter le module avec les étapes 5-7 du wizard (Urgences, Approbation, Export), le moteur PDF A4, l'Edge Function IA `ai-suggest-mo`, le mode suivi terrain interactif, et l'intégration dans la navigation (HomePage, DashboardLanding, DashboardSidebar).

**Architecture:** PDF via `@react-pdf/renderer` côté client (même pattern que `renderProcedurePdf.tsx`). Mode terrain = route dédiée `/modes-operatoires/:id/terrain` avec état de progression en `localStorage`. Edge Function Deno `ai-suggest-mo` calquée sur `ai-suggest-procedure`.

**Tech Stack:** @react-pdf/renderer, Deno (Supabase Edge Functions), Mistral API, react-router-dom v7, localStorage

---

### Task 1 : Étape 5 — Situations d'urgence `MoStep5Urgences`

**Files:**
- Create: `src/components/modes-operatoires/wizard/MoStep5Urgences.tsx`

- [ ] **Step 1 : Créer l'étape**

```tsx
// src/components/modes-operatoires/wizard/MoStep5Urgences.tsx
import { useState } from 'react';
import type { MoWizardStepProps } from './MoWizard';
import type { SituationUrgence, ContactUrgence } from '../../../types/modesOperatoires';

function ContactRow({ contact, onChange, onDelete }: {
  contact: ContactUrgence;
  onChange: (c: ContactUrgence) => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <input
        value={contact.role}
        onChange={(e) => onChange({ ...contact, role: e.target.value })}
        placeholder="Rôle (ex : SAMU)"
        className="flex-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm outline-none"
      />
      <input
        value={contact.telephone}
        onChange={(e) => onChange({ ...contact, telephone: e.target.value })}
        placeholder="Téléphone"
        className="w-28 rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm outline-none"
      />
      <button onClick={onDelete} className="text-gray-300 hover:text-red-400">×</button>
    </div>
  );
}

function SituationCard({ situation, onChange, onDelete }: {
  situation: SituationUrgence;
  onChange: (s: SituationUrgence) => void;
  onDelete: () => void;
}) {
  const addContact = () => {
    onChange({
      ...situation,
      contacts: [...situation.contacts, { id: crypto.randomUUID(), role: '', telephone: '' }],
    });
  };

  const updateContact = (idx: number, c: ContactUrgence) => {
    const next = [...situation.contacts];
    next[idx] = c;
    onChange({ ...situation, contacts: next });
  };

  const deleteContact = (idx: number) => {
    onChange({ ...situation, contacts: situation.contacts.filter((_, i) => i !== idx) });
  };

  return (
    <div className="rounded-xl border border-red-100 bg-red-50 p-4">
      <div className="mb-3 flex items-start justify-between gap-2">
        <input
          value={situation.scenario}
          onChange={(e) => onChange({ ...situation, scenario: e.target.value })}
          placeholder="Scénario d'urgence (ex : Chute de hauteur)"
          className="flex-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-semibold outline-none"
        />
        <button onClick={onDelete} className="text-red-300 hover:text-red-500 flex-shrink-0">✕</button>
      </div>

      <textarea
        value={situation.conduite}
        onChange={(e) => onChange({ ...situation, conduite: e.target.value })}
        placeholder="Conduite à tenir (numérotez les étapes)"
        rows={3}
        className="mb-3 w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-sm outline-none resize-none"
      />

      <div className="space-y-2 mb-2">
        {situation.contacts.map((c, i) => (
          <ContactRow
            key={c.id}
            contact={c}
            onChange={(updated) => updateContact(i, updated)}
            onDelete={() => deleteContact(i)}
          />
        ))}
      </div>
      <button onClick={addContact} className="text-xs text-red-400 hover:text-red-600">+ Contact d'urgence</button>
    </div>
  );
}

export default function MoStep5Urgences({ state, update, onNext, onBack, isSaving, mo }: MoWizardStepProps) {
  const [aiLoading, setAiLoading] = useState(false);

  const urgences = state.urgences;

  const addSituation = () => {
    update({
      urgences: [...urgences, {
        id: crypto.randomUUID(),
        scenario: '',
        conduite: '',
        contacts: [
          { id: crypto.randomUUID(), role: 'SAMU', telephone: '15' },
          { id: crypto.randomUUID(), role: 'Pompiers', telephone: '18' },
        ],
      }],
    });
  };

  const updateSituation = (idx: number, s: SituationUrgence) => {
    const next = [...urgences];
    next[idx] = s;
    update({ urgences: next });
  };

  const deleteSituation = (idx: number) => {
    update({ urgences: urgences.filter((_, i) => i !== idx) });
  };

  const handleAiSuggest = async () => {
    setAiLoading(true);
    try {
      const result = await mo.callAiSuggest({
        questionType: 'urgences',
        operationType: state.operationType,
        title: state.title,
      });
      try {
        const parsed = JSON.parse(result.suggestion) as Array<{ scenario: string; conduite: string }>;
        if (Array.isArray(parsed)) {
          const newUrgences: SituationUrgence[] = parsed.map((u) => ({
            id: crypto.randomUUID(),
            scenario: u.scenario ?? '',
            conduite: u.conduite ?? '',
            contacts: [
              { id: crypto.randomUUID(), role: 'SAMU', telephone: '15' },
              { id: crypto.randomUUID(), role: 'Pompiers', telephone: '18' },
            ],
          }));
          update({ urgences: newUrgences });
        }
      } catch {
        console.warn('AI urgences response not parseable');
      }
    } catch (e) {
      console.error('AI suggest urgences error:', e);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-gray-900">Étape 5 — Situations d'urgence</h2>
          <p className="mt-1 text-sm text-gray-400">Scénarios d'urgence, conduite à tenir et contacts.</p>
        </div>
        <button
          onClick={handleAiSuggest}
          disabled={aiLoading}
          className="rounded-xl border border-purple-200 bg-purple-50 px-4 py-2 text-sm font-semibold text-purple-700 hover:bg-purple-100 disabled:opacity-40"
        >
          {aiLoading ? '⏳ IA génère…' : '✨ Générer par IA'}
        </button>
      </div>

      <div className="space-y-4 mb-4">
        {urgences.map((u, i) => (
          <SituationCard
            key={u.id}
            situation={u}
            onChange={(updated) => updateSituation(i, updated)}
            onDelete={() => deleteSituation(i)}
          />
        ))}
      </div>

      {urgences.length === 0 && (
        <div className="mb-4 rounded-xl border-2 border-dashed border-gray-200 p-8 text-center text-sm text-gray-400">
          Aucun scénario. Utilisez l'IA ou ajoutez manuellement.
        </div>
      )}

      <button
        onClick={addSituation}
        className="mb-6 w-full rounded-xl border border-dashed border-red-200 py-2.5 text-sm text-red-400 hover:border-red-300 transition"
      >
        + Ajouter un scénario d'urgence
      </button>

      <div className="mb-8">
        <label className="mb-1.5 block text-sm font-semibold text-gray-700">Point de rassemblement</label>
        <input
          value={state.pointRassemblement ?? ''}
          onChange={(e) => update({ pointRassemblement: e.target.value })}
          placeholder="Ex : Parking principal — entrée site"
          className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-orange-300"
        />
      </div>

      <div className="flex justify-between">
        <button onClick={onBack} className="rounded-xl border border-gray-200 px-6 py-2.5 text-sm font-semibold text-gray-600 hover:border-gray-300">← Précédent</button>
        <button
          onClick={() => onNext()}
          disabled={isSaving}
          className="rounded-2xl px-8 py-3 font-bold text-white shadow transition hover:opacity-90 disabled:opacity-40"
          style={{ backgroundColor: 'var(--mase-primary)' }}
        >
          {isSaving ? 'Sauvegarde…' : 'Suivant →'}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2 : TypeScript compile check**

Run: `npx tsc --noEmit`
Expected: aucune erreur

- [ ] **Step 3 : Brancher l'étape dans `MoWizard.tsx`**

Dans `src/components/modes-operatoires/wizard/MoWizard.tsx` :
- Ajouter l'import : `import MoStep5Urgences from './MoStep5Urgences';`
- Remplacer le bloc `{step === 5 && ...placeholder...}` par :
```tsx
{step === 5 && <MoStep5Urgences {...stepProps} />}
```

- [ ] **Step 4 : Commit**

```bash
git add src/components/modes-operatoires/wizard/MoStep5Urgences.tsx src/components/modes-operatoires/wizard/MoWizard.tsx
git commit -m "feat(mo): add MoStep5Urgences wizard step with AI suggest"
```

---

### Task 2 : Étape 6 — Approbation & Révisions `MoStep6Approbation`

**Files:**
- Create: `src/components/modes-operatoires/wizard/MoStep6Approbation.tsx`

- [ ] **Step 1 : Créer l'étape**

```tsx
// src/components/modes-operatoires/wizard/MoStep6Approbation.tsx
import type { MoWizardStepProps } from './MoWizard';
import type { Approver, Revision } from '../../../types/procedures';

export default function MoStep6Approbation({ state, update, onNext, onBack, isSaving }: MoWizardStepProps) {
  const approvers = state.approvers;
  const revisions = state.revisions;

  const updateApprover = (idx: number, patch: Partial<Approver>) => {
    const next = [...approvers];
    next[idx] = { ...next[idx], ...patch };
    update({ approvers: next });
  };

  const addRevision = () => {
    update({
      revisions: [...revisions, {
        id: crypto.randomUUID(),
        version: `V${(revisions.length + 1)}.0`,
        date: new Date().toISOString().split('T')[0],
        auteur: '',
        nature: '',
      }],
    });
  };

  const updateRevision = (idx: number, patch: Partial<Revision>) => {
    const next = [...revisions];
    next[idx] = { ...next[idx], ...patch };
    update({ revisions: next });
  };

  const deleteRevision = (idx: number) => {
    if (revisions.length <= 1) return;
    update({ revisions: revisions.filter((_, i) => i !== idx) });
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-8">
      <h2 className="mb-6 text-xl font-black text-gray-900">Étape 6 — Approbation & Révisions</h2>

      {/* Approbateurs */}
      <div className="mb-8">
        <label className="mb-3 block text-sm font-semibold text-gray-700">Tableau d'approbation</label>
        <div className="rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500">Rôle</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500">Nom</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500">Date</th>
              </tr>
            </thead>
            <tbody>
              {approvers.map((a, i) => (
                <tr key={a.id} className="border-b border-gray-50">
                  <td className="px-4 py-2.5">
                    <span className="text-sm font-medium text-gray-700">{a.role}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      value={a.nom}
                      onChange={(e) => updateApprover(i, { nom: e.target.value })}
                      placeholder="Nom Prénom"
                      className="w-full bg-transparent text-sm outline-none placeholder-gray-300"
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      type="date"
                      value={a.date ?? ''}
                      onChange={(e) => updateApprover(i, { date: e.target.value })}
                      className="bg-transparent text-sm outline-none"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Fréquence de révision */}
      <div className="mb-8">
        <label className="mb-1.5 block text-sm font-semibold text-gray-700">Fréquence de révision recommandée</label>
        <div className="flex gap-2">
          {['Annuelle', 'Biannuelle', 'Triennale', 'Sur événement'].map((f) => (
            <button
              key={f}
              onClick={() => update({ revisionFrequency: f })}
              className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                state.revisionFrequency === f
                  ? 'border-orange-400 bg-orange-50 text-orange-700'
                  : 'border-gray-200 text-gray-500 hover:border-gray-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Historique révisions */}
      <div className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <label className="text-sm font-semibold text-gray-700">Historique des révisions</label>
          <button
            onClick={addRevision}
            className="rounded-xl border border-gray-200 px-3 py-1 text-xs text-gray-500 hover:border-gray-300"
          >
            + Révision
          </button>
        </div>
        <div className="rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Version</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Date</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Auteur</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Nature de la modification</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {revisions.map((r, i) => (
                <tr key={r.id} className="border-b border-gray-50">
                  <td className="px-3 py-2">
                    <input
                      value={r.version}
                      onChange={(e) => updateRevision(i, { version: e.target.value })}
                      className="w-16 bg-transparent text-sm outline-none"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="date"
                      value={r.date}
                      onChange={(e) => updateRevision(i, { date: e.target.value })}
                      className="bg-transparent text-sm outline-none"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      value={r.auteur}
                      onChange={(e) => updateRevision(i, { auteur: e.target.value })}
                      placeholder="Nom"
                      className="w-full bg-transparent text-sm outline-none placeholder-gray-300"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      value={r.nature}
                      onChange={(e) => updateRevision(i, { nature: e.target.value })}
                      placeholder="Nature"
                      className="w-full bg-transparent text-sm outline-none placeholder-gray-300"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      onClick={() => deleteRevision(i)}
                      disabled={revisions.length <= 1}
                      className="text-gray-300 hover:text-red-400 disabled:opacity-20"
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-between">
        <button onClick={onBack} className="rounded-xl border border-gray-200 px-6 py-2.5 text-sm font-semibold text-gray-600 hover:border-gray-300">← Précédent</button>
        <button
          onClick={() => onNext()}
          disabled={isSaving}
          className="rounded-2xl px-8 py-3 font-bold text-white shadow transition hover:opacity-90 disabled:opacity-40"
          style={{ backgroundColor: 'var(--mase-primary)' }}
        >
          {isSaving ? 'Sauvegarde…' : 'Suivant →'}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2 : Brancher l'étape dans `MoWizard.tsx`**

Ajouter l'import : `import MoStep6Approbation from './MoStep6Approbation';`
Remplacer le bloc `{step === 6 && ...placeholder...}` par :
```tsx
{step === 6 && <MoStep6Approbation {...stepProps} />}
```

- [ ] **Step 3 : TypeScript compile check**

Run: `npx tsc --noEmit`
Expected: aucune erreur

- [ ] **Step 4 : Commit**

```bash
git add src/components/modes-operatoires/wizard/MoStep6Approbation.tsx src/components/modes-operatoires/wizard/MoWizard.tsx
git commit -m "feat(mo): add MoStep6Approbation wizard step"
```

---

### Task 3 : Moteur PDF `renderMoPdf.tsx`

**Files:**
- Create: `src/engine/modesOperatoires/renderMoPdf.tsx`

- [ ] **Step 1 : Créer le moteur PDF**

```tsx
// src/engine/modesOperatoires/renderMoPdf.tsx
import { Document, Page, Text, View, StyleSheet, pdf } from '@react-pdf/renderer';
import type { ModeOperatoire } from '../../types/modesOperatoires';
import { OPERATION_TYPE_LABELS } from '../../types/modesOperatoires';

function formatDate(iso: string): string {
  try { return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
  catch { return iso; }
}

const S = StyleSheet.create({
  page: { padding: 28, fontFamily: 'Helvetica', fontSize: 9, color: '#111827' },
  header: { marginBottom: 12, borderBottom: 2, borderBottomColor: '#1e3a8a', paddingBottom: 8 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 14, fontFamily: 'Helvetica-Bold', color: '#1e3a8a' },
  subtitle: { fontSize: 8, color: '#6b7280', marginTop: 2 },
  metaRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  metaBadge: { backgroundColor: '#f3f4f6', borderRadius: 4, padding: '3 6', fontSize: 8, color: '#374151' },
  section: { marginBottom: 10 },
  sectionTitle: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: '#1e3a8a', borderBottom: 1, borderBottomColor: '#dbeafe', paddingBottom: 3, marginBottom: 5 },
  row2: { flexDirection: 'row', gap: 8 },
  col: { flex: 1 },
  listItem: { flexDirection: 'row', marginBottom: 2 },
  bullet: { width: 10, fontSize: 8 },
  itemText: { flex: 1, fontSize: 8, lineHeight: 1.4 },
  tag: { backgroundColor: '#fee2e2', borderRadius: 3, padding: '2 4', fontSize: 7, color: '#991b1b', marginRight: 3, marginBottom: 3 },
  tagBlue: { backgroundColor: '#dbeafe', borderRadius: 3, padding: '2 4', fontSize: 7, color: '#1e3a8a', marginRight: 3, marginBottom: 3 },
  tagGreen: { backgroundColor: '#dcfce7', borderRadius: 3, padding: '2 4', fontSize: 7, color: '#14532d', marginRight: 3, marginBottom: 3 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 3 },
  table: { borderRadius: 4, border: 1, borderColor: '#e5e7eb', overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', backgroundColor: '#f9fafb', padding: '4 6' },
  tableRow: { flexDirection: 'row', borderTop: 1, borderTopColor: '#f3f4f6', padding: '4 6' },
  tableCell: { flex: 1, fontSize: 8 },
  tableCellBold: { flex: 1, fontSize: 8, fontFamily: 'Helvetica-Bold' },
  phaseHeader: { padding: '4 6', marginBottom: 2, borderRadius: 3 },
  phasePrep: { backgroundColor: '#dbeafe' },
  phaseExec: { backgroundColor: '#fef9c3' },
  phaseFin: { backgroundColor: '#dcfce7' },
  phaseLabel: { fontSize: 9, fontFamily: 'Helvetica-Bold' },
  stepRow: { flexDirection: 'row', padding: '3 6', borderBottom: 1, borderBottomColor: '#f3f4f6', alignItems: 'flex-start' },
  stepNum: { width: 16, fontSize: 8, color: '#6b7280' },
  stepConsigne: { flex: 1, fontSize: 8, lineHeight: 1.4 },
  stepCritique: { backgroundColor: '#fef2f2', borderLeft: 2, borderLeftColor: '#dc2626', paddingLeft: 4 },
  stepActeur: { width: 80, fontSize: 7, color: '#9ca3af' },
  footer: { marginTop: 16, borderTop: 1, borderTopColor: '#e5e7eb', paddingTop: 6, flexDirection: 'row', justifyContent: 'space-between' },
  footerText: { fontSize: 7, color: '#9ca3af' },
  approvalTable: { marginTop: 4 },
  approvalRow: { flexDirection: 'row', borderBottom: 1, borderBottomColor: '#f3f4f6', padding: '4 0' },
  approvalRole: { width: 80, fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#374151' },
  approvalNom: { flex: 1, fontSize: 8, color: '#374151' },
  approvalDate: { width: 70, fontSize: 8, color: '#6b7280' },
});

function PhaseSection({ label, steps, style }: { label: string; steps: ModeOperatoire['phases']['preparation']; style: object }) {
  if (steps.length === 0) return null;
  return (
    <View>
      <View style={[S.phaseHeader, style]}>
        <Text style={S.phaseLabel}>{label}</Text>
      </View>
      {steps.map((step) => (
        <View key={step.id} style={[S.stepRow, step.critique ? S.stepCritique : {}]}>
          <Text style={S.stepNum}>{step.ordre}.</Text>
          <View style={{ flex: 1 }}>
            <Text style={S.stepConsigne}>{step.consigne}</Text>
            {step.acteur && <Text style={{ fontSize: 7, color: '#9ca3af', marginTop: 1 }}>{step.acteur}</Text>}
          </View>
          {step.outil && <Text style={S.stepActeur}>{step.outil}</Text>}
        </View>
      ))}
    </View>
  );
}

function MoPdfDocument({ mo }: { mo: ModeOperatoire }) {
  const typeLabel = OPERATION_TYPE_LABELS[mo.operationType] ?? mo.operationType;

  return (
    <Document>
      <Page size="A4" style={S.page}>
        {/* En-tête */}
        <View style={S.header}>
          <View style={S.headerRow}>
            <View>
              <Text style={S.title}>{mo.title}</Text>
              <Text style={S.subtitle}>{typeLabel} — {mo.reference} — {mo.version}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 8, color: '#6b7280' }}>Date : {formatDate(mo.documentDate)}</Text>
              <Text style={{ fontSize: 8, color: '#6b7280', marginTop: 2 }}>Statut : {mo.status.toUpperCase()}</Text>
            </View>
          </View>
          <View style={S.tagsRow}>
            {mo.habilitations.map((h) => (
              <Text key={h} style={S.tagBlue}>{h}</Text>
            ))}
          </View>
        </View>

        {/* Consignes SSE */}
        <View style={S.row2}>
          <View style={S.col}>
            <View style={S.section}>
              <Text style={S.sectionTitle}>Risques identifiés</Text>
              {mo.consignesSSE.risques.map((r, i) => (
                <View key={i} style={S.listItem}>
                  <Text style={S.bullet}>•</Text>
                  <Text style={S.itemText}>{r}</Text>
                </View>
              ))}
            </View>
            <View style={S.section}>
              <Text style={S.sectionTitle}>Règles de sécurité</Text>
              {mo.consignesSSE.reglesSecurite.map((r, i) => (
                <View key={i} style={S.listItem}>
                  <Text style={S.bullet}>•</Text>
                  <Text style={S.itemText}>{r}</Text>
                </View>
              ))}
            </View>
          </View>
          <View style={S.col}>
            <View style={S.section}>
              <Text style={S.sectionTitle}>EPI obligatoires</Text>
              {mo.epis.filter((e) => e.obligatoire).map((e) => (
                <View key={e.id} style={S.listItem}>
                  <Text style={S.bullet}>☑</Text>
                  <Text style={S.itemText}>{e.designation}{e.norme ? ` (${e.norme})` : ''}</Text>
                </View>
              ))}
            </View>
            <View style={S.section}>
              <Text style={S.sectionTitle}>Permis requis</Text>
              <View style={S.tagsRow}>
                {mo.consignesSSE.permisRequis.map((p) => (
                  <Text key={p} style={S.tag}>{p}</Text>
                ))}
              </View>
            </View>
          </View>
        </View>

        {/* Phases de travail */}
        <View style={S.section}>
          <Text style={S.sectionTitle}>Phases de travail</Text>
          <PhaseSection label="PRÉPARATION" steps={mo.phases.preparation} style={S.phasePrep} />
          <PhaseSection label="EXÉCUTION" steps={mo.phases.execution} style={S.phaseExec} />
          <PhaseSection label="FIN DE TÂCHE" steps={mo.phases.finTache} style={S.phaseFin} />
        </View>

        {/* Urgences */}
        {mo.urgences.length > 0 && (
          <View style={S.section}>
            <Text style={S.sectionTitle}>Situations d'urgence</Text>
            {mo.urgences.map((u) => (
              <View key={u.id} style={{ marginBottom: 5, backgroundColor: '#fef2f2', borderRadius: 4, padding: '4 6' }}>
                <Text style={{ fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#991b1b', marginBottom: 2 }}>{u.scenario}</Text>
                <Text style={{ fontSize: 8, color: '#374151', lineHeight: 1.4 }}>{u.conduite}</Text>
                <View style={S.tagsRow}>
                  {u.contacts.map((c) => (
                    <Text key={c.id} style={S.tag}>{c.role} : {c.telephone}</Text>
                  ))}
                </View>
              </View>
            ))}
            {mo.pointRassemblement && (
              <Text style={{ fontSize: 8, color: '#374151', marginTop: 4 }}>
                ⚑ Point de rassemblement : {mo.pointRassemblement}
              </Text>
            )}
          </View>
        )}

        {/* Tableau d'approbation */}
        <View style={S.section}>
          <Text style={S.sectionTitle}>Approbation</Text>
          <View style={S.approvalTable}>
            {mo.approvers.map((a) => (
              <View key={a.id} style={S.approvalRow}>
                <Text style={S.approvalRole}>{a.role}</Text>
                <Text style={S.approvalNom}>{a.nom || '___________________'}</Text>
                <Text style={S.approvalDate}>{a.date ? formatDate(a.date) : '__________'}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Historique révisions */}
        {mo.revisions.length > 0 && (
          <View style={S.section}>
            <Text style={S.sectionTitle}>Historique des révisions</Text>
            <View style={S.table}>
              <View style={S.tableHeader}>
                <Text style={S.tableCellBold}>Version</Text>
                <Text style={S.tableCellBold}>Date</Text>
                <Text style={S.tableCellBold}>Auteur</Text>
                <Text style={[S.tableCellBold, { flex: 2 }]}>Nature</Text>
              </View>
              {mo.revisions.map((r) => (
                <View key={r.id} style={S.tableRow}>
                  <Text style={S.tableCell}>{r.version}</Text>
                  <Text style={S.tableCell}>{formatDate(r.date)}</Text>
                  <Text style={S.tableCell}>{r.auteur}</Text>
                  <Text style={[S.tableCell, { flex: 2 }]}>{r.nature}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Footer */}
        <View style={S.footer}>
          <Text style={S.footerText}>{mo.reference} — {mo.version} — Conforme MASE V2024 Chap. 3.3</Text>
          <Text style={S.footerText}>Révision : {mo.revisionFrequency ?? 'Annuelle'}</Text>
        </View>
      </Page>
    </Document>
  );
}

export async function downloadMoPdf(mo: ModeOperatoire): Promise<void> {
  const doc = <MoPdfDocument mo={mo} />;
  const blob = await pdf(doc).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${mo.reference ?? 'MO'}_${mo.version}_${mo.documentDate}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}
```

- [ ] **Step 2 : TypeScript compile check**

Run: `npx tsc --noEmit`
Expected: aucune erreur

- [ ] **Step 3 : Commit**

```bash
git add src/engine/modesOperatoires/renderMoPdf.tsx
git commit -m "feat(mo): add PDF renderer renderMoPdf"
```

---

### Task 4 : Étape 7 — Aperçu & Export `MoStep7Export`

**Files:**
- Create: `src/components/modes-operatoires/wizard/MoStep7Export.tsx`

- [ ] **Step 1 : Créer l'étape**

```tsx
// src/components/modes-operatoires/wizard/MoStep7Export.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { MoWizardStepProps } from './MoWizard';
import { downloadMoPdf } from '../../../engine/modesOperatoires/renderMoPdf';
import LogiTechnicienPreview from '../shared/LogiTechnicienPreview';
import { buildLogiTechnicienSVG } from '../../../engine/modesOperatoires/buildLogiTechnicienSVG';
import { OPERATION_TYPE_LABELS, OPERATION_TYPE_ICONS } from '../../../types/modesOperatoires';

export default function MoStep7Export({ state, update: _update, onNext, onBack, isSaving }: MoWizardStepProps) {
  const [downloading, setDownloading] = useState(false);
  const [activeTab, setActiveTab] = useState<'doc' | 'logi'>('doc');
  const navigate = useNavigate();

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await downloadMoPdf({
        ...state,
        id: state.savedDocId,
        documentDate: state.documentDate || new Date().toISOString().split('T')[0],
      });
    } catch (e) {
      console.error('PDF error:', e);
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadSvg = () => {
    const svg = buildLogiTechnicienSVG(state.phases.preparation, state.phases.execution, state.phases.finTache);
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${state.reference ?? 'MO'}_logigramme.svg`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleTerrainMode = () => {
    if (state.savedDocId) navigate(`/modes-operatoires/${state.savedDocId}/terrain`);
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-8">
      <h2 className="mb-2 text-xl font-black text-gray-900">Étape 7 — Aperçu & Export</h2>
      <p className="mb-6 text-sm text-gray-400">Vérifiez votre mode opératoire avant de le télécharger.</p>

      {/* Résumé */}
      <div className="mb-6 rounded-xl bg-gray-50 border border-gray-200 p-5">
        <div className="flex items-start gap-4">
          <span className="text-3xl">{OPERATION_TYPE_ICONS[state.operationType] ?? '📋'}</span>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-gray-900 text-lg">{state.title || 'Sans titre'}</div>
            <div className="text-sm text-gray-400">{OPERATION_TYPE_LABELS[state.operationType]} · {state.reference} · {state.version}</div>
            <div className="mt-3 grid grid-cols-4 gap-3 text-xs">
              <div className="rounded-lg bg-blue-50 border border-blue-100 p-2.5 text-center">
                <div className="font-bold text-blue-700 text-base">{state.epis.length}</div>
                <div className="text-blue-500">EPI</div>
              </div>
              <div className="rounded-lg bg-yellow-50 border border-yellow-100 p-2.5 text-center">
                <div className="font-bold text-yellow-700 text-base">{state.phases.preparation.length + state.phases.execution.length + state.phases.finTache.length}</div>
                <div className="text-yellow-600">Étapes</div>
              </div>
              <div className="rounded-lg bg-red-50 border border-red-100 p-2.5 text-center">
                <div className="font-bold text-red-700 text-base">{state.urgences.length}</div>
                <div className="text-red-500">Urgences</div>
              </div>
              <div className="rounded-lg bg-green-50 border border-green-100 p-2.5 text-center">
                <div className="font-bold text-green-700 text-base">{state.habilitations.length}</div>
                <div className="text-green-600">Habilitéations</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Onglets aperçu */}
      <div className="mb-4 flex gap-1 rounded-xl border border-gray-100 bg-gray-50 p-1">
        <button
          onClick={() => setActiveTab('doc')}
          className={`flex-1 rounded-lg py-1.5 text-sm font-semibold transition ${activeTab === 'doc' ? 'bg-white shadow text-gray-800' : 'text-gray-400'}`}
        >
          Document PDF
        </button>
        <button
          onClick={() => setActiveTab('logi')}
          className={`flex-1 rounded-lg py-1.5 text-sm font-semibold transition ${activeTab === 'logi' ? 'bg-white shadow text-gray-800' : 'text-gray-400'}`}
        >
          Logigramme terrain
        </button>
      </div>

      {activeTab === 'doc' && (
        <div className="mb-6 rounded-xl border border-gray-200 bg-gray-50 p-6 text-sm text-gray-500 italic text-center">
          Aperçu PDF disponible après téléchargement
        </div>
      )}

      {activeTab === 'logi' && (
        <div className="mb-6">
          <LogiTechnicienPreview
            preparation={state.phases.preparation}
            execution={state.phases.execution}
            finTache={state.phases.finTache}
            className="max-h-80"
          />
          <div className="mt-3 flex gap-3">
            <button
              onClick={handleDownloadSvg}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm text-gray-600 hover:border-gray-300"
            >
              ↓ Télécharger SVG
            </button>
            {state.savedDocId && (
              <button
                onClick={handleTerrainMode}
                className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-100"
              >
                📱 Mode terrain →
              </button>
            )}
          </div>
        </div>
      )}

      {/* Actions export */}
      <div className="mb-8 flex flex-col gap-3 sm:flex-row">
        <button
          onClick={handleDownloadPdf}
          disabled={downloading}
          className="flex-1 rounded-2xl py-3 font-bold text-white shadow transition hover:opacity-90 disabled:opacity-40"
          style={{ backgroundColor: 'var(--mase-primary)' }}
        >
          {downloading ? '⏳ Génération…' : '↓ Télécharger PDF A4'}
        </button>
        {state.savedDocId && (
          <button
            onClick={handleTerrainMode}
            className="rounded-2xl border-2 border-orange-300 px-6 py-3 font-bold text-orange-700 transition hover:bg-orange-50"
          >
            📱 Ouvrir en mode terrain
          </button>
        )}
      </div>

      <div className="flex justify-between">
        <button onClick={onBack} className="rounded-xl border border-gray-200 px-6 py-2.5 text-sm font-semibold text-gray-600 hover:border-gray-300">← Précédent</button>
        <button
          onClick={() => onNext()}
          disabled={isSaving}
          className="rounded-2xl px-8 py-3 font-bold text-white shadow transition hover:opacity-90 disabled:opacity-40"
          style={{ backgroundColor: 'var(--mase-primary)' }}
        >
          {isSaving ? 'Sauvegarde…' : 'Terminer ✓'}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2 : Brancher l'étape dans `MoWizard.tsx`**

Ajouter l'import : `import MoStep7Export from './MoStep7Export';`
Remplacer le bloc `{step === 7 && ...placeholder...}` par :
```tsx
{step === 7 && <MoStep7Export {...stepProps} />}
```

- [ ] **Step 3 : TypeScript compile check**

Run: `npx tsc --noEmit`
Expected: aucune erreur

- [ ] **Step 4 : Commit**

```bash
git add src/engine/modesOperatoires/renderMoPdf.tsx src/components/modes-operatoires/wizard/MoStep7Export.tsx src/components/modes-operatoires/wizard/MoWizard.tsx
git commit -m "feat(mo): add MoStep7Export with PDF download and terrain mode link"
```

---

### Task 5 : Mode suivi terrain `LogiTechnicienTerrainPage`

**Files:**
- Create: `src/pages/LogiTechnicienTerrainPage.tsx`

- [ ] **Step 1 : Créer la page terrain**

```tsx
// src/pages/LogiTechnicienTerrainPage.tsx
import { useContext, useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { SessionContext } from '../contexts/SessionContext';
import { useModeOperatoire } from '../hooks/useModeOperatoire';
import type { ModeOperatoire, PhaseStep } from '../types/modesOperatoires';
import { OPERATION_TYPE_LABELS, OPERATION_TYPE_ICONS } from '../types/modesOperatoires';

type PhaseKey = 'preparation' | 'execution' | 'finTache';

const PHASE_CONFIG: { key: PhaseKey; label: string; color: string; bg: string }[] = [
  { key: 'preparation', label: 'Préparation', color: 'text-blue-700', bg: 'bg-blue-50' },
  { key: 'execution', label: 'Exécution', color: 'text-yellow-700', bg: 'bg-yellow-50' },
  { key: 'finTache', label: 'Fin de tâche', color: 'text-green-700', bg: 'bg-green-50' },
];

function getStorageKey(moId: string) {
  return `mo-terrain-progress-${moId}`;
}

export default function LogiTechnicienTerrainPage() {
  const session = useContext(SessionContext) as Session | null;
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const mo = useModeOperatoire(session);
  const [doc, setDoc] = useState<ModeOperatoire | null>(null);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!id || mo.isLoading) return;
    const found = mo.docs.find((d) => d.id === id);
    if (found) {
      setDoc(found);
      // Restore progress from localStorage
      try {
        const saved = localStorage.getItem(getStorageKey(id));
        if (saved) setChecked(JSON.parse(saved));
      } catch { /* ignore */ }
    }
  }, [id, mo.docs, mo.isLoading]);

  const allSteps = useMemo(() => {
    if (!doc) return [];
    return [
      ...doc.phases.preparation,
      ...doc.phases.execution,
      ...doc.phases.finTache,
    ];
  }, [doc]);

  const totalSteps = allSteps.length;
  const completedSteps = Object.values(checked).filter(Boolean).length;

  const toggle = (stepId: string) => {
    const next = { ...checked, [stepId]: !checked[stepId] };
    setChecked(next);
    if (id) localStorage.setItem(getStorageKey(id), JSON.stringify(next));
  };

  const reset = () => {
    setChecked({});
    if (id) localStorage.removeItem(getStorageKey(id));
  };

  const hasUncheckedCritical = allSteps.some((s) => s.critique && !checked[s.id]);

  if (!session) {
    navigate('/modes-operatoires');
    return null;
  }

  if (mo.isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-400">Chargement…</div>
    );
  }

  if (!doc) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-400 mb-4">Mode opératoire introuvable</div>
          <button onClick={() => navigate('/modes-operatoires/nouveau')} className="rounded-xl px-4 py-2 text-sm font-semibold text-white" style={{ backgroundColor: 'var(--mase-primary)' }}>
            Retour à la liste
          </button>
        </div>
      </div>
    );
  }

  function PhaseBlock({ phase }: { phase: typeof PHASE_CONFIG[number] }) {
    const steps = doc!.phases[phase.key];
    if (steps.length === 0) return null;
    return (
      <div className={`mb-4 rounded-2xl border border-gray-200 overflow-hidden`}>
        <div className={`${phase.bg} px-5 py-3`}>
          <span className={`text-sm font-bold uppercase tracking-wide ${phase.color}`}>{phase.label}</span>
        </div>
        <div className="divide-y divide-gray-100">
          {steps.map((step: PhaseStep) => {
            const isChecked = !!checked[step.id];
            return (
              <button
                key={step.id}
                onClick={() => toggle(step.id)}
                className={`w-full flex items-start gap-4 px-5 py-4 text-left transition ${
                  isChecked ? 'bg-gray-50' : step.critique ? 'bg-red-50' : 'bg-white'
                } hover:bg-gray-100`}
              >
                <div className={`mt-0.5 flex-shrink-0 h-6 w-6 rounded-full border-2 flex items-center justify-center transition ${
                  isChecked ? 'bg-green-500 border-green-500' : step.critique ? 'border-red-400' : 'border-gray-300'
                }`}>
                  {isChecked && (
                    <svg viewBox="0 0 12 12" className="w-4 h-4 text-white">
                      <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round"/>
                    </svg>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-medium leading-relaxed ${isChecked ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                    <span className="mr-2 text-gray-400 text-xs">{step.ordre}.</span>
                    {step.consigne}
                  </div>
                  {step.acteur && <div className="text-xs text-gray-400 mt-0.5">{step.acteur}</div>}
                </div>
                {step.critique && !isChecked && (
                  <span className="flex-shrink-0 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-600">CRITIQUE</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header fixe */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-5 py-4 shadow-sm">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-2xl">{OPERATION_TYPE_ICONS[doc.operationType] ?? '📋'}</span>
            <div className="min-w-0">
              <div className="font-bold text-gray-900 truncate text-sm">{doc.title}</div>
              <div className="text-xs text-gray-400">{OPERATION_TYPE_LABELS[doc.operationType]} · {doc.reference}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <button onClick={reset} className="text-xs text-gray-400 hover:text-gray-600 border border-gray-200 rounded-lg px-2.5 py-1">
              Réinitialiser
            </button>
            <button
              onClick={() => navigate(`/modes-operatoires/nouveau`)}
              className="text-xs font-semibold text-white rounded-lg px-3 py-1.5"
              style={{ backgroundColor: 'var(--mase-primary)' }}
            >
              ← Retour
            </button>
          </div>
        </div>

        {/* Barre de progression */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-3 rounded-full bg-gray-200 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${totalSteps > 0 ? (completedSteps / totalSteps) * 100 : 0}%`, backgroundColor: 'var(--mase-primary)' }}
            />
          </div>
          <span className={`text-sm font-bold flex-shrink-0 ${completedSteps === totalSteps && totalSteps > 0 ? 'text-green-600' : 'text-gray-700'}`}>
            {completedSteps}/{totalSteps}
          </span>
        </div>

        {hasUncheckedCritical && (
          <div className="mt-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
            ⚠ Des étapes critiques ne sont pas encore cochées
          </div>
        )}
      </div>

      {/* Contenu */}
      <div className="mx-auto max-w-xl px-4 py-6">
        {PHASE_CONFIG.map((phase) => <PhaseBlock key={phase.key} phase={phase} />)}

        {/* Urgences */}
        {doc.urgences.length > 0 && (
          <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 overflow-hidden">
            <div className="bg-red-100 px-5 py-3">
              <span className="text-sm font-bold uppercase tracking-wide text-red-700">Urgences</span>
            </div>
            <div className="px-5 py-4 space-y-4">
              {doc.urgences.map((u) => (
                <div key={u.id}>
                  <div className="font-semibold text-red-800 text-sm mb-1">{u.scenario}</div>
                  <div className="text-xs text-red-700 whitespace-pre-line leading-relaxed">{u.conduite}</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {u.contacts.map((c) => (
                      <a
                        key={c.id}
                        href={`tel:${c.telephone}`}
                        className="rounded-full bg-red-200 px-3 py-1 text-xs font-bold text-red-800"
                      >
                        📞 {c.role} : {c.telephone}
                      </a>
                    ))}
                  </div>
                </div>
              ))}
              {doc.pointRassemblement && (
                <div className="border-t border-red-200 pt-3 text-xs font-semibold text-red-700">
                  ⚑ Rassemblement : {doc.pointRassemblement}
                </div>
              )}
            </div>
          </div>
        )}

        {completedSteps === totalSteps && totalSteps > 0 && (
          <div className="rounded-2xl border-2 border-green-300 bg-green-50 p-6 text-center">
            <div className="text-3xl mb-2">✅</div>
            <div className="font-bold text-green-700 text-lg mb-1">Toutes les étapes complétées</div>
            <div className="text-sm text-green-600">Mode opératoire réalisé avec succès</div>
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2 : Ajouter la route dans `src/main.tsx`**

Ajouter l'import après `import MoWizardPage` :
```tsx
import LogiTechnicienTerrainPage from './pages/LogiTechnicienTerrainPage';
```

Ajouter la route après `<Route path="/modes-operatoires/:id" ...>` :
```tsx
<Route path="/modes-operatoires/:id/terrain" element={<LogiTechnicienTerrainPage />} />
```

- [ ] **Step 3 : TypeScript compile check**

Run: `npx tsc --noEmit`
Expected: aucune erreur

- [ ] **Step 4 : Commit**

```bash
git add src/pages/LogiTechnicienTerrainPage.tsx src/main.tsx
git commit -m "feat(mo): add LogiTechnicienTerrainPage with localStorage progress tracking"
```

---

### Task 6 : Edge Function IA `ai-suggest-mo`

**Files:**
- Create: `supabase/functions/ai-suggest-mo/index.ts`

- [ ] **Step 1 : Créer la Edge Function**

```typescript
// supabase/functions/ai-suggest-mo/index.ts
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { questionType, operationType, title } = await req.json();

    const apiKey = Deno.env.get('MISTRAL_API_KEY');
    if (!apiKey) throw new Error('MISTRAL_API_KEY non configuré');

    const opLabel: Record<string, string> = {
      consignation: 'Consignation/Déconsignation',
      hauteur: 'Travaux en hauteur',
      confine: 'Espace confiné',
      'permis-feu': 'Permis de feu',
      'electrique-ht': 'Travaux électriques HT',
      levage: 'Levage/Manutention',
      chimique: 'Produits chimiques',
      vrd: 'Travaux VRD',
    };

    const opName = opLabel[operationType] ?? operationType;

    const prompts: Record<string, string> = {
      sse: `En tant qu'expert MASE V2024 spécialisé en sécurité des chantiers, génère les consignes SSE pour le mode opératoire suivant.
Type d'opération : ${opName} | Titre : "${title}"
Retourne UNIQUEMENT un JSON valide avec cette structure :
{"risques":["...","..."],"reglesSecurite":["...","..."],"consignesEnv":["..."],"permisRequis":[]}
Génère 3-4 risques réels, 3-4 règles de sécurité essentielles, 1-2 consignes environnementales.`,

      epi: `En tant qu'expert MASE V2024, génère la liste des EPI requis pour ce mode opératoire.
Type d'opération : ${opName} | Titre : "${title}"
Retourne UNIQUEMENT un JSON valide : [{"designation":"...","norme":"...","obligatoire":true},...]
Génère 5-8 EPI pertinents avec normes EN si connues.`,

      urgences: `En tant qu'expert MASE V2024, génère les scénarios d'urgence pour ce mode opératoire.
Type d'opération : ${opName} | Titre : "${title}"
Retourne UNIQUEMENT un JSON valide : [{"scenario":"...","conduite":"1. ...\n2. ..."},...]
Génère 2-3 scénarios réalistes avec conduite à tenir numérotée.`,
    };

    const selectedPrompt = prompts[questionType] ?? prompts.sse;

    const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'mistral-large-latest',
        messages: [{ role: 'user', content: selectedPrompt }],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      throw new Error(`Mistral API error: ${response.status}`);
    }

    const data = await response.json();
    const suggestion = data.choices?.[0]?.message?.content ?? '';

    return new Response(
      JSON.stringify({ suggestion }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    console.error('ai-suggest-mo error:', err);
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
```

- [ ] **Step 2 : Déployer la Edge Function**

```powershell
$env:SUPABASE_ACCESS_TOKEN = "token du compte autret.maiwenn@hotmail.fr"
npx supabase functions deploy ai-suggest-mo --project-ref ulceeurwibmbtnqhkaao
```

Expected: `Deployed Function ai-suggest-mo`

Vérifier dans Dashboard Supabase → Edge Functions que `ai-suggest-mo` apparaît.

- [ ] **Step 3 : Commit**

```bash
git add supabase/functions/ai-suggest-mo/index.ts
git commit -m "feat(mo): add ai-suggest-mo Edge Function (SSE, EPI, urgences)"
```

---

### Task 7 : Intégration dans la navigation

**Files:**
- Modify: `src/pages/HomePage.tsx`

- [ ] **Step 1 : Ajouter la carte Modes Opératoires dans la section outils de la HomePage**

Chercher dans `src/pages/HomePage.tsx` la section contenant les cartes Procédures MASE ou Cartographie. Ajouter après la carte Procédures une carte Modes Opératoires :

```tsx
// Ajouter dans le tableau des outils/cartes (chercher la structure avec les cartes procédures/cartographie)
{
  href: '/modes-operatoires',
  icon: '📋',
  title: 'Modes Opératoires',
  desc: 'Instructions terrain pour opérations à risque. 8 templates MASE critiques, logigramme technicien.',
  badge: 'MASE 3.3',
  badgeColor: 'bg-orange-100 text-orange-700',
}
```

Pour trouver l'emplacement exact, lire `src/pages/HomePage.tsx` et chercher la section avec les cartes Procédures pour insérer après.

- [ ] **Step 2 : Commit**

```bash
git add src/pages/HomePage.tsx
git commit -m "feat(mo): add Modes Opératoires card in HomePage"
```

---

### Task 8 : Test complet end-to-end

- [ ] **Step 1 : Test complet en dev**

Run: `npm run dev`

Parcours de test complet :
1. Landing `/modes-operatoires` → 6 feature cards visibles
2. Connexion Google → redirect vers `/modes-operatoires/nouveau`
3. Liste vide → clic "+ Nouveau mode opératoire"
4. Étape 1 : sélectionner "Espace confiné", charger le template
5. Étape 2 : clic "Suggérer par IA" → vérifier résultats IA (nécessite Edge Function déployée)
6. Étape 3 : clic "Générer par IA" → EPI générés automatiquement
7. Étape 4 : ajouter une étape dans Préparation → logigramme SVG mis à jour
8. Étape 5 : vérifier contacts SAMU/18 pré-remplis, ajouter un scénario
9. Étape 6 : remplir approbateurs, vérifier tableau révisions
10. Étape 7 : clic "Télécharger PDF A4" → PDF généré et téléchargé
11. Étape 7 : clic "Ouvrir en mode terrain" → `/modes-operatoires/:id/terrain`
12. Mode terrain : cocher des étapes, vérifier compteur + localStorage
13. Réinitialiser → compteur reset à 0
14. Terminer le wizard → retour liste, MO visible

Run: `npx vitest run`
Expected: tous les tests passent

- [ ] **Step 2 : Commit final Plan C**

```bash
git add -A
git commit -m "feat(mo): Plan C complete — wizard 7 étapes, PDF, mode terrain, nav"
```

---

## Checklist de validation Plan C

- [ ] `npx tsc --noEmit` passe sans erreurs
- [ ] `npx vitest run` — tous les tests passent
- [ ] Wizard complet en 7 étapes (étapes 5, 6, 7 fonctionnelles)
- [ ] PDF A4 téléchargeable depuis l'étape 7
- [ ] SVG téléchargeable depuis l'étape 7
- [ ] Mode terrain (`/terrain`) : cases cochables + progression + localStorage
- [ ] Les étapes critiques non cochées affichent un avertissement rouge
- [ ] Les contacts d'urgence sont des liens `tel:` cliquables
- [ ] Edge Function `ai-suggest-mo` déployée dans Supabase
- [ ] Boutons IA fonctionnels sur étapes 2 (SSE), 3 (EPI), 5 (Urgences)
- [ ] Carte Modes Opératoires visible sur la HomePage
