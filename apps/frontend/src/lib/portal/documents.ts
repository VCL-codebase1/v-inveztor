import { toast } from './toast';

/**
 * FE-only stand-in for the signed-URL document viewer.
 * Real previews arrive with file storage + the backend.
 */
export async function openDocInNewTab(fileUrl?: string): Promise<void> {
  if (!fileUrl) return;
  toast.info('Document preview opens once file storage is connected.');
}
