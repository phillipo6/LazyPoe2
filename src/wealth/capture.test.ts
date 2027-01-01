import { expect, it } from "vitest";
import { unpack } from "./capture";

it("reads the sizes then the pixels, as wealth.rs writes them", () => {
  const sent = new Uint8Array([2, 0, 0, 0, 1, 0, 0, 0, 0, 15, 0, 0, 112, 8, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8]);
  expect(unpack(sent.buffer)).toEqual({ width: 2, height: 1, data: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]), game: { width: 3840, height: 2160 } });
});
