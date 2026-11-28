import { en } from './en';

/* eslint-disable @typescript-eslint/no-explicit-any */
const LANGS: Record<string, any> = { en };
let current: any = en;

export function setLanguage(code: string): void {
  current = LANGS[code] ?? en;
}

function lookup(obj: any, path: string): unknown {
  let cur = obj;
  for (const part of path.split('.')) {
    if (cur == null) return undefined;
    cur = cur[part];
  }
  return cur;
}

/** Translate a dotted key ("office.hire") and fill {placeholders}. Missing keys return the key. */
export function t(key: string, params?: Record<string, string | number>): string {
  const raw = lookup(current, key) ?? lookup(en, key);
  if (typeof raw !== 'string') return key;
  if (!params) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, p) => (p in params ? String(params[p]) : m));
}

/** For arrays of strings (tips, tutorial lines). */
export function tList(key: string): string[] {
  const raw = lookup(current, key) ?? lookup(en, key);
  return Array.isArray(raw) ? (raw as string[]) : [];
}
