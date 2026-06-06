-- Ajout de process_id sur process_sheets pour relier une fiche à son processus source
-- Permet d'éviter les doublons lors des sauvegardes répétées (Phase 2)
ALTER TABLE public.process_sheets
  ADD COLUMN IF NOT EXISTS process_id text DEFAULT NULL;

-- Index partiel unique : une seule fiche par processus par map
CREATE UNIQUE INDEX IF NOT EXISTS process_sheets_map_process_id_uniq
  ON public.process_sheets (map_id, process_id)
  WHERE process_id IS NOT NULL;
