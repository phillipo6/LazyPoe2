import { afterEach, describe, expect, it, vi } from "vitest";
import { noteRefresh } from "./note-refresh";
afterEach(()=>vi.useRealTimers());
describe("note refresh lifetime",()=>{
 it("ignores a late read after deletion and never restarts its timer",async()=>{
  vi.useFakeTimers();let resolve!:(value:number)=>void;
  const read=vi.fn(()=>new Promise<number>(r=>resolve=r));const apply=vi.fn();
  const dispose=noteRefresh(read,apply);dispose();resolve(3);
  await vi.runAllTimersAsync();expect(apply).not.toHaveBeenCalled();expect(read).toHaveBeenCalledTimes(1);
 });
 it("applies an answer once, until it changes or comes back after a failure",async()=>{
  vi.useFakeTimers();const apply=vi.fn();
  const answers=[{a:1},{a:1},{a:2},null,{a:2}];
  const read=vi.fn(async()=>{const next=answers.shift();if(!next)throw new Error("hidden");return next;});
  const dispose=noteRefresh(read,apply);await vi.advanceTimersByTimeAsync(450);dispose();
  expect(read).toHaveBeenCalledTimes(5);
  expect(apply.mock.calls).toEqual([[{a:1}],[{a:2}],[undefined],[{a:2}]]);
 });
 it("clears removed data on failure and cancels scheduled polling",async()=>{
  vi.useFakeTimers();const apply=vi.fn();const read=vi.fn().mockRejectedValue(new Error("removed"));
  const dispose=noteRefresh(read,apply);await Promise.resolve();await Promise.resolve();
  expect(apply).toHaveBeenCalledWith(undefined);dispose();await vi.runAllTimersAsync();expect(read).toHaveBeenCalledTimes(1);
 });
});
