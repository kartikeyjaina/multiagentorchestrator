import { create } from "zustand";

type UiState = {
  commandPaletteOpen: boolean;
  sidebarOpen: boolean;
  setCommandPaletteOpen: (value: boolean) => void;
  setSidebarOpen: (value: boolean) => void;
  toggleCommandPalette: () => void;
  toggleSidebar: () => void;
};

export const useUiStore = create<UiState>((set) => ({
  commandPaletteOpen: false,
  sidebarOpen: true,
  setCommandPaletteOpen: (value) => set({ commandPaletteOpen: value }),
  setSidebarOpen: (value) => set({ sidebarOpen: value }),
  toggleCommandPalette: () =>
    set((state) => ({ commandPaletteOpen: !state.commandPaletteOpen })),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}));
