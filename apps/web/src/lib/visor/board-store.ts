import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { SourceKind } from "../telemetry/store.ts";
import { addBlock, defaultBoard, removeBlock, withLayout } from "./layout.ts";
import type { Board, BlockKind, Cell } from "./layout.ts";

type State = {
  /** Un tablero por proyecto (hoy: la placa conectada por USB y los datos de ejemplo). */
  boards: Record<SourceKind, Board>;
  editing: boolean;
  setEditing: (on: boolean) => void;
  setLayout: (source: SourceKind, layout: readonly Cell[]) => void;
  add: (source: SourceKind, kind: BlockKind, channel?: string) => void;
  remove: (source: SourceKind, id: string) => void;
  reset: (source: SourceKind) => void;
};

export const useBoardStore = create<State>()(
  persist(
    (set) => {
      const update = (source: SourceKind, fn: (b: Board) => Board) =>
        set((s) => ({ boards: { ...s.boards, [source]: fn(s.boards[source]) } }));
      return {
        boards: { demo: defaultBoard(), serial: defaultBoard() },
        editing: false,
        setEditing: (editing) => set({ editing }),
        setLayout: (source, layout) => update(source, (b) => withLayout(b, layout)),
        add: (source, kind, channel) => update(source, (b) => addBlock(b, kind, channel)),
        remove: (source, id) => update(source, (b) => removeBlock(b, id)),
        reset: (source) => update(source, () => defaultBoard()),
      };
    },
    {
      name: "cubeos-visor-board",
      version: 1,
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ boards: s.boards }),
    },
  ),
);
