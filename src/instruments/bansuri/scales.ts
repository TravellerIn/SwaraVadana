import { BaseScale } from '../../core/types';

/**
 * Standard 6-hole Hindustani Bansuri base scales.
 * In North Indian bansuri naming, the scale indicates the tonic "Sa"
 * played with the top 3 holes closed.
 */
export const BANSURI_SCALES: BaseScale[] = [
  {
    id: 'C_MEDIUM',
    label: 'C Natural (Medium)',
    subtitle: 'Beginner friendly · Sa = 523.25 Hz',
    saHz: 523.25,
  },
  {
    id: 'G_BASE',
    label: 'G Natural (Bass)',
    subtitle: 'Warm classical tone · Sa = 392.00 Hz',
    saHz: 392.0,
  },
  {
    id: 'A_MEDIUM',
    label: 'A Natural (Medium)',
    subtitle: 'Bright & easy reach · Sa = 440.00 Hz',
    saHz: 440.0,
  },
  {
    id: 'E_BASE',
    label: 'E Natural (Bass)',
    subtitle: 'Deep concert bansuri · Sa = 329.63 Hz',
    saHz: 329.63,
  },
  {
    id: 'D_MEDIUM',
    label: 'D Natural (Medium)',
    subtitle: 'Crisp solo scale · Sa = 587.33 Hz',
    saHz: 587.33,
  },
  {
    id: 'F_MEDIUM',
    label: 'F Natural (Medium)',
    subtitle: 'Balanced mid range · Sa = 349.23 Hz',
    saHz: 349.23,
  },
];

export const DEFAULT_SCALE_ID = 'C_MEDIUM';

export function getScaleById(scaleId: string): BaseScale {
  return BANSURI_SCALES.find((s) => s.id === scaleId) ?? BANSURI_SCALES[0];
}
