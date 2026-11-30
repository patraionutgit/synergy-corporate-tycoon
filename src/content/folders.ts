/**
 * KPI folders: every KPI you meet turns into a folder of CVs and Insights.
 * Normal folders are manila, gold folders are rarer and richer.
 */
export type FolderKind = 'normal' | 'gold';

/** CVs inside a folder. */
export const FOLDER_CVS: Record<FolderKind, number> = { normal: 3, gold: 8 };

/** Insights inside a folder (random in [min, max]) before the years multiplier. */
export const FOLDER_INSIGHTS: Record<FolderKind, [number, number]> = { normal: [50, 75], gold: [100, 150] };

/**
 * Folder Insights grow with your years in the corporation: ×1 for years 1–8,
 * then ×1.5 more every 5 years (years 9–13 ×1.5, 14–18 ×2.25, ...).
 */
export function folderInsightScale(years: number): number {
  return years <= 8 ? 1 : Math.pow(1.5, Math.ceil((years - 8) / 5));
}

/** KPIs needed for the yearly review, and how many of their folders are gold, by years in the corporation. */
export const KPI_STEPS: { fromYear: number; kpis: number; gold: number }[] = [
  { fromYear: 1, kpis: 9, gold: 1 },
  { fromYear: 10, kpis: 12, gold: 2 },
  { fromYear: 25, kpis: 16, gold: 3 },
  { fromYear: 50, kpis: 20, gold: 4 },
  { fromYear: 75, kpis: 24, gold: 5 },
];

export function kpiStep(years: number) {
  let step = KPI_STEPS[0];
  for (const s of KPI_STEPS) if (years >= s.fromYear) step = s;
  return step;
}
