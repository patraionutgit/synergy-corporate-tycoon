/**
 * CV collections: finding CVs of a department gives that department a
 * permanent production bonus. Steps are by CVs found in it (15 per department:
 * 12 employees, the manager, the Vision manager and the Luck manager).
 */
export const COLLECTION_STEPS: { found: number; bonus: number }[] = [
  { found: 5, bonus: 0.05 },
  { found: 10, bonus: 0.1 },
  { found: 15, bonus: 0.25 },
];
