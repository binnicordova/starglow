import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import {
  BackupData,
  backupFileName,
  MAX_BACKUP_BYTES,
  ParseResult,
  parseBackup,
  serializeBackup,
} from '../domain/backup';
import { DayKey } from '../domain/dates';

/** Writes the backup to the cache folder and opens the share sheet (Drive, Files, email...). */
export async function exportBackup(data: BackupData, today: DayKey): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('sharing-unavailable');
  const file = new File(Paths.cache, backupFileName(today));
  file.create({ overwrite: true });
  await file.write(serializeBackup(data, new Date()));
  try {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save your Starglow backup' });
  } finally {
    // The file holds personal notes; don't leave a copy in the cache once it's been handed off.
    if (file.exists) file.delete();
  }
}

/** Lets the user pick a backup file. Resolves `null` when they cancel. */
export async function pickBackup(): Promise<ParseResult | null> {
  // Backups saved to Drive or Downloads often lose their JSON type, so accept any file and validate it.
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled || !picked.result) return null;
  const file = picked.result;
  if (file.size > MAX_BACKUP_BYTES) return { ok: false, reason: 'invalid' };
  return parseBackup(await file.text());
}
