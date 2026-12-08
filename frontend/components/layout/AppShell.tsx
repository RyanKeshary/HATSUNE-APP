import React from "react";
import { TopNav } from "@/components/navigation/TopNav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="ink-theme min-h-screen bg-[#F5F3EE] text-[#0B0E14] neuro-grid flex flex-col">
      <TopNav />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
      <footer className="border-t-2 border-[#0B0E14] bg-[#FAF9F6] py-4 text-xs text-[#475569]">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-2 px-4 sm:flex-row sm:items-center sm:px-6">
          <span className="font-semibold text-[#0B0E14]">
            HATSUNE — Human Adaptive Technology for Speech and Neural Expression
          </span>
          <span className="font-mono text-[11px] text-[#475569]">
            Research Platform · Synthetic sEMG clearly labelled · EEG reserved for experimental predefined tasks
          </span>
        </div>
      </footer>
    </div>
  );
}
