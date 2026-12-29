// src/main.tsx
import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import { SessionContext } from './contexts/SessionContext';
import App from './App';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import DuerpPage from './pages/DuerpPage';
import AccueilPage from './pages/AccueilPage';
import CauseriePage from './pages/CauseriePage';
import VisitePage from './pages/VisitePage';
import PlanPreventionPage from './pages/PlanPreventionPage';
import AuditBlancPage from './pages/AuditBlancPage';
import MatricePage from './pages/MatricePage';
import DashboardPage from './pages/DashboardPage';
import DashboardOnboardingPage from './pages/DashboardOnboardingPage';
import DashboardJoinPage from './pages/DashboardJoinPage';
import DashboardTeamPage from './pages/DashboardTeamPage';
import DashboardPurchasePage from './pages/DashboardPurchasePage';
import DashboardDuerpPage from './pages/DashboardDuerpPage';
import DashboardActionsPage from './pages/DashboardActionsPage';
import DashboardAccidentsPage from './pages/DashboardAccidentsPage';
import DashboardHabilitationsPage from './pages/DashboardHabilitationsPage';
import DashboardKPIsPage from './pages/DashboardKPIsPage';
import DashboardRevuePage from './pages/DashboardRevuePage';
import DashboardObjectifsPage from './pages/DashboardObjectifsPage';
import DashboardQualitePage from './pages/DashboardQualitePage';
import DashboardRHPage from './pages/DashboardRHPage';
import DashboardReunionsPage from './pages/DashboardReunionsPage';
import DashboardExportPage from './pages/DashboardExportPage';
import DashboardParametresPage from './pages/DashboardParametresPage';
import DashboardJournalAuditPage from './pages/DashboardJournalAuditPage';
import DashboardEnvironnementPage from './pages/DashboardEnvironnementPage';
import DashboardFournisseursPage from './pages/DashboardFournisseursPage';
import DashboardRGPDPage from './pages/DashboardRGPDPage';
import DashboardCalendrierPage from './pages/DashboardCalendrierPage';
import DashboardVeillePage from './pages/DashboardVeillePage';
import DashboardNotificationsPage from './pages/DashboardNotificationsPage';
import DashboardRecherchePage from './pages/DashboardRecherchePage';
import DashboardRisqueChantierPage from './pages/DashboardRisqueChantierPage';
import CartographieLandingPage from './pages/CartographieLandingPage';
import CartographieWizardPage from './pages/CartographieWizardPage';
import ProceduresLandingPage from './pages/ProceduresLandingPage';
import ProceduresWizardPage from './pages/ProceduresWizardPage';
import MoLandingPage from './pages/MoLandingPage';
import MoWizardPage from './pages/MoWizardPage';
import LogiTechnicienTerrainPage from './pages/LogiTechnicienTerrainPage';
import './index.css';

function Root() {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  return (
    <SessionContext.Provider value={session}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/connexion" element={<LoginPage />} />
          <Route path="/document-unique" element={<DuerpPage />} />
          <Route path="/accueil-securite" element={<AccueilPage />} />
          <Route path="/causerie" element={<CauseriePage />} />
          <Route path="/visite-terrain" element={<VisitePage />} />
          <Route path="/plan-de-prevention" element={<PlanPreventionPage />} />
          <Route path="/audit-a-blanc" element={<AuditBlancPage />} />
          <Route path="/outil" element={<App />} />
          <Route path="/matrice-polyvalence" element={<MatricePage />} />
          <Route path="/dashboard" element={<DashboardPage session={session} />} />
          <Route path="/dashboard/onboarding" element={<DashboardOnboardingPage session={session} />} />
          <Route path="/dashboard/rejoindre" element={<DashboardJoinPage session={session} />} />
          <Route path="/dashboard/equipe" element={<DashboardTeamPage session={session} />} />
          <Route path="/dashboard/acheter" element={<DashboardPurchasePage session={session} />} />
          <Route path="/dashboard/duerp" element={<DashboardDuerpPage session={session} />} />
          <Route path="/dashboard/actions" element={<DashboardActionsPage session={session} />} />
          <Route path="/dashboard/accidents" element={<DashboardAccidentsPage session={session} />} />
          <Route path="/dashboard/habilitations" element={<DashboardHabilitationsPage session={session} />} />
          <Route path="/dashboard/kpis" element={<DashboardKPIsPage session={session} />} />
          <Route path="/dashboard/revue" element={<DashboardRevuePage session={session} />} />
          <Route path="/dashboard/objectifs" element={<DashboardObjectifsPage session={session} />} />
          <Route path="/dashboard/audits" element={<DashboardQualitePage session={session} />} />
          <Route path="/dashboard/rh" element={<DashboardRHPage session={session} />} />
          <Route path="/dashboard/reunions" element={<DashboardReunionsPage session={session} />} />
          <Route path="/dashboard/export" element={<DashboardExportPage session={session} />} />
          <Route path="/dashboard/parametres" element={<DashboardParametresPage session={session} />} />
          <Route path="/dashboard/journal-audit" element={<DashboardJournalAuditPage session={session} />} />
          <Route path="/dashboard/environnement" element={<DashboardEnvironnementPage session={session} />} />
          <Route path="/dashboard/fournisseurs" element={<DashboardFournisseursPage session={session} />} />
          <Route path="/dashboard/rgpd" element={<DashboardRGPDPage session={session} />} />
          <Route path="/dashboard/calendrier" element={<DashboardCalendrierPage session={session} />} />
          <Route path="/dashboard/veille" element={<DashboardVeillePage session={session} />} />
          <Route path="/dashboard/notifications" element={<DashboardNotificationsPage session={session} />} />
          <Route path="/dashboard/recherche" element={<DashboardRecherchePage session={session} />} />
          <Route path="/dashboard/risque-chantier" element={<DashboardRisqueChantierPage session={session} />} />
          <Route path="/cartographie" element={<CartographieLandingPage />} />
          <Route path="/cartographie/wizard" element={<CartographieWizardPage />} />
          <Route path="/procedures" element={<ProceduresLandingPage />} />
          <Route path="/procedures/wizard" element={<ProceduresWizardPage />} />
          <Route path="/modes-operatoires" element={<MoLandingPage />} />
          <Route path="/modes-operatoires/nouveau" element={<MoWizardPage />} />
          <Route path="/modes-operatoires/:id/terrain" element={<LogiTechnicienTerrainPage />} />
          <Route path="/modes-operatoires/:id" element={<MoWizardPage />} />
        </Routes>
      </BrowserRouter>
    </SessionContext.Provider>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><Root /></React.StrictMode>
);
