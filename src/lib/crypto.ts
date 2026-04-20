// =============================================================================
// Client-side SHA256 for duplicate detection [M04]
// =============================================================================

/**
 * Compute SHA256 hash of a File using the Web Crypto API.
 * Returns a hex string.
 */
export async function computeFileHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Format file size in human-readable string.
 * For integer sizes (e.g., exactly 1024 bytes), shows without decimal places.
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, i);
  // If the value is a whole number, show without decimal places
  const formatted = Number.isInteger(value) ? value.toFixed(0) : value.toFixed(1);
  return `${formatted} ${units[i]}`;
}

/**
 * Get file extension from filename.
 */
export function getFileExtension(filename: string): string {
  return filename.split('.').pop()?.toLowerCase() ?? '';
}

/**
 * Map file extension to our FileType enum.
 */
export function extensionToFileType(ext: string): 'pdf' | 'docx' | 'xlsx' | 'csv' | 'txt' | null {
  const map: Record<string, 'pdf' | 'docx' | 'xlsx' | 'csv' | 'txt'> = {
    pdf: 'pdf',
    docx: 'docx',
    xlsx: 'xlsx',
    csv: 'csv',
    txt: 'txt',
  };
  return map[ext] ?? null;
}