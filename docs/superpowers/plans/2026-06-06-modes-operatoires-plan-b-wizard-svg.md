# Modes Opératoires — Plan B : Wizard + SVG

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Prérequis :** Plan A terminé et validé (types, hook, table Supabase, landing page, MoList, routing).

**Goal:** Implémenter le moteur SVG du logigramme technicien, les 4 premières étapes du wizard (Infos générales, Consignes SSE, EPI, Phases de travail) et l'orchestrateur MoWizard. À la fin de ce plan, le wizard est fonctionnel pour créer et sauvegarder un MO complet en 4 étapes avec logigramme live.

**Architecture:** SVG séquentiel à 3 bandes colorées (Préparation / Exécution / Fin de tâche), rendu côté client en TypeScript pur. Le wizard suit le même pattern que ProcedureWizard (state + saveAndNext + WizardProgress).

**Tech Stack:** React 19 + TypeScript, SVG inline, Tailwind v4, Supabase upsert, Vitest

---

### Task 1 : Moteur SVG logigramme technicien

**Files:**
- Create: `src/engine/modesOperatoires/buildLogiTechnicienSVG.ts`
- Create: `src/engine/modesOperatoires/__tests__/buildLogiTechnicienSVG.test.ts`

- [ ] **Step 1 : Écrire le test (TDD)**

```typescript
// src/engine/modesOperatoires/__tests__/buildLogiTechnicienSVG.test.ts
import { describe, it, expect } from 'vitest';
import { buildLogiTechnicienSVG } from '../buildLogiTechnicienSVG';
import type { PhaseStep } from '../../../types/modesOperatoires';

function makeStep(ordre: number, consigne: string, acteur?: string, critique = false): PhaseStep {
  return { id: `s${ordre}`, ordre, consigne, acteur, pointControle: false, critique };
}

describe('buildLogiTechnicienSVG', () => {
  it('returns a non-empty SVG string', () => {
    const svg = buildLogiTechnicienSVG(
      [makeStep(1, 'Vérifier équipement')],
      [makeStep(1, 'Réaliser la tâche')],
      [],
    );
    expect(svg).toContain('<svg');
    expect(svg).toContain('</svg>');
  });

  it('renders 3 phase headers (Préparation, Exécution, Fin de tâche) when steps are present', () => {
    const svg = buildLogiTechnicienSVG(
      [makeStep(1, 'Préparer')],
      [makeStep(1, 'Exécuter')],
      [makeStep(1, 'Nettoyer')],
    );
    expect(svg).toContain('PRÉPARATION');
    expect(svg).toContain('EXÉCUTION');
    expect(svg).toContain('FIN DE TÂCHE');
  });

  it('skips a phase header when its steps array is empty', () => {
    const svg = buildLogiTechnicienSVG(
      [makeStep(1, 'Préparer')],
      [],
      [],
    );
    expect(svg).toContain('PRÉPARATION');
    expect(svg).not.toContain('EXÉCUTION');
  });

  it('adds red border class marker for critique steps', () => {
    const svg = buildLogiTechnicienSVG(
      [makeStep(1, 'Critique', undefined, true)],
      [],
      [],
    );
    expect(svg).toContain('critique');
  });
});
```

- [ ] **Step 2 : Exécuter le test — vérifier qu'il échoue**

Run: `npx vitest run src/engine/modesOperatoires/__tests__/buildLogiTechnicienSVG.test.ts`
Expected: FAIL — `buildLogiTechnicienSVG` not found

- [ ] **Step 3 : Implémenter le moteur SVG**

```typescript
// src/engine/modesOperatoires/buildLogiTechnicienSVG.ts
import type { PhaseStep } from '../../types/modesOperatoires';

// Canvas constants
const SVG_W = 560;
const PHASE_H = 36;
const STEP_H = 56;
const PAD_X = 16;
const CHECKBOX_SIZE = 16;
const CHECKBOX_X = PAD_X;
const TEXT_X = PAD_X + CHECKBOX_SIZE + 10;

interface PhaseConfig {
  label: string;
  headerFill: string;
  headerText: string;
  rowFill: string;
  accentColor: string;
}

const PHASES: PhaseConfig[] = [
  { label: 'PRÉPARATION',  headerFill: '#dbeafe', headerText: '#1e3a8a', rowFill: '#eff6ff', accentColor: '#2563eb' },
  { label: 'EXÉCUTION',    headerFill: '#fef9c3', headerText: '#713f12', rowFill: '#fefce8', accentColor: '#ca8a04' },
  { label: 'FIN DE TÂCHE', headerFill: '#dcfce7', headerText: '#14532d', rowFill: '#f0fdf4', accentColor: '#16a34a' },
];

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function wrapText(text: string, maxChars = 52): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxChars) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function renderStep(step: PhaseStep, y: number, cfg: PhaseConfig): { svg: string; height: number } {
  const lines = wrapText(step.consigne);
  const lineH = 14;
  const blockH = Math.max(STEP_H, 24 + lines.length * lineH + (step.acteur ? 16 : 0));
  const cy = y + blockH / 2 - 4;

  const borderColor = step.critique ? '#dc2626' : '#e5e7eb';
  const borderWidth = step.critique ? 2 : 1;
  const critiqueMark = step.critique ? ` critique` : '';

  let svg = `<rect x="1" y="${y}" width="${SVG_W - 2}" height="${blockH}" fill="${cfg.rowFill}" stroke="${borderColor}" stroke-width="${borderWidth}" class="step${critiqueMark}" rx="4"/>`;

  // Checkbox
  svg += `<rect x="${CHECKBOX_X}" y="${cy - CHECKBOX_SIZE / 2}" width="${CHECKBOX_SIZE}" height="${CHECKBOX_SIZE}" rx="3" fill="white" stroke="${cfg.accentColor}" stroke-width="1.5" class="checkbox"/>`;

  // Step number
  svg += `<text x="${TEXT_X}" y="${y + 18}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="10" fill="${cfg.accentColor}" font-weight="600">${step.ordre}.</text>`;

  // Consigne lines
  lines.forEach((line, i) => {
    svg += `<text x="${TEXT_X + 16}" y="${y + 18 + i * lineH}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" fill="#111827">${escapeXml(line)}</text>`;
  });

  // Acteur
  if (step.acteur) {
    const actY = y + 18 + lines.length * lineH + 2;
    svg += `<text x="${TEXT_X + 16}" y="${actY}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="9" fill="#6b7280" font-style="italic">${escapeXml(step.acteur)}</text>`;
  }

  // Tool
  if (step.outil) {
    const toolX = SVG_W - PAD_X;
    svg += `<text x="${toolX}" y="${y + 18}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="9" fill="#9ca3af" text-anchor="end">${escapeXml(step.outil)}</text>`;
  }

  // Critique badge
  if (step.critique) {
    svg += `<rect x="${SVG_W - 60}" y="${y + 4}" width="52" height="16" rx="8" fill="#fef2f2"/>`;
    svg += `<text x="${SVG_W - 34}" y="${y + 15}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="8" fill="#dc2626" text-anchor="middle" font-weight="700">CRITIQUE</text>`;
  }

  return { svg, height: blockH };
}

