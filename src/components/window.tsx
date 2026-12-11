"use client";

import { useRef } from "react";

export type WinState = { id: string; x: number; y: number; z: number };

type Props = {
  win: WinState;
  title: string;
  active: boolean;
  mobile: boolean;
  width: number;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onClose: () => void;
  children: React.ReactNode;
};

// A draggable panel. Drag by the title bar; on phones it becomes a full-screen sheet.
export function Window({ win, title, active, mobile, width, onFocus, onMove, onClose, children }: Props) {
  const drag = useRef<{ dx: number; dy: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    if (mobile || (e.target as HTMLElement).closest("button")) return;
    drag.current = { dx: e.clientX - win.x, dy: e.clientY - win.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const x = Math.min(Math.max(e.clientX - drag.current.dx, -width + 120), window.innerWidth - 120);
    const y = Math.min(Math.max(e.clientY - drag.current.dy, 48), window.innerHeight - 60);
    onMove(x, y);
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  return (
    <section
      role="dialog"
      aria-label={title}
      onPointerDown={onFocus}
      style={
        mobile
          ? { zIndex: win.z }
          : { left: win.x, top: win.y, width, zIndex: win.z, maxHeight: "calc(100vh - 7rem)" }
      }
      className={`win-in fixed flex flex-col overflow-hidden bg-panel ${
        mobile ? "inset-x-0 bottom-10 top-14 rounded-2xl" : "rounded-xl"
      } ${active ? "" : "opacity-[0.93]"}`}
    >
      <div style={{ boxShadow: "var(--shadow)" }} className="pointer-events-none absolute inset-0 rounded-[inherit]" />
      <header
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={`relative flex shrink-0 select-none items-center gap-3 border-b border-line px-4 py-2.5 ${
          mobile ? "" : "cursor-grab active:cursor-grabbing"
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#ff5f57] text-[9px] leading-none text-black/60"
        >
          <span className="opacity-0 group-hover:opacity-100">×</span>
        </button>
        <span className="h-3.5 w-3.5 rounded-full bg-line-2" />
        <span className="h-3.5 w-3.5 rounded-full bg-line-2" />
        <p className={`ml-2 truncate text-xs ${active ? "text-fg" : "text-dim"}`}>{title}</p>
        {mobile && (
          <button type="button" onClick={onClose} className="ml-auto text-xs text-muted">
            close
          </button>
        )}
      </header>
      <div className="scroll-thin relative min-h-0 flex-1 overflow-y-auto px-6 py-6">{children}</div>
    </section>
  );
}
