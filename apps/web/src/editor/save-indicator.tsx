import type { SaveStatus } from "./autosave";

type Props = { status: SaveStatus; error: string | null; onRetry: () => void };

export function SaveIndicator({ status, error, onRetry }: Props) {
  if (status === "error") {
    return (
      <span
        role="alert"
        title={error ?? undefined}
        className="text-sm whitespace-nowrap text-destructive"
      >
        Couldn't save.{" "}
        <button type="button" className="underline" onClick={onRetry}>
          Retry
        </button>
      </span>
    );
  }
  const label = status === "saving" ? "Saving…" : status === "saved" ? "Saved" : "";
  return (
    <span aria-live="polite" className="text-sm text-muted-foreground">
      {label}
    </span>
  );
}