function renderPhase(steps: PhaseStep[], yStart: number, cfg: PhaseConfig): { svg: string; height: number } {
  if (steps.length === 0) return { svg: '', height: 0 };

  let svg = '';
  let y = yStart;

  // Phase header
  svg += `<rect x="0" y="${y}" width="${SVG_W}" height="${PHASE_H}" fill="${cfg.headerFill}" rx="0"/>`;
  svg += `<text x="${SVG_W / 2}" y="${y + 23}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12" font-weight="700" fill="${cfg.headerText}" text-anchor="middle" letter-spacing="1">${cfg.label}</text>`;
  y += PHASE_H;

  for (const step of steps) {
    const { svg: stepSvg, height } = renderStep(step, y, cfg);
    svg += stepSvg;
    y += height;
  }

  return { svg, height: y - yStart };
}

export function buildLogiTechnicienSVG(
  preparation: PhaseStep[],
  execution: PhaseStep[],
  finTache: PhaseStep[],
): string {
  const allPhases = [preparation, execution, finTache];
  let y = 0;
  let body = '';

  allPhases.forEach((steps, i) => {
    const { svg, height } = renderPhase(steps, y, PHASES[i]);
    body += svg;
    y += height;
  });

  const totalH = Math.max(y, 60);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SVG_W}" height="${totalH}" viewBox="0 0 ${SVG_W} ${totalH}">${body}</svg>`;
}
```

- [ ] **Step 4 : Exécuter les tests — vérifier qu'ils passent**

Run: `npx vitest run src/engine/modesOperatoires/__tests__/buildLogiTechnicienSVG.test.ts`
Expected: PASS — 4 tests

- [ ] **Step 5 : Commit**

```bash
git add src/engine/modesOperatoires/buildLogiTechnicienSVG.ts src/engine/modesOperatoires/__tests__/buildLogiTechnicienSVG.test.ts
git commit -m "feat(mo): add buildLogiTechnicienSVG engine"
```

---

### Task 2 : Preview SVG `LogiTechnicienPreview`

**Files:**
- Create: `src/components/modes-operatoires/shared/LogiTechnicienPreview.tsx`

- [ ] **Step 1 : Créer le composant preview**

```tsx
// src/components/modes-operatoires/shared/LogiTechnicienPreview.tsx
import { useMemo } from 'react';
import type { PhaseStep } from '../../../types/modesOperatoires';
import { buildLogiTechnicienSVG } from '../../../engine/modesOperatoires/buildLogiTechnicienSVG';

interface Props {
  preparation: PhaseStep[];
  execution: PhaseStep[];
  finTache: PhaseStep[];
  className?: string;
}

export default function LogiTechnicienPreview({ preparation, execution, finTache, className }: Props) {
  const svgString = useMemo(
    () => buildLogiTechnicienSVG(preparation, execution, finTache),
    [preparation, execution, finTache],
  );

  const isEmpty = preparation.length === 0 && execution.length === 0 && finTache.length === 0;

  if (isEmpty) {
    return (
      <div className={`flex items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 ${className ?? ''}`} style={{ minHeight: 160 }}>
        <div className="text-center text-gray-400 text-sm">
          <div className="text-2xl mb-1">📋</div>
          Ajoutez des étapes pour voir le logigramme
        </div>
      </div>
    );
  }

  return (
    <div
      className={`overflow-auto rounded-xl border border-gray-200 bg-white ${className ?? ''}`}
      dangerouslySetInnerHTML={{ __html: svgString }}
    />
  );
}
```

- [ ] **Step 2 : TypeScript compile check**

Run: `npx tsc --noEmit`
Expected: aucune erreur

- [ ] **Step 3 : Commit**

```bash
git add src/components/modes-operatoires/shared/LogiTechnicienPreview.tsx
git commit -m "feat(mo): add LogiTechnicienPreview component"
```

---

### Task 3 : Composant `EpiChecklistRow`

**Files:**
- Create: `src/components/modes-operatoires/shared/EpiChecklistRow.tsx`

- [ ] **Step 1 : Créer le composant**

```tsx
// src/components/modes-operatoires/shared/EpiChecklistRow.tsx
import type { EpiItem } from '../../../types/modesOperatoires';

interface Props {
  epi: EpiItem;
  onChange: (updated: EpiItem) => void;
  onDelete: () => void;
}

