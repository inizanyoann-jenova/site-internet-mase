import type { ProcessDefinition } from '../../types/cartographie';

export function sortRealisation(processes: ProcessDefinition[]): ProcessDefinition[][] {
  const realisation = processes.filter((p) => p.type === 'realisation');
  if (realisation.length === 0) return [];

  const ordered: ProcessDefinition[] = [];
  const orderedIds = new Set<string>();

  let current = realisation.filter(
    (p) => !p.afterProcessId || !realisation.find((r) => r.id === p.afterProcessId),
  );
  let safetyCounter = 0;
  while (current.length > 0 && ordered.length < realisation.length && safetyCounter < realisation.length + 1) {
    safetyCounter++;
    current.forEach((p) => { if (!orderedIds.has(p.id)) { ordered.push(p); orderedIds.add(p.id); } });
    current = realisation.filter(
      (p) => !orderedIds.has(p.id) && !!p.afterProcessId && orderedIds.has(p.afterProcessId!),
    );
  }
  realisation.forEach((p) => { if (!orderedIds.has(p.id)) ordered.push(p); });

  const groups: ProcessDefinition[][] = [];
  ordered.forEach((p) => {
    if (p.parallelGroupId) {
      const existing = groups.find((g) => g[0]?.parallelGroupId === p.parallelGroupId);
      if (existing) { existing.push(p); return; }
    }
    groups.push([p]);
  });
  return groups;
}
