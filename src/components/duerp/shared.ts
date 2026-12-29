import type { DuerpDoc } from '../../types/duerp';

export interface EtapeProps {
  doc: DuerpDoc;
  update: (patch: Partial<DuerpDoc> | ((d: DuerpDoc) => Partial<DuerpDoc>)) => void;
}
