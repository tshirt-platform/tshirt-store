/**
 * Something went wrong inside. The reason is for whoever reads the log; the message stays empty, so that a customer
 * gets the words of the place that failed (see friendlyError) and never this English
 */
export class InternalError extends Error {
  constructor(reason: string) {
    super("", { cause: reason })
    this.name = "InternalError"
  }
}
