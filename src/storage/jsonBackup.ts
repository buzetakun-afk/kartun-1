import { CharacterAsset, JsonBackupPayload, StudioProject } from '../types/puppet';
import { createBuiltinCharacters } from '../engine/characterCatalog';
import { sanitizeCharacter } from './indexedDb';

export function exportProjectToJson(
  project: StudioProject,
  characters: CharacterAsset[]
): void {
  const payload: JsonBackupPayload = {
    app: 'personal-2d-cartoon-puppet-studio',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    project,
    characters,
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const slug = project.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'puppet-project';

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${slug}-backup.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function importProjectFromJsonFile(
  file: File
): Promise<{ project: StudioProject; characters: CharacterAsset[] }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Tidak dapat membaca file cadangan.'));
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<JsonBackupPayload>;
        if (
          !parsed ||
          parsed.app !== 'personal-2d-cartoon-puppet-studio' ||
          !parsed.project ||
          !Array.isArray(parsed.characters)
        ) {
          reject(
            new Error(
              'Format cadangan tidak valid. Pilih file JSON yang diekspor dari Personal 2D Cartoon Puppet Studio.'
            )
          );
          return;
        }

        const valid = parsed.characters
          .map(sanitizeCharacter)
          .filter((c): c is CharacterAsset => c !== null);
        const builtins = createBuiltinCharacters();
        const existingIds = new Set(valid.map((c) => c.id));
        const missingBuiltins = builtins.filter((b) => !existingIds.has(b.id));
        const characters = [...valid, ...missingBuiltins];

        resolve({
          project: {
            ...parsed.project,
            updatedAt: Date.now(),
          },
          characters,
        });
      } catch {
        reject(new Error('Gagal membaca isi file cadangan JSON.'));
      }
    };
    reader.readAsText(file);
  });
}
