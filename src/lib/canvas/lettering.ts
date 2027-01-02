import { classRegistry, FabricText, type TextProps } from "fabric"
import { layLetters, type Layout, type Pen } from "./lettering-layout"
import { paintLetters, shapeOf, STYLE_PROPS, type LetteringLook, type LetteringStyle } from "./lettering-paint"

/**
 * Words with a curve, an outline, a block shadow, a band behind them or wear. Import this file only with
 * `await import()`: it brings Fabric along. A scene that holds one cannot be loaded before this has run.
 */
let pen: Pen | null = null

export class Lettering extends FabricText {
  static type = "Lettering"
  static cacheProperties = [...FabricText.cacheProperties, ...STYLE_PROPS]
  static textLayoutProperties = [...FabricText.textLayoutProperties, ...STYLE_PROPS]

  // Declared only: a real field would wipe what the parent's constructor has just set
  declare curve: number
  declare outline: string
  declare block: string
  declare band: string
  declare worn: boolean
  declare private laid: Layout

  constructor(text: string, options: Partial<TextProps & Omit<LetteringStyle, "spacing">> = {}) {
    super(text, options)
  }

  static getDefaults(): Record<string, unknown> {
    return { ...super.getDefaults(), strokeWidth: 0, curve: 0, outline: "", block: "", band: "", worn: false }
  }

  look(): LetteringLook {
    return {
      text: this.text,
      family: this.fontFamily,
      weight: this.fontWeight,
      size: this.fontSize,
      align: this.textAlign,
      lineHeight: this.lineHeight,
      spacing: this.charSpacing,
      fill: typeof this.fill === "string" ? this.fill : "#000000",
      curve: this.curve ?? 0,
      outline: this.outline ?? "",
      block: this.block ?? "",
      band: this.band ?? "",
      worn: this.worn ?? false,
    }
  }

  /** How far the line the letters stand on is below the middle. A curved line counts as its middle */
  baseline(): number {
    const { glyphs, top, height } = this.laid
    return this.curve || glyphs.length === 0 ? 0 : glyphs[0].y - (top + height / 2)
  }

  initDimensions(): void {
    pen ??= document.createElement("canvas").getContext("2d")
    if (!pen) return
    this.dirty = true
    this.strokeWidth = 0
    this.laid = layLetters(pen, shapeOf(this.look()))
    this.width = this.laid.width
    this.height = this.laid.height
  }

  _render(ctx: CanvasRenderingContext2D): void {
    if (this.worn) this.paintApart(ctx)
    else paintLetters(ctx, this.look(), this.laid)
  }

  /** Wear cuts holes in whatever is under it, so it is painted on a sheet of its own, pixel for pixel */
  private paintApart(ctx: CanvasRenderingContext2D): void {
    const sheet = document.createElement("canvas")
    sheet.width = ctx.canvas.width
    sheet.height = ctx.canvas.height
    const pen = sheet.getContext("2d")
    if (!pen) return
    pen.setTransform(ctx.getTransform())
    paintLetters(pen, this.look(), this.laid)
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(sheet, 0, 0)
    ctx.restore()
    sheet.width = sheet.height = 0 // iOS counts canvases until they are emptied
  }
}

classRegistry.setClass(Lettering)
