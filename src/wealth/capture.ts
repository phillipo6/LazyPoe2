/** The image `wealth_capture` sends (wealth.rs, `packed`): four sizes, then the pixels. */
export function unpack(bytes: ArrayBuffer): { width: number; height: number; data: Uint8Array; game: { width: number; height: number } } {
  const sizes = new DataView(bytes);
  const [width, height, gameWidth, gameHeight] = [0, 4, 8, 12].map((at) => sizes.getInt32(at, true)) as [number, number, number, number];
  return { width, height, data: new Uint8Array(bytes, 16), game: { width: gameWidth, height: gameHeight } };
}
