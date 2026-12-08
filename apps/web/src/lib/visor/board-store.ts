import { create } from "zustand";

/** Si el tablero está en modo edición. El tablero en sí vive en el proyecto (Convex). */
export const useBoardStore = create<{ editing: boolean; setEditing: (on: boolean) => void }>()((set) => ({
  editing: false,
  setEditing: (editing) => set({ editing }),
}));
