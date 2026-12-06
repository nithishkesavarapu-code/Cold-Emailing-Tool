"use client";

import { Layers, MailCheck, RotateCcw, Send, UserCheck, Users } from "lucide-react";

export type AppTab = "background" | "people" | "review" | "track" | "sourcing";

interface NavbarProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  totalFounders: number;
  draftsCount: number;
  sentCount: number;
  onResetDemo: () => void;
}

export function Navbar({
  activeTab,
  onTabChange,
  totalFounders,
  draftsCount,
  sentCount,
  onResetDemo,
}: NavbarProps) {
  const navItems: {
    id: AppTab;
    label: string;
    count?: number;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "background", label: "Background", icon: UserCheck },
    { id: "people", label: "People", count: totalFounders, icon: Users },
    { id: "review", label: "Review & Send", count: draftsCount || undefined, icon: Send },
    { id: "track", label: "Outreach", count: sentCount || undefined, icon: MailCheck },
    { id: "sourcing", label: "Sourcing & Cost", icon: Layers },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#e7ebf2] bg-white/90 backdrop-blur-lg">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <button
          type="button"
          onClick={() => onTabChange("background")}
          className="group flex items-center gap-2.5 text-left"
        >
          <span className="inline-flex items-center justify-center rounded-lg bg-[#0032ff] px-2.5 py-1 text-sm font-bold tracking-wide text-white shadow-xs transition group-hover:bg-[#0028cc]">
            CET
          </span>
          <span className="hidden text-xs font-medium text-[#8a909b] sm:inline">
            Cold Emailing Tool
          </span>
        </button>

        <nav className="flex flex-wrap items-center gap-1 rounded-2xl bg-[#f1f4f9] p-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? "bg-white text-[#14171c] shadow-xs"
                    : "text-[#5f6672] hover:text-[#14171c]"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? "text-[#0032ff]" : "text-[#8a909b]"}`} />
                <span>{item.label}</span>
                {item.count !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      active ? "bg-[#e9edff] text-[#0032ff]" : "bg-[#e3e8f0] text-[#5f6672]"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onResetDemo}
          className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#5f6672] transition hover:bg-[#f1f4f9] hover:text-[#14171c]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>
    </header>
  );
}
