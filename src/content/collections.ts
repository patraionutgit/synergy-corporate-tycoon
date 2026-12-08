/**
 * CV collections: finding CVs of a department gives that department a
 * permanent production bonus. Steps are by CVs found in it (26 per department:
 * 22 employees, the manager, the Vision, Luck and Crisis managers).
 */
export const COLLECTION_STEPS: { found: number; bonus: number }[] = [
  { found: 5, bonus: 0.05 },
  { found: 10, bonus: 0.1 },
  { found: 15, bonus: 0.15 },
  { found: 20, bonus: 0.2 },
  { found: 26, bonus: 0.4 },
];
