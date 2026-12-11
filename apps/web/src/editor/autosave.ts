/**
 * Framework-agnostic debounced autosave. Edits are merged into one pending patch; a save is sent
 * once edits stop for `delayMs`. Only one request is ever in flight; edits made meanwhile go out
 * after it. A failed patch is kept and merged into later edits, so nothing is lost until it saves.
 */
export type Patch = { title?: string; content?: unknown[] };
export type SaveStatus = "idle" | "saving" | "saved" | "error";

type TimerApi = {
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (id: unknown) => void;
};

export type AutosaverOptions = {
  save: (patch: Patch) => Promise<unknown>;
  delayMs?: number;
  onStatusChange?: (status: SaveStatus, error: string | null) => void;
  /** Injectable for tests. */
  timers?: TimerApi;
};

export function createAutosaver({
  save,
  delayMs = 800,
  onStatusChange,
  timers = globalThis as unknown as TimerApi,
}: AutosaverOptions) {
  let pending: Patch | null = null;
  let timer: unknown = null;
  let inFlight: Promise<void> | null = null;
  let status: SaveStatus = "idle";
  let error: string | null = null;
  let disposed = false;

  const setStatus = (next: SaveStatus, nextError: string | null = null) => {
    status = next;
    error = nextError;
    onStatusChange?.(next, nextError);
  };

  const cancelTimer = () => {
    if (timer !== null) timers.clearTimeout(timer);
    timer = null;
  };

  function send(): Promise<void> {
    if (inFlight) return inFlight;
    if (!pending) return Promise.resolve();
    const patch = pending;
    pending = null;
    setStatus("saving");
    inFlight = save(patch).then(
      () => {
        inFlight = null;
        if (pending && !disposed) {
          // Edits arrived during the request; they are sent only if their quiet period elapsed.
          if (timer === null) return send();
          setStatus("saving");
          return;
        }
        setStatus("saved");
      },
      (e: unknown) => {
        inFlight = null;
        pending = { ...patch, ...pending };
        setStatus("error", e instanceof Error ? e.message : "Could not save");
      },
    );
    return inFlight;
  }

  return {
    get status() {
      return status;
    },
    /** Unsent changes exist (debouncing, failed, or queued behind an in-flight request). */
    get hasPending() {
      return pending !== null;
    },
    get error() {
      return error;
    },
    update(patch: Patch) {
      if (disposed) return;
      pending = { ...pending, ...patch };
      cancelTimer();
      timer = timers.setTimeout(() => {
        timer = null;
        void send();
      }, delayMs);
    },
    /** Send pending changes now (e.g. before leaving the page). */
    async flush() {
      cancelTimer();
      if (inFlight) await inFlight;
      return send();
    },
    /** Resend after an error. */
    retry() {
      cancelTimer();
      return send();
    },
    dispose() {
      disposed = true;
      cancelTimer();
    },
  };
}

export type Autosaver = ReturnType<typeof createAutosaver>;
