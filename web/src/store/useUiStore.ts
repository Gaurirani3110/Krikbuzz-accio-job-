'use client';

import { create } from 'zustand';

interface UiState {
  pushPromptOpen: boolean;
  openAuth: (reason?: string) => void;
  openHowItWorks: () => void;
  setPushPromptOpen: (open: boolean) => void;
  closeAllOverlays: () => void;
}

function go(path: string) {
  if (typeof window !== 'undefined') window.location.assign(path);
}

export const useUiStore = create<UiState>((set) => ({
  pushPromptOpen: false,
  openAuth: (reason) => {
    const q = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    go(`/join${q}`);
  },
  openHowItWorks: () => go('/about#demo'),
  setPushPromptOpen: (pushPromptOpen) => set({ pushPromptOpen }),
  closeAllOverlays: () => set({ pushPromptOpen: false }),
}));
