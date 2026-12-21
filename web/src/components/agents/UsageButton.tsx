import { Link } from "react-router-dom";
import AgentLogo from "@/components/agents/AgentLogo";
import {
  WindowRow,
  limitsAge,
  planName,
} from "@/components/agents/AgentLimits";
import { cx } from "@/components/ui/cx";
import { useHarnesses } from "@/hooks/useHarnesses";
import { LuChevronRight } from "react-icons/lu";
import { IconGauge } from "@/icons";

/**
 * A quiet pill that shows, on hover or focus, how much of each connected agent
 * account's limits is used. Hidden until an agent key is connected. `iconOnly`:
 * just the gauge icon, nothing around it (a task's chat).
 */
export default function UsageButton({
  className,
  iconOnly = false,
  above = false,
}: {
  className?: string;
  iconOnly?: boolean;
  above?: boolean;
}) {
  const { harnesses } = useHarnesses();
  const connected = harnesses.filter((h) => !h.disabled);
  if (!connected.length) return null;

  const worst = Math.max(
    0,
    ...connected.flatMap(
      (h) => h.limits?.windows.map((w) => w.usedPercent) ?? [],
    ),
  );
  const blocked = connected.some((h) => h.limits?.blocked);
  const alert =
    blocked || worst >= 95 ? "bg-danger" : worst >= 80 ? "bg-warning" : null;

  return (
    <div className={cx("group/usage z-20", className)}>
      <Link
        to="/agents"
        aria-label="Agent usage"
        className={
          iconOnly
            ? "relative block text-fg-muted transition-colors hover:text-foreground group-focus-within/usage:text-foreground"
            : "relative flex h-8 items-center gap-1.5 rounded-full border border-border bg-surface/90 px-3 text-[12.5px] font-medium text-fg-muted shadow-card backdrop-blur transition-colors hover:text-foreground group-focus-within/usage:text-foreground"
        }
      >
        <IconGauge className={iconOnly ? "size-4" : "size-3.5"} />
        {!iconOnly && "Usage"}
        {alert && (
          <span
            className={cx(
              "absolute size-1.5 rounded-full",
              iconOnly ? "-top-0.5 -right-0.5" : "top-1 right-1",
              alert,
            )}
            aria-hidden
          />
        )}
      </Link>
      {/* The padding bridges the gap, so moving the pointer onto the card keeps it open. `above`: it opens upward. */}
      <div
        className={cx(
          // Grows out of the icon's corner: a little lower (or higher, opening upward) and smaller, then into place.
          above
            ? "bottom-full origin-bottom-right translate-y-1.5 pb-2"
            : "top-full origin-top-right -translate-y-1.5 pt-2",
          "pointer-events-none invisible absolute right-0 w-80 scale-95 opacity-0 transition-[opacity,visibility,translate,scale] duration-200 ease-soft motion-reduce:translate-y-0 motion-reduce:scale-100",
          "group-focus-within/usage:pointer-events-auto group-focus-within/usage:visible group-focus-within/usage:translate-y-0 group-focus-within/usage:scale-100 group-focus-within/usage:opacity-100",
          "group-hover/usage:pointer-events-auto group-hover/usage:visible group-hover/usage:translate-y-0 group-hover/usage:scale-100 group-hover/usage:opacity-100",
        )}
      >
        <div
          role="tooltip"
          className="rounded-[14px] bg-tray p-1 shadow-popover"
        >
          {/* Many keys scroll here, so the card never grows past the screen's edge; Manage agents stays put under them. */}
          <div className="flex max-h-[min(24rem,40dvh)] flex-col gap-1 overflow-y-auto overscroll-contain rounded-[11px] bg-surface/50 p-1 shadow-card">
            {connected.map((h) => {
              const limits = h.limits;
              return (
                <div
                  key={h.id}
                  className="flex shrink-0 flex-col gap-2 rounded-[8px] px-2.5 py-2"
                >
                  <div className="flex items-center gap-2">
                    <AgentLogo
                      agent={h.agent}
                      name={h.label}
                      className="size-3.5"
                    />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-foreground">
                      {h.label}
                    </span>
                    {limits?.blocked ? (
                      <span className="text-[11.5px] font-medium text-danger">
                        Limit reached
                      </span>
                    ) : limits?.plan ? (
                      <span className="rounded-full border border-border px-1.5 py-px text-[11px] text-fg-muted">
                        {planName(limits.plan)}
                      </span>
                    ) : null}
                  </div>
                  {limits?.windows.length ? (
                    <div className="flex flex-col gap-1.5">
                      {limits.windows.map((window) => (
                        <WindowRow key={window.id} window={window} compact />
                      ))}
                    </div>
                  ) : (
                    <p className="text-[12px] text-fg-faint">
                      {limits
                        ? "No limits reported."
                        : "No usage yet: shows after its first task."}
                    </p>
                  )}
                  {limits && (
                    <p className="text-[11px] text-fg-faint">
                      {limits.credits ? `${limits.credits} · ` : ""}Updated{" "}
                      {limitsAge(limits)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <Link
            to="/agents"
            className="flex items-center justify-between px-2.5 pt-2 pb-1.5 text-[12px] font-medium text-fg-subtle opacity-40 transition-[color,opacity] hover:text-foreground hover:opacity-100"
          >
            Manage agents
            <LuChevronRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