export default function EpiChecklistRow({ epi, onChange, onDelete }: Props) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3">
      <button
        onClick={() => onChange({ ...epi, obligatoire: !epi.obligatoire })}
        className={`flex-shrink-0 h-5 w-5 rounded border-2 transition ${epi.obligatoire ? 'bg-orange-500 border-orange-500' : 'border-gray-300'}`}
        title="Obligatoire"
      >
        {epi.obligatoire && (
          <svg viewBox="0 0 12 12" className="w-full h-full text-white">
            <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round"/>
          </svg>
        )}
      </button>

      <input
        value={epi.designation}
        onChange={(e) => onChange({ ...epi, designation: e.target.value })}
        placeholder="Désignation EPI"
        className="flex-1 bg-transparent text-sm font-medium text-gray-800 placeholder-gray-300 outline-none"
      />

      <input
        value={epi.norme ?? ''}
        onChange={(e) => onChange({ ...epi, norme: e.target.value || undefined })}
        placeholder="Norme (ex: EN 397)"
        className="w-32 bg-transparent text-xs text-gray-400 placeholder-gray-300 outline-none"
      />

      <span className="text-xs text-gray-400 flex-shrink-0">
        {epi.obligatoire ? 'Obligatoire' : 'Recommandé'}
      </span>

      <button
        onClick={onDelete}
        className="flex-shrink-0 text-gray-300 hover:text-red-400 transition"
        title="Supprimer"
      >
        ×
      </button>
    </div>
  );
}
```

- [ ] **Step 2 : TypeScript compile check**

Run: `npx tsc --noEmit`
Expected: aucune erreur

- [ ] **Step 3 : Commit**

```bash
git add src/components/modes-operatoires/shared/EpiChecklistRow.tsx
git commit -m "feat(mo): add EpiChecklistRow component"
```

---

### Task 4 : Wizard orchestrateur `MoWizard` + types partagés

**Files:**
- Create: `src/components/modes-operatoires/wizard/MoWizard.tsx`

- [ ] **Step 1 : Créer l'orchestrateur**

```tsx
// src/components/modes-operatoires/wizard/MoWizard.tsx
import { useState, useEffect } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { ModeOperatoire } from '../../../types/modesOperatoires';
import type { UseModeOperatoireReturn } from '../../../hooks/useModeOperatoire';
import WizardProgress from '../../cartographie/shared/WizardProgress';
import MoStep1General from './MoStep1General';
import MoStep2SSE from './MoStep2SSE';
import MoStep3EPI from './MoStep3EPI';
import MoStep4Phases from './MoStep4Phases';

interface Props {
  session: Session;
  mo: UseModeOperatoireReturn;
  editDocId?: string;
  onDone: () => void;
}

export type MoWizardState = Omit<ModeOperatoire, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & {
  savedDocId?: string;
};

export interface MoWizardStepProps {
  state: MoWizardState;
  update: (patch: Partial<MoWizardState>) => void;
  onNext: (patch?: Partial<MoWizardState>) => Promise<void>;
  onBack: () => void;
  isSaving: boolean;
  mo: UseModeOperatoireReturn;
  session: Session;
}

const STEP_LABELS = ['Infos générales', 'Consignes SSE', 'EPI', 'Phases de travail', 'Urgences', 'Approbation', 'Export'];

function makeEmptyState(): MoWizardState {
  return {
    title: '',
    reference: '',
    version: 'V1.0',
    documentDate: new Date().toISOString().split('T')[0],
    operationType: 'consignation',
    habilitations: [],
    consignesSSE: { risques: [], reglesSecurite: [], consignesEnv: [], permisRequis: [] },
    epis: [],
    phases: { preparation: [], execution: [], finTache: [] },
    urgences: [],
    pointRassemblement: '',
    approvers: [
      { id: crypto.randomUUID(), role: 'Rédigé par', nom: '', date: '' },
      { id: crypto.randomUUID(), role: 'Vérifié par', nom: '', date: '' },
      { id: crypto.randomUUID(), role: 'Approuvé par', nom: '', date: '' },
    ],
    revisions: [{ id: crypto.randomUUID(), version: 'V1.0', date: new Date().toISOString().split('T')[0], auteur: '', nature: 'Création du document' }],
    revisionFrequency: 'Annuelle',
    status: 'brouillon',
  };
}

function docToState(doc: ModeOperatoire): MoWizardState {
  return { ...doc, savedDocId: doc.id };
}

