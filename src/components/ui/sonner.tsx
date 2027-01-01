"use client"

import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from "lucide-react"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { t } from "@/lib/texts"

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="light"
      containerAriaLabel={t("notice.region")}
      position="top-center"
      // Below the bar at the top of every page, which people reach for right after
      offset={{ top: 76 }}
      mobileOffset={{ top: 68 }}
      icons={{
        success: <CircleCheckIcon className="size-5 text-leaf" />,
        info: <InfoIcon className="size-5" />,
        warning: <TriangleAlertIcon className="size-5" />,
        error: <OctagonXIcon className="size-5 text-destructive" />,
        loading: <Loader2Icon className="size-5 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "#fff",
          "--normal-text": "var(--ink)",
          "--normal-border": "var(--ink)",
          "--border-radius": "0px",
        } as React.CSSProperties
      }
      toastOptions={{ className: "border-[2.5px]! font-sans! text-sm! font-semibold! shadow-none!" }}
      {...props}
    />
  )
}
