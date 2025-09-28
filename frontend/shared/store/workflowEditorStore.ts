import { create } from "zustand";

interface EditorState {
  open: boolean;
  toggle: () => void;
}

export const useJsonEditorStore = create<EditorState>((set) => ({
  open: true,
  toggle: () => set((s) => ({ open: !s.open })),
}));
