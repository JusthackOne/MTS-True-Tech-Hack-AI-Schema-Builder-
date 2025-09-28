import { create } from "zustand";

interface ChatContextState {
  chatId: string | null;
  setChatId: (id: string) => void;
  reset: () => void;
}

export const useChatContext = create<ChatContextState>((set) => ({
  chatId: null,
  setChatId: (id) => set({ chatId: id }),
  reset: () => set({ chatId: null }),
}));
