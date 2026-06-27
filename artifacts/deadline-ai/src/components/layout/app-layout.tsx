import { ReactNode } from "react";
import { Sidebar } from "./sidebar";

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      {/* Subtle depth separator */}
      <div className="w-px bg-border/60 flex-shrink-0" />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-[1020px] px-12 py-10 page-enter">
          {children}
        </div>
      </main>
    </div>
  );
}