export default function MoWizard({ session, mo, editDocId, onDone }: Props) {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<MoWizardState>(makeEmptyState);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (editDocId) {
      const doc = mo.docs.find((d) => d.id === editDocId);
      if (doc) { setState(docToState(doc)); setStep(1); }
    } else {
      setState(makeEmptyState());
      setStep(1);
    }
  }, [editDocId, mo.docs]);

  const update = (patch: Partial<MoWizardState>) => setState((prev) => ({ ...prev, ...patch }));

  const saveAndNext = async (patch?: Partial<MoWizardState>) => {
    const next = patch ? { ...state, ...patch } : state;
    setState(next);
    setIsSaving(true);
    try {
      const saved = await mo.saveMo({
        id: next.savedDocId,
        title: next.title || 'Sans titre',
        reference: next.reference,
        version: next.version,
        documentDate: next.documentDate,
        operationType: next.operationType,
        habilitations: next.habilitations,
        consignesSSE: next.consignesSSE,
        epis: next.epis,
        phases: next.phases,
        urgences: next.urgences,
        pointRassemblement: next.pointRassemblement,
        approvers: next.approvers,
        revisions: next.revisions,
        revisionFrequency: next.revisionFrequency,
        status: next.status,
      });
      if (!next.savedDocId) setState((prev) => ({ ...prev, savedDocId: saved.id }));
    } catch (e) {
      console.error('Erreur sauvegarde MO:', e);
    } finally {
      setIsSaving(false);
    }
    if (step < 7) setStep((s) => s + 1);
    else onDone();
  };

  const goBack = () => setStep((s) => Math.max(s - 1, 1));
  const stepProps: MoWizardStepProps = { state, update, onNext: saveAndNext, onBack: goBack, isSaving, mo, session };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f5f5f3' }}>
      <nav className="flex items-center justify-between px-6 py-3" style={{ backgroundColor: 'var(--mase-primary)' }}>
        <a href="/modes-operatoires" className="text-lg font-bold text-white">CertifMASE</a>
        <span className="text-sm text-white/70">{session.user.email}</span>
      </nav>
      <div className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-2 text-xs text-gray-400 font-medium tracking-wide uppercase">Modes Opératoires MASE</div>
        <div className="mb-8">
          <div className="mb-2 flex items-center justify-between text-xs text-gray-500">
            <span>Étape {step} sur 7</span>
            <span className="font-semibold text-gray-700">{STEP_LABELS[step - 1]}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${(step / 7) * 100}%`, backgroundColor: 'var(--mase-primary)' }}
            />
          </div>
        </div>
        {step === 1 && <MoStep1General {...stepProps} />}
        {step === 2 && <MoStep2SSE {...stepProps} />}
        {step === 3 && <MoStep3EPI {...stepProps} />}
        {step === 4 && <MoStep4Phases {...stepProps} />}
        {step === 5 && (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-400">
            Étape 5 — Urgences (Plan C)
            <div className="mt-4 flex justify-between">
              <button onClick={goBack} className="rounded-xl px-4 py-2 text-sm border border-gray-200">← Précédent</button>
              <button onClick={() => saveAndNext()} disabled={isSaving} className="rounded-xl px-4 py-2 text-sm font-bold text-white" style={{ backgroundColor: 'var(--mase-primary)' }}>
                {isSaving ? 'Sauvegarde…' : 'Suivant →'}
              </button>
            </div>
          </div>
        )}
        {step === 6 && (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-400">
            Étape 6 — Approbation (Plan C)
            <div className="mt-4 flex justify-between">
              <button onClick={goBack} className="rounded-xl px-4 py-2 text-sm border border-gray-200">← Précédent</button>
              <button onClick={() => saveAndNext()} disabled={isSaving} className="rounded-xl px-4 py-2 text-sm font-bold text-white" style={{ backgroundColor: 'var(--mase-primary)' }}>
                {isSaving ? 'Sauvegarde…' : 'Suivant →'}
              </button>
            </div>
          </div>
        )}
        {step === 7 && (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-400">
            Étape 7 — Export & Aperçu (Plan C)
            <div className="mt-4 flex justify-between">
              <button onClick={goBack} className="rounded-xl px-4 py-2 text-sm border border-gray-200">← Précédent</button>
              <button onClick={() => saveAndNext()} disabled={isSaving} className="rounded-xl px-4 py-2 text-sm font-bold text-white" style={{ backgroundColor: 'var(--mase-primary)' }}>
                {isSaving ? 'Sauvegarde…' : 'Terminer'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2 : TypeScript compile check**

Run: `npx tsc --noEmit`
Expected: les imports MoStep1General–MoStep4Phases échouent (pas encore créés) — normal à cette étape

- [ ] **Step 3 : Commit**

```bash
git add src/components/modes-operatoires/wizard/MoWizard.tsx
git commit -m "feat(mo): add MoWizard orchestrator"
```

---

### Task 5 : Étape 1 — Informations générales `MoStep1General`

**Files:**
- Create: `src/components/modes-operatoires/wizard/MoStep1General.tsx`

- [ ] **Step 1 : Créer l'étape**

```tsx
// src/components/modes-operatoires/wizard/MoStep1General.tsx
import type { MoWizardStepProps } from './MoWizard';
import { MO_PREFIXES, OPERATION_TYPE_LABELS, OPERATION_TYPE_ICONS } from '../../../types/modesOperatoires';
import type { OperationType } from '../../../types/modesOperatoires';
import { MO_TEMPLATES } from '../../../engine/modesOperatoires/moTemplates';

const OPERATION_TYPES: OperationType[] = ['consignation', 'hauteur', 'confine', 'permis-feu', 'electrique-ht', 'levage', 'chimique', 'vrd'];

const HABILITATIONS_BY_TYPE: Record<OperationType, string[]> = {
  consignation: ['B2', 'BC', 'BR', 'B0', 'Habilitation mécanique niveau 2'],
  hauteur: ['Formation Travaux en hauteur', 'Harnais certifié', 'SST'],
  confine: ['CATEC', 'Surveillant de sécurité', 'SST'],
  'permis-feu': ['Opérateur points chauds', 'SST', 'Agent extincteur'],
  'electrique-ht': ['H1', 'H2', 'HC', 'HTB'],
  levage: ['CACES R484', 'CACES R490', 'Chef de manœuvre', 'Élingueur habilité'],
  chimique: ['Formation risque chimique', 'Formation ATEX', 'SST'],
  vrd: ['AIPR', 'CACES R482', 'Habilitation électrique B0/H0'],
};

