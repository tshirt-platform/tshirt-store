import { Check, X } from "lucide-react"
import { progressSteps, type Progress } from "@/lib/orders/status"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

/** Four steps: across on a wide screen, down on a phone */
export function ProgressTracker({ progress }: { progress: Progress }) {
  const { step, cancelled } = progress
  const steps = progressSteps()

  return (
    <div>
      <ol className="flex flex-col gap-4 md:flex-row md:gap-0" aria-label={t("progress.label")}>
        {steps.map((label, i) => {
          const done = !cancelled && i < step
          const current = !cancelled && i === step
          const failed = cancelled && i === 0
          return (
            <li
              key={i}
              aria-current={current ? "step" : undefined}
              className="flex items-center gap-3 md:flex-1 md:flex-col md:gap-2 md:text-center"
            >
              <div className="flex items-center md:w-full">
                <span
                  className={cn(
                    "hidden h-0.5 flex-1 md:block",
                    i === 0 ? "invisible" : i <= step && !cancelled ? "bg-leaf" : "bg-border"
                  )}
                />
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold",
                    done && "border-leaf bg-leaf text-white",
                    current && "border-ink bg-ink text-white",
                    failed && "border-destructive bg-destructive text-white",
                    !done && !current && !failed && "border-border text-muted-foreground"
                  )}
                >
                  {done ? <Check className="size-4" aria-hidden /> : failed ? <X className="size-4" aria-hidden /> : i + 1}
                </span>
                <span
                  className={cn(
                    "hidden h-0.5 flex-1 md:block",
                    i === steps.length - 1 ? "invisible" : i < step && !cancelled ? "bg-leaf" : "bg-border"
                  )}
                />
              </div>
              <span className={cn("text-sm", (done || current) && "font-semibold", failed && "font-semibold text-destructive")}>
                {label}
              </span>
            </li>
          )
        })}
      </ol>
      <p
        role="status"
        className={cn("mt-4 text-sm font-semibold", cancelled ? "text-destructive" : "text-ink")}
      >
        {progress.headline}
      </p>
      {cancelled && (
        <p className="text-muted-foreground mt-1 text-sm">
          {t("progress.cancelled.advice")}
        </p>
      )}
    </div>
  )
}
