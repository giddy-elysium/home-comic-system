import { AlertCircle, Check, LoaderCircle, Star } from "lucide-react";

import type { IssueStatus } from "@/lib/collection";
import { cn } from "@/lib/utils";

type StatusToggleProps = {
  status: IssueStatus | null;
  saving?: boolean;
  failed?: boolean;
  onChange: (status: IssueStatus | null) => void;
  onRetry?: () => void;
};

const options = [
  { value: "owned", label: "Owned", Icon: Check, pressed: "bg-owned text-on-owned" },
  { value: "wanted", label: "Wanted", Icon: Star, pressed: "bg-wanted text-on-wanted" }
] as const;

export function StatusToggle({ status, saving = false, failed = false, onChange, onRetry }: StatusToggleProps) {
  return (
    <div>
      <div
        role="group"
        aria-label="Collection status"
        className={cn(
          "inline-flex overflow-hidden rounded-control border border-border-strong bg-surface",
          failed && "border-2 border-danger",
          saving && "opacity-70"
        )}
      >
        {options.map(({ value, label, Icon, pressed }, index) => {
          const isOn = status === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={isOn}
              disabled={saving}
              onClick={() => onChange(isOn ? null : value)}
              className={cn(
                "flex h-9 cursor-pointer items-center gap-1.5 px-3.5 text-label font-semibold text-text disabled:cursor-wait",
                index > 0 && "border-l border-border-strong",
                isOn && pressed
              )}
            >
              {saving && isOn ? (
                <LoaderCircle aria-hidden className="size-3.5 animate-spin" />
              ) : (
                <Icon aria-hidden className="size-3.5" strokeWidth={3} />
              )}
              {saving && isOn ? "Saving…" : label}
            </button>
          );
        })}
      </div>
      {failed && (
        <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-label leading-tight font-semibold text-danger">
          <AlertCircle aria-hidden className="size-3.5" />
          Not saved ·
          <button type="button" onClick={onRetry} className="cursor-pointer underline underline-offset-2">
            Try again
          </button>
        </p>
      )}
    </div>
  );
}