export default function MoStep1General({ state, update, onNext, isSaving }: MoWizardStepProps) {
  const handleTypeSelect = (type: OperationType) => {
    const prefix = MO_PREFIXES[type];
    const ref = `${prefix}-001`;
    update({ operationType: type, reference: ref });
  };

  const handleLoadTemplate = (idx: number) => {
    const t = MO_TEMPLATES[idx];
    if (!t) return;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id: _id, userId: _uid, createdAt: _ca, updatedAt: _ua, ...mo } = t.mo as never;
    update({ ...mo });
  };

  const toggleHabilitation = (h: string) => {
    const current = state.habilitations ?? [];
    update({
      habilitations: current.includes(h)
        ? current.filter((x) => x !== h)
        : [...current, h],
    });
  };

  const valid = state.title.trim().length > 0 && state.operationType;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-8">
      <h2 className="mb-6 text-xl font-black text-gray-900">Étape 1 — Informations générales</h2>

      {/* Templates rapides */}
      <div className="mb-6">
        <label className="mb-2 block text-sm font-semibold text-gray-600">Charger un template MASE</label>
        <div className="flex flex-wrap gap-2">
          {MO_TEMPLATES.map((t, i) => (
            <button
              key={t.operationType}
              onClick={() => handleLoadTemplate(i)}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-orange-200 hover:bg-orange-50 transition"
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Titre */}
      <div className="mb-5">
        <label className="mb-1.5 block text-sm font-semibold text-gray-700">Titre du mode opératoire *</label>
        <input
          value={state.title}
          onChange={(e) => update({ title: e.target.value })}
          placeholder="Ex : Consignation électrique armoire HT bâtiment A"
          className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-orange-300"
        />
      </div>

      {/* Type d'opération */}
      <div className="mb-5">
        <label className="mb-2 block text-sm font-semibold text-gray-700">Type d'opération *</label>
        <div className="grid grid-cols-4 gap-3">
          {OPERATION_TYPES.map((type) => (
            <button
              key={type}
              onClick={() => handleTypeSelect(type)}
              className={`flex flex-col items-center rounded-xl border-2 p-3 text-center transition ${
                state.operationType === type
                  ? 'border-orange-400 bg-orange-50'
                  : 'border-gray-100 bg-gray-50 hover:border-gray-300'
              }`}
            >
              <span className="text-2xl mb-1">{OPERATION_TYPE_ICONS[type]}</span>
              <span className="text-xs font-medium text-gray-700 leading-tight">{OPERATION_TYPE_LABELS[type]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Référence + Version + Date */}
      <div className="mb-5 grid grid-cols-3 gap-4">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">Référence</label>
          <input
            value={state.reference}
            onChange={(e) => update({ reference: e.target.value })}
            placeholder="MO-CONS-001"
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-orange-300"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">Version</label>
          <input
            value={state.version}
            onChange={(e) => update({ version: e.target.value })}
            placeholder="V1.0"
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-orange-300"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">Date</label>
          <input
            type="date"
            value={state.documentDate}
            onChange={(e) => update({ documentDate: e.target.value })}
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-orange-300"
          />
        </div>
      </div>

      {/* Habilitations */}
      {state.operationType && (
        <div className="mb-5">
          <label className="mb-2 block text-sm font-semibold text-gray-700">Habilitations requises</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {HABILITATIONS_BY_TYPE[state.operationType].map((h) => (
              <button
                key={h}
                onClick={() => toggleHabilitation(h)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  state.habilitations.includes(h)
                    ? 'bg-orange-100 border-orange-300 text-orange-700'
                    : 'border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                {h}
              </button>
            ))}
          </div>
          {state.habilitations.length > 0 && (
            <div className="text-xs text-gray-400">Sélectionnées : {state.habilitations.join(', ')}</div>
          )}
        </div>
      )}

      {/* Statut */}
      <div className="mb-8">
        <label className="mb-2 block text-sm font-semibold text-gray-700">Statut</label>
        <div className="flex gap-3">
          {(['brouillon', 'valide', 'archive'] as const).map((s) => (
            <button
              key={s}
              onClick={() => update({ status: s })}
              className={`rounded-xl border px-4 py-2 text-sm font-medium transition capitalize ${
                state.status === s
                  ? 'border-orange-400 bg-orange-50 text-orange-700'
                  : 'border-gray-200 text-gray-500 hover:border-gray-300'
              }`}
            >
              {s === 'brouillon' ? 'Brouillon' : s === 'valide' ? 'Validé' : 'Archivé'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={() => onNext()}
          disabled={!valid || isSaving}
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

- [ ] **Step 3 : Commit**

```bash
git add src/components/modes-operatoires/wizard/MoStep1General.tsx
git commit -m "feat(mo): add MoStep1General wizard step"
```

---

### Task 6 : Étape 2 — Consignes SSE `MoStep2SSE`

**Files:**
- Create: `src/components/modes-operatoires/wizard/MoStep2SSE.tsx`

- [ ] **Step 1 : Créer l'étape**

```tsx
// src/components/modes-operatoires/wizard/MoStep2SSE.tsx
import { useState } from 'react';
import type { MoWizardStepProps } from './MoWizard';
import type { ConsigneSSE } from '../../../types/modesOperatoires';

const PERMIS_OPTIONS = ['Permis de travail', 'Permis feu', 'Permis fouille', 'Permis de pénétration'];

interface StringListEditorProps {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder: string;
  aiLoading?: boolean;
  onAiSuggest?: () => void;
}

function StringListEditor({ label, items, onChange, placeholder, aiLoading, onAiSuggest }: StringListEditorProps) {
  const [draft, setDraft] = useState('');

  const add = () => {
    if (!draft.trim()) return;
    onChange([...items, draft.trim()]);
    setDraft('');
  };

  return (
    <div className="mb-5">
      <div className="mb-1.5 flex items-center justify-between">
        <label className="text-sm font-semibold text-gray-700">{label}</label>
        {onAiSuggest && (
          <button
            onClick={onAiSuggest}
            disabled={aiLoading}
            className="rounded-lg border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700 hover:bg-purple-100 disabled:opacity-40"
          >
            {aiLoading ? '⏳ IA…' : '✨ Suggérer par IA'}
          </button>
        )}
      </div>
      <div className="space-y-1 mb-2">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-2 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm">
            <span className="flex-1 text-gray-700">{item}</span>
            <button onClick={() => onChange(items.filter((_, j) => j !== i))} className="text-gray-300 hover:text-red-400">×</button>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
          placeholder={placeholder}
          className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-300"
        />
        <button onClick={add} className="rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-500 hover:border-gray-300">+</button>
      </div>
    </div>
  );
}

export default function MoStep2SSE({ state, update, onNext, onBack, isSaving, mo }: MoWizardStepProps) {
  const [aiLoading, setAiLoading] = useState<string | null>(null);

  const sse = state.consignesSSE;

  const patchSSE = (patch: Partial<ConsigneSSE>) => {
    update({ consignesSSE: { ...sse, ...patch } });
  };

  const handleAiSuggest = async (field: 'sse') => {
    setAiLoading(field);
    try {
      const result = await mo.callAiSuggest({
        questionType: 'sse',
        operationType: state.operationType,
        title: state.title,
      });
      // result.suggestion est un JSON : { risques: [], reglesSecurite: [], consignesEnv: [], permisRequis: [] }
      try {
        const parsed = JSON.parse(result.suggestion) as Partial<ConsigneSSE>;
        patchSSE({
          risques: parsed.risques?.length ? parsed.risques : sse.risques,
          reglesSecurite: parsed.reglesSecurite?.length ? parsed.reglesSecurite : sse.reglesSecurite,
          consignesEnv: parsed.consignesEnv?.length ? parsed.consignesEnv : sse.consignesEnv,
        });
      } catch {
        // Si pas JSON, ajouter comme risque unique
        patchSSE({ risques: [...sse.risques, result.suggestion] });
      }
    } catch (e) {
      console.error('AI suggest SSE error:', e);
    } finally {
      setAiLoading(null);
    }
  };

  const togglePermis = (p: string) => {
    const current = sse.permisRequis;
    patchSSE({
      permisRequis: current.includes(p) ? current.filter((x) => x !== p) : [...current, p],
    });
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-8">
      <h2 className="mb-2 text-xl font-black text-gray-900">Étape 2 — Consignes SSE</h2>
      <p className="mb-6 text-sm text-gray-400">Risques identifiés, règles de sécurité et permis de travail pour cette opération.</p>

      <StringListEditor
        label="Risques identifiés"
        items={sse.risques}
        onChange={(v) => patchSSE({ risques: v })}
        placeholder="Ex : Chute de hauteur"
        aiLoading={aiLoading === 'sse'}
        onAiSuggest={() => handleAiSuggest('sse')}
      />

      <StringListEditor
        label="Règles de sécurité"
        items={sse.reglesSecurite}
        onChange={(v) => patchSSE({ reglesSecurite: v })}
        placeholder="Ex : Toujours utiliser un harnais certifié"
      />

      <StringListEditor
        label="Consignes environnementales"
        items={sse.consignesEnv}
        onChange={(v) => patchSSE({ consignesEnv: v })}
        placeholder="Ex : Récupérer les huiles dans des bacs de rétention"
      />

      {/* Permis requis — cases à cocher */}
      <div className="mb-8">
        <label className="mb-2 block text-sm font-semibold text-gray-700">Permis de travail requis</label>
        <div className="flex flex-wrap gap-3">
          {PERMIS_OPTIONS.map((p) => (
            <label key={p} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={sse.permisRequis.includes(p)}
                onChange={() => togglePermis(p)}
                className="rounded"
              />
              <span className="text-sm text-gray-700">{p}</span>
            </label>
          ))}
        </div>
        {/* Permis additionnels custom */}
        <div className="mt-2 flex flex-wrap gap-1">
          {sse.permisRequis.filter((p) => !PERMIS_OPTIONS.includes(p)).map((p, i) => (
            <span key={i} className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-medium text-orange-700">
              {p}
              <button onClick={() => patchSSE({ permisRequis: sse.permisRequis.filter((x) => x !== p) })} className="ml-1 text-orange-400">×</button>
            </span>
          ))}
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

- [ ] **Step 2 : TypeScript compile check**

Run: `npx tsc --noEmit`
Expected: aucune erreur

- [ ] **Step 3 : Commit**

```bash
git add src/components/modes-operatoires/wizard/MoStep2SSE.tsx
git commit -m "feat(mo): add MoStep2SSE wizard step with AI suggest"
```

---

### Task 7 : Étape 3 — EPI requis `MoStep3EPI`

**Files:**
- Create: `src/components/modes-operatoires/wizard/MoStep3EPI.tsx`

- [ ] **Step 1 : Créer l'étape**

```tsx
// src/components/modes-operatoires/wizard/MoStep3EPI.tsx
import { useState } from 'react';
import type { MoWizardStepProps } from './MoWizard';
import type { EpiItem } from '../../../types/modesOperatoires';
import EpiChecklistRow from '../shared/EpiChecklistRow';

export default function MoStep3EPI({ state, update, onNext, onBack, isSaving, mo }: MoWizardStepProps) {
  const [aiLoading, setAiLoading] = useState(false);

  const epis = state.epis;

  const addEpi = () => {
    update({
      epis: [...epis, { id: crypto.randomUUID(), designation: '', obligatoire: true }],
    });
  };

  const updateEpi = (idx: number, updated: EpiItem) => {
    const next = [...epis];
    next[idx] = updated;
    update({ epis: next });
  };

  const deleteEpi = (idx: number) => {
    update({ epis: epis.filter((_, i) => i !== idx) });
  };

  const handleAiSuggest = async () => {
    setAiLoading(true);
    try {
      const result = await mo.callAiSuggest({
        questionType: 'epi',
        operationType: state.operationType,
        title: state.title,
      });
      try {
        const parsed = JSON.parse(result.suggestion) as Array<{ designation: string; norme?: string; obligatoire?: boolean }>;
        if (Array.isArray(parsed)) {
          const newEpis: EpiItem[] = parsed.map((e) => ({
            id: crypto.randomUUID(),
            designation: e.designation ?? '',
            norme: e.norme,
            obligatoire: e.obligatoire !== false,
          }));
          update({ epis: newEpis });
        }
      } catch {
        console.warn('AI EPI response not parseable as JSON');
      }
    } catch (e) {
      console.error('AI suggest EPI error:', e);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-gray-900">Étape 3 — EPI requis</h2>
          <p className="mt-1 text-sm text-gray-400">Équipements de Protection Individuelle obligatoires ou recommandés.</p>
        </div>
        <button
          onClick={handleAiSuggest}
          disabled={aiLoading}
          className="rounded-xl border border-purple-200 bg-purple-50 px-4 py-2 text-sm font-semibold text-purple-700 hover:bg-purple-100 disabled:opacity-40"
        >
          {aiLoading ? '⏳ IA génère…' : '✨ Générer par IA'}
        </button>
      </div>

      {epis.length === 0 && (
        <div className="mb-4 rounded-xl border-2 border-dashed border-gray-200 p-8 text-center text-sm text-gray-400">
          Aucun EPI défini. Utilisez l'IA ou ajoutez manuellement.
        </div>
      )}

      <div className="space-y-2 mb-4">
        {epis.map((epi, i) => (
          <EpiChecklistRow
            key={epi.id}
            epi={epi}
            onChange={(updated) => updateEpi(i, updated)}
            onDelete={() => deleteEpi(i)}
          />
        ))}
      </div>

      <button
        onClick={addEpi}
        className="mb-8 rounded-xl border border-dashed border-gray-300 px-4 py-2 text-sm text-gray-400 hover:border-gray-400 hover:text-gray-600 transition w-full"
      >
        + Ajouter un EPI
      </button>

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

- [ ] **Step 3 : Commit**

```bash
git add src/components/modes-operatoires/wizard/MoStep3EPI.tsx
git commit -m "feat(mo): add MoStep3EPI wizard step with AI suggest"
```

---

### Task 8 : Étape 4 — Phases de travail `MoStep4Phases`

**Files:**
- Create: `src/components/modes-operatoires/wizard/MoStep4Phases.tsx`

- [ ] **Step 1 : Créer l'étape**

```tsx
// src/components/modes-operatoires/wizard/MoStep4Phases.tsx
import { useState } from 'react';
import type { MoWizardStepProps } from './MoWizard';
import type { PhaseStep } from '../../../types/modesOperatoires';
import LogiTechnicienPreview from '../shared/LogiTechnicienPreview';

type PhaseKey = 'preparation' | 'execution' | 'finTache';

const PHASE_LABELS: Record<PhaseKey, string> = {
  preparation: 'Préparation',
  execution: 'Exécution',
  finTache: 'Fin de tâche',
};

interface PhaseEditorProps {
  steps: PhaseStep[];
  onChange: (steps: PhaseStep[]) => void;
  phaseKey: PhaseKey;
}

function PhaseEditor({ steps, onChange, phaseKey }: PhaseEditorProps) {
  const addStep = () => {
    const newStep: PhaseStep = {
      id: crypto.randomUUID(),
      ordre: steps.length + 1,
      consigne: '',
      critique: false,
      pointControle: false,
    };
    onChange([...steps, newStep]);
  };

  const updateStep = (idx: number, patch: Partial<PhaseStep>) => {
    const next = steps.map((s, i) => i === idx ? { ...s, ...patch } : s);
    onChange(next);
  };

  const deleteStep = (idx: number) => {
    const next = steps.filter((_, i) => i !== idx).map((s, i) => ({ ...s, ordre: i + 1 }));
    onChange(next);
  };

  const colors = {
    preparation: 'border-blue-200 bg-blue-50',
    execution: 'border-yellow-200 bg-yellow-50',
    finTache: 'border-green-200 bg-green-50',
  };

  return (
    <div className={`rounded-xl border-2 ${colors[phaseKey]} p-4`}>
      <div className="mb-3 font-bold text-gray-700 text-sm uppercase tracking-wide">{PHASE_LABELS[phaseKey]}</div>

      {steps.length === 0 && (
        <div className="text-xs text-gray-400 mb-2 italic">Aucune étape — cliquez + pour ajouter</div>
      )}

      <div className="space-y-2 mb-3">
        {steps.map((step, i) => (
          <div key={step.id} className="rounded-xl border border-white bg-white p-3 shadow-sm">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 flex-shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-bold text-gray-500">{step.ordre}</span>
              <div className="flex-1 min-w-0">
                <input
                  value={step.consigne}
                  onChange={(e) => updateStep(i, { consigne: e.target.value })}
                  placeholder="Consigne de l'étape"
                  className="w-full text-sm text-gray-800 outline-none placeholder-gray-300"
                />
                <div className="mt-1.5 flex gap-3">
                  <input
                    value={step.acteur ?? ''}
                    onChange={(e) => updateStep(i, { acteur: e.target.value || undefined })}
                    placeholder="Acteur"
                    className="flex-1 text-xs text-gray-400 outline-none placeholder-gray-300"
                  />
                  <input
                    value={step.outil ?? ''}
                    onChange={(e) => updateStep(i, { outil: e.target.value || undefined })}
                    placeholder="Outil / EPI"
                    className="flex-1 text-xs text-gray-400 outline-none placeholder-gray-300"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1 flex-shrink-0">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={step.critique}
                    onChange={(e) => updateStep(i, { critique: e.target.checked, pointControle: e.target.checked })}
                    className="h-3 w-3"
                  />
                  <span className="text-xs text-red-500 font-medium">Critique</span>
                </label>
                <button onClick={() => deleteStep(i)} className="text-xs text-gray-300 hover:text-red-400">✕</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={addStep}
        className="w-full rounded-xl border border-dashed border-gray-300 py-2 text-xs text-gray-400 hover:border-gray-400 transition"
      >
        + Étape
      </button>
    </div>
  );
}

export default function MoStep4Phases({ state, update, onNext, onBack, isSaving }: MoWizardStepProps) {
  const [activeTab, setActiveTab] = useState<PhaseKey>('preparation');

  const phases = state.phases;

  const updatePhase = (key: PhaseKey, steps: PhaseStep[]) => {
    update({ phases: { ...phases, [key]: steps } });
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-8">
      <h2 className="mb-2 text-xl font-black text-gray-900">Étape 4 — Phases de travail</h2>
      <p className="mb-6 text-sm text-gray-400">Définissez les étapes pour chaque phase. Les étapes critiques sont encadrées en rouge dans le logigramme terrain.</p>

      <div className="grid grid-cols-2 gap-6">
        {/* Éditeur de phases */}
        <div>
          <div className="mb-3 flex gap-1 rounded-xl border border-gray-100 bg-gray-50 p-1">
            {(['preparation', 'execution', 'finTache'] as PhaseKey[]).map((key) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${activeTab === key ? 'bg-white shadow text-gray-800' : 'text-gray-400 hover:text-gray-600'}`}
              >
                {PHASE_LABELS[key]}
                <span className="ml-1 text-gray-300">({phases[key].length})</span>
              </button>
            ))}
          </div>
          <PhaseEditor
            steps={phases[activeTab]}
            onChange={(steps) => updatePhase(activeTab, steps)}
            phaseKey={activeTab}
          />
        </div>

        {/* Preview logigramme live */}
        <div>
          <div className="mb-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Logigramme en direct</div>
          <LogiTechnicienPreview
            preparation={phases.preparation}
            execution={phases.execution}
            finTache={phases.finTache}
            className="max-h-[480px]"
          />
        </div>
      </div>

      <div className="mt-6 flex justify-between">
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

- [ ] **Step 3 : Commit**

```bash
git add src/components/modes-operatoires/wizard/MoStep4Phases.tsx
git commit -m "feat(mo): add MoStep4Phases wizard step with live SVG preview"
```

---

### Task 9 : Brancher `MoWizard` dans `MoWizardPage`

**Files:**
- Modify: `src/pages/MoWizardPage.tsx`

- [ ] **Step 1 : Remplacer le stub wizard par le vrai MoWizard**

Modifier `src/pages/MoWizardPage.tsx` — remplacer l'import manquant et le stub :

```tsx
// src/pages/MoWizardPage.tsx
import { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { SessionContext } from '../contexts/SessionContext';
import { useModeOperatoire } from '../hooks/useModeOperatoire';
import MoList from '../components/modes-operatoires/list/MoList';
import MoWizard from '../components/modes-operatoires/wizard/MoWizard';

type Screen = 'list' | 'wizard';

export default function MoWizardPage() {
  const session = useContext(SessionContext) as Session | null;
  const navigate = useNavigate();
  const mo = useModeOperatoire(session);
  const [screen, setScreen] = useState<Screen>('list');
  const [editDocId, setEditDocId] = useState<string | undefined>();

  if (!session) {
    navigate('/modes-operatoires');
    return null;
  }

  if (screen === 'wizard') {
    return (
      <MoWizard
        session={session}
        mo={mo}
        editDocId={editDocId}
        onDone={() => { setScreen('list'); setEditDocId(undefined); }}
      />
    );
  }

  return (
    <MoList
      docs={mo.docs}
      isLoading={mo.isLoading}
      session={session}
      onNew={() => { setEditDocId(undefined); setScreen('wizard'); }}
      onEdit={(id) => { setEditDocId(id); setScreen('wizard'); }}
      onDelete={mo.deleteMo}
    />
  );
}
```

- [ ] **Step 2 : TypeScript compile check**

Run: `npx tsc --noEmit`
Expected: aucune erreur

- [ ] **Step 3 : Test complet en dev**

Run: `npm run dev`

Parcours de test :
1. `/modes-operatoires/nouveau` → MoList vide
2. Clic "+ Nouveau mode opératoire" → MoWizard s'ouvre sur l'étape 1
3. Sélectionner un type d'opération → référence auto-générée
4. Clic "Charger template" (ex: Consignation) → tous les champs pré-remplis
5. "Suivant" → Étape 2 Consignes SSE, listes éditables
6. "Suivant" → Étape 3 EPI, liste avec EpiChecklistRow
7. "Suivant" → Étape 4 Phases, 3 onglets + logigramme SVG live
8. Ajouter une étape → logigramme se met à jour instantanément
9. Cocher "Critique" sur une étape → encadré rouge dans le logigramme
10. "Suivant" → placeholder étape 5 (Plan C)
11. Étapes 5, 6 → placeholders
12. "Terminer" → retour liste, le MO apparaît dans le tableau

Run: `npx vitest run`
Expected: tous les tests passent (18 existants + 4 SVG + 3 hook = 25)

- [ ] **Step 4 : Commit final Plan B**

```bash
git add src/pages/MoWizardPage.tsx
git commit -m "feat(mo): wire MoWizard into MoWizardPage — Plan B complete"
```

---

## Checklist de validation Plan B

- [ ] `npx tsc --noEmit` passe sans erreurs
- [ ] `npx vitest run` — tous les tests passent
- [ ] Le wizard démarre sur l'étape 1 avec 8 cartes de types d'opération
- [ ] "Charger template" pré-remplit toutes les étapes
- [ ] La référence est auto-générée selon le type (`MO-CONS-001`, etc.)
- [ ] Étape 4 : le logigramme SVG se met à jour en temps réel lors de l'édition
- [ ] Les étapes critiques sont encadrées en rouge dans le logigramme
- [ ] Un MO créé est sauvegardé dans Supabase et réappraît dans la liste après refresh
