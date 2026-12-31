import { Directory, File, Paths } from 'expo-file-system';

const folder = () => new Directory(Paths.document, 'voices');

export const voiceUri = async (id: string) => new File(folder(), id).uri;

/** Delete recordings that no task uses any more. */
export async function pruneVoices(keep: Set<string>) {
  if (!folder().exists) return;
  for (const file of folder().list()) if (!keep.has(file.name)) file.delete();
}
