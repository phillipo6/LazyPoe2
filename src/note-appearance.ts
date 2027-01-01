/** Persisted overlay appearance. Text remains in the existing plain-text notepad. */
export interface NoteAppearance {
  pinned: boolean;
  font: 'sans-serif' | 'serif' | 'monospace';
  size: number;
  color: string;
  background: number;
  x: number;
  y: number;
  width: number;
  height: number;
}
export const defaultNoteAppearance = (): NoteAppearance => ({
  pinned: false, font: 'sans-serif', size: 20, color: '#e8e2d0',
  background: 0.8, x: 80, y: 80, width: 320, height: 180,
});
