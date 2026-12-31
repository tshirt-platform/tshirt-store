/** The saved file itself cannot be read. Another try will not help, but only the customer may throw it away */
export class SceneBroken extends Error {
  constructor(options?: ErrorOptions) {
    super("Thiết kế đã lưu không đọc được", options)
  }
}
