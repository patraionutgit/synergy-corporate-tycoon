import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { deserialize, serialize, type GameState } from '../engine';
import { isNative } from './platform';

/** Backup file format: a small envelope around the normal versioned save. */
interface BackupFile {
  app: 'synergy';
  exportedAt: string;
  save: string;
}

function fileName(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `synergy-backup-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
}

/**
 * Exports the current progress to a .json file. On Android the file is written
 * to the app cache and handed to the share sheet (save to Files, Drive, email...).
 * In the browser it is downloaded.
 */
export async function exportBackup(state: GameState): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const body: BackupFile = { app: 'synergy', exportedAt: new Date().toISOString(), save: serialize(state) };
  const json = JSON.stringify(body);
  const name = fileName();
  if (isNative()) {
    const { uri } = await Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 });
    try {
      await Share.share({ title: name, files: [uri], dialogTitle: 'Save your SYNERGY! backup' });
      return 'shared';
    } catch {
      return 'cancelled'; // user closed the share sheet
    }
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}

/** Parses and validates a backup file. Throws with a readable message if it is not one. */
export function parseBackup(text: string): GameState {
  let body: Partial<BackupFile>;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error('not-json');
  }
  if (body?.app !== 'synergy' || typeof body.save !== 'string') throw new Error('not-synergy');
  return deserialize(body.save);
}
