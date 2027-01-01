import { t } from "@/lib/texts"

/** The saved file itself cannot be read. Another try will not help, but only the customer may throw it away */
export class SceneBroken extends Error {
  constructor(options?: ErrorOptions) {
    super(t("open.unreadable"), options)
  }
}
