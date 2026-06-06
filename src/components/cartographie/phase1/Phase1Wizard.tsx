// src/components/cartographie/phase1/Phase1Wizard.tsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import type { ProcessMap, ProcessDefinition } from '../../../types/cartographie';
import type { UseCartographieReturn } from '../../../hooks/useCartographie';
import WizardProgress from '../shared/WizardProgress';
import Step1Company from './Step1Company';
import Step2AIGeneration from './Step2AIGeneration';
import Step3Pilotage from './Step3Pilotage';
import Step4Realisation from './Step4Realisation';
import Step5Support from './Step5Support';
import Step6Validation from './Step6Validation';
import Step7Preview from './Step7Preview';
import Step8Export from './Step8Export';

interface Props {
  session: Session;
  cartographie: UseCartographieReturn;
}

export interface Phase1State {
  companyName: string;
  sector: string;
  city: string;
  headcount: number;
  sseManagerName: string;
  sseManagerRole: string;
  documentDate: string;
  processes: ProcessDefinition[];
  aiSource?: 'web_search' | 'sector_model';
  aiSourceSummary?: string;
  savedMapId?: string;
}

export interface StepProps {
  state: Phase1State;
  update: (patch: Partial<Phase1State>) => void;
  onNext: (patch?: Partial<Phase1State>) => Promise<void>;
  onBack: () => void;
  isSaving: boolean;
  cartographie: UseCartographieReturn;
}

const EMPTY_STATE: Phase1State = {
  companyName: '',
  sector: '',
  city: '',
  headcount: 0,
  sseManagerName: '',
  sseManagerRole: '',
  documentDate: new Date().toISOString().split('T')[0],
  processes: [],
};

function mapToPhase1State(map: ProcessMap): Phase1State {
  return {
    companyName: map.companyName,
    sector: map.sector,
    city: map.cartographyData.city ?? '',
    headcount: map.headcount,
    sseManagerName: map.sseManagerName,
    sseManagerRole: map.sseManagerRole,
    documentDate: map.documentDate,
    processes: map.cartographyData.processes,
    savedMapId: map.id,
  };
}

export default function Phase1Wizard({ session, cartographie }: Props) {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<Phase1State>(EMPTY_STATE);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (cartographie.map) {
      setState(mapToPhase1State(cartographie.map));
      // Ne forcer step=7 qu'au chargement initial (step===1), pas après chaque sauvegarde
      // (sinon setStep(7) écraserait le passage à l'étape 8 après validation de l'étape 7)
      if (cartographie.map.phase1Completed) setStep((s) => (s === 1 ? 7 : s));
    }
  }, [cartographie.map]);

  const update = (patch: Partial<Phase1State>) =>
    setState((prev) => ({ ...prev, ...patch }));

  const saveAndNext = async (patch?: Partial<Phase1State>) => {
    const next = patch ? { ...state, ...patch } : state;
    setState(next);
    setIsSaving(true);
    setSaveError(null);
    try {
      const saved = await cartographie.saveMap({
        id: next.savedMapId,
        companyName: next.companyName,
        sector: next.sector,
        headcount: next.headcount,
        sseManagerName: next.sseManagerName,
        sseManagerRole: next.sseManagerRole,
        documentDate: next.documentDate,
        cartographyData: { processes: next.processes, city: next.city },
        phase1Completed: step === 7,
        phase2Completed: false,
      });
      if (!next.savedMapId) {
        setState((prev) => ({ ...prev, savedMapId: saved.id }));
      }
      setStep((s) => Math.min(s + 1, 8));
    } catch (e) {
      console.error('Erreur sauvegarde:', e);
      setSaveError('Erreur lors de la sauvegarde. Veuillez réessayer.');
    } finally {
      setIsSaving(false);
    }
  };

  const goBack = () => setStep((s) => Math.max(s - 1, 1));

  const stepProps = { state, update, onNext: saveAndNext, onBack: goBack, isSaving, cartographie };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f5f5f3' }}>
      <nav
        className="flex items-center justify-between px-6 py-3"
        style={{ backgroundColor: 'var(--mase-primary)' }}
      >
        <Link to="/" className="text-lg font-bold text-white">MASE</Link>
        <span className="text-sm text-white/70">{session.user.email}</span>
      </nav>

      {saveError && (
        <div className="bg-red-50 border-b border-red-200 px-6 py-2 text-sm text-red-700 text-center">
          {saveError}
        </div>
      )}

      <div className="mx-auto max-w-2xl px-6 py-8">
        <div className="mb-8">
          <WizardProgress currentStep={step} totalSteps={8} />
        </div>

        {step === 1 && <Step1Company {...stepProps} />}
        {step === 2 && <Step2AIGeneration {...stepProps} />}
        {step === 3 && <Step3Pilotage {...stepProps} />}
        {step === 4 && <Step4Realisation {...stepProps} />}
        {step === 5 && <Step5Support {...stepProps} />}
        {step === 6 && <Step6Validation {...stepProps} />}
        {step === 7 && <Step7Preview {...stepProps} />}
        {step === 8 && <Step8Export {...stepProps} />}
      </div>
    </div>
  );
}
