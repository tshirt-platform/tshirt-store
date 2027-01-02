import { create } from "zustand"

export type EditorPanel = "templates" | "ai" | "names" | "layers" | "colors"

interface EditorUiState {
  panel: EditorPanel | null
  /** Phones: the whole shirt instead of a close-up of the print area */
  wholeShirt: boolean
  /** Height of the sheet at the bottom of a phone, which the shirt must stay clear of */
  sheetHeight: number
  /** Null while there is no editor on the page. `show` brings it back from behind the preview */
  editor: { hidden: boolean; busy: boolean; show: () => void } | null
  /** The design is on its way to the cart */
  saving: boolean
  togglePanel: (panel: EditorPanel) => void
  closePanel: () => void
  toggleWholeShirt: () => void
  setSheetHeight: (height: number) => void
}

export const useEditorUi = create<EditorUiState>((set) => ({
  panel: null,
  wholeShirt: false,
  sheetHeight: 0,
  editor: null,
  saving: false,
  togglePanel: (panel) => set((s) => ({ panel: s.panel === panel ? null : panel })),
  closePanel: () => set({ panel: null }),
  toggleWholeShirt: () => set((s) => ({ wholeShirt: !s.wholeShirt })),
  setSheetHeight: (sheetHeight) => set({ sheetHeight }),
}))
