/**
 * Real GIF / MP4 Media Manifest for 6-hole Bansuri notes.
 *
 * To swap in real hand/embouchure clips later:
 * 1. Drop your file into `public/media/bansuri/` (e.g. `ga.gif` or `sa.mp4`).
 * 2. Uncomment or add the matching entry below.
 * BansuriDiagram will automatically render it right above the animated SVG chart!
 */
export interface SwaraMediaEntry {
  url: string;
  type: 'gif' | 'video';
}

export const BANSURI_MEDIA_SLOTS: Record<string, SwaraMediaEntry> = {
  // Example:
  // S: { url: '/media/bansuri/sa.gif', type: 'gif' },
  // G: { url: '/media/bansuri/ga.mp4', type: 'video' },
};
