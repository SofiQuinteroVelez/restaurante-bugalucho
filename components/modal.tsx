"use client";
import type { ReactNode } from "react";

export function Modal({ children, onCerrar }: { children: ReactNode; onCerrar: () => void }) {
  return (
    <div
      className="fixed inset-0 z-20 flex items-center justify-center bg-black/45 p-4 print:hidden"
      onClick={(e) => e.target === e.currentTarget && onCerrar()}
    >
      <div role="dialog" aria-modal="true" className="w-full max-w-[400px] rounded-[14px] bg-white p-[18px]">
        {children}
      </div>
    </div>
  );
}
