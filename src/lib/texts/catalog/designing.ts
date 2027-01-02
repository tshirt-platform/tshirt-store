import { ai } from "./ai"
import { designFiles } from "./design-files"
import { editor } from "./editor"
import { editorEdit } from "./editor-edit"
import { family } from "./family"
import { names } from "./names"
import { preview } from "./preview"

/** From an empty shirt to the preview */
export const designing = [...editor, ...editorEdit, ...ai, ...designFiles, ...preview, ...family, ...names] as const
