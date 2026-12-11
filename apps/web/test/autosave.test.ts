import { describe, expect, test } from "bun:test";

import { createAutosaver, type Patch, type SaveStatus } from "../src/editor/autosave";

/** Manual clock so tests control debounce time without real waiting. */
function fakeTimers() {
  let now = 0;
  let nextId = 1;
  const pending = new Map<number, { at: number; fn: () => void }>();
  return {
    setTimeout: (fn: () => void, ms: number) => {
      const id = nextId++;
      pending.set(id, { at: now + ms, fn });
      return id;
    },
    clearTimeout: (id: unknown) => void pending.delete(id as number),
    advance(ms: number) {
      now += ms;
      for (const [id, t] of pending) {
        if (t.at <= now) {
          pending.delete(id);
          t.fn();
        }
      }
    },
  };
}

/** A save function whose promises the test resolves or rejects by hand. */
function controllableSave() {
  const calls: Patch[] = [];
  const settlers: { resolve: () => void; reject: (e: Error) => void }[] = [];
  return {
    calls,
    save: (patch: Patch) => {
      calls.push(patch);
      return new Promise<void>((resolve, reject) => settlers.push({ resolve, reject }));
    },
    resolve: (i = settlers.length - 1) => settlers[i]!.resolve(),
    reject: (message: string, i = settlers.length - 1) => settlers[i]!.reject(new Error(message)),
  };
}

const tick = () => new Promise((r) => setTimeout(r, 0));

function setup(delayMs = 800) {
  const timers = fakeTimers();
  const api = controllableSave();
  const statuses: SaveStatus[] = [];
  const saver = createAutosaver({
    save: api.save,
    delayMs,
    timers,
    onStatusChange: (s) => statuses.push(s),
  });
  return { timers, api, saver, statuses };
}

describe("autosaver", () => {
  test("rapid edits send one request with the latest value after the quiet period", async () => {
    const { timers, api, saver } = setup();
    saver.update({ title: "H" });
    timers.advance(500);
    saver.update({ title: "He" });
    timers.advance(500);
    saver.update({ title: "Hello" });
    expect(api.calls).toHaveLength(0);
    timers.advance(799);
    expect(api.calls).toHaveLength(0);
    timers.advance(1);
    expect(api.calls).toEqual([{ title: "Hello" }]);
  });

  test("title and content edits within the window are sent together", () => {
    const { timers, api, saver } = setup();
    saver.update({ title: "T" });
    saver.update({ content: [{ id: "1" }] });
    timers.advance(800);
    expect(api.calls).toEqual([{ title: "T", content: [{ id: "1" }] }]);
  });

  test("status goes saving then saved", async () => {
    const { timers, api, saver, statuses } = setup();
    saver.update({ title: "x" });
    expect(saver.status).toBe("idle");
    timers.advance(800);
    expect(saver.status).toBe("saving");
    api.resolve();
    await tick();
    expect(saver.status).toBe("saved");
    expect(statuses).toEqual(["saving", "saved"]);
  });

  test("a failed save reports the error and retry resends the same changes", async () => {
    const { timers, api, saver } = setup();
    saver.update({ title: "x" });
    timers.advance(800);
    api.reject("boom");
    await tick();
    expect(saver.status).toBe("error");
    expect(saver.error).toBe("boom");

    saver.retry();
    expect(api.calls).toEqual([{ title: "x" }, { title: "x" }]);
    api.resolve();
    await tick();
    expect(saver.status).toBe("saved");
    expect(saver.error).toBeNull();
  });

  test("a new edit after a failure still includes the unsaved earlier change", async () => {
    const { timers, api, saver } = setup();
    saver.update({ title: "x" });
    timers.advance(800);
    api.reject("boom");
    await tick();
    saver.update({ content: [] });
    timers.advance(800);
    expect(api.calls[1]).toEqual({ title: "x", content: [] });
  });

  test("edits made while a save is in flight are sent after it, never concurrently", async () => {
    const { timers, api, saver } = setup();
    saver.update({ title: "a" });
    timers.advance(800);
    saver.update({ title: "ab" });
    timers.advance(800);
    expect(api.calls).toEqual([{ title: "a" }]);
    api.resolve(0);
    await tick();
    expect(api.calls).toEqual([{ title: "a" }, { title: "ab" }]);
    expect(saver.status).toBe("saving");
    api.resolve(1);
    await tick();
    expect(saver.status).toBe("saved");
  });

  test("flush saves pending changes immediately", async () => {
    const { api, saver } = setup();
    saver.update({ title: "now" });
    const done = saver.flush();
    expect(api.calls).toEqual([{ title: "now" }]);
    api.resolve();
    await done;
    expect(saver.status).toBe("saved");
  });

  test("dispose cancels a pending save", () => {
    const { timers, api, saver } = setup();
    saver.update({ title: "x" });
    saver.dispose();
    timers.advance(5000);
    expect(api.calls).toHaveLength(0);
  });
});
