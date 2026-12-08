import { create } from "zustand";

export type SignalSourceType = "synthetic_emg" | "serial_emg" | "eeg_experimental";
export type PerformanceMode = "standard" | "low_power";

interface AppState {
  signalSource: SignalSourceType;
  reducedMotion: boolean;
  performanceMode: PerformanceMode;
  language: "en" | "hi" | "mr";
  setSignalSource: (source: SignalSourceType) => void;
  setReducedMotion: (reduced: boolean) => void;
  setPerformanceMode: (mode: PerformanceMode) => void;
  setLanguage: (lang: "en" | "hi" | "mr") => void;
}

export const useAppStore = create<AppState>((set) => ({
  signalSource: "synthetic_emg",
  reducedMotion: false,
  performanceMode: "standard",
  language: "en",
  setSignalSource: (signalSource) => set({ signalSource }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setPerformanceMode: (performanceMode) => set({ performanceMode }),
  setLanguage: (language) => set({ language }),
}));
