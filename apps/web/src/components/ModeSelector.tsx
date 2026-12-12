import { RENDER_MODES, type RenderMode } from "@genui-lab/experiment-core";
import { cn } from "@/lib/cn";

export function ModeSelector({
  value,
  onChange,
  disabled,
}: {
  value: RenderMode;
  onChange: (mode: RenderMode) => void;
  disabled: boolean;
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="lab-label">Representation</legend>
      <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
        {RENDER_MODES.map((mode) => (
          <label
            key={mode.id}
            title={mode.description}
            className={cn(
              "flex items-center gap-2 rounded-md p-2 text-sm border cursor-pointer focus-within:outline-2 focus-within:outline-[var(--color-accent)]",
              value === mode.id
                ? "bg-[var(--color-accent-soft)] text-[var(--color-accent)] border-[var(--color-accent)] font-medium"
                : "border-transparent hover:bg-[var(--color-panel-muted)]",
            )}
          >
            <input
              type="radio"
              name="representation"
              value={mode.id}
              checked={value === mode.id}
              onChange={() => onChange(mode.id)}
              className="accent-[var(--color-accent)]"
            />{" "}
            {mode.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
