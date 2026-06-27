import {
  LayoutDashboard, ListTodo, Brain, CalendarDays, BarChart3,
} from "lucide-react";
import { Link, useLocation } from "wouter";

const navigation = [
  { name: "Mission Control", href: "/",         icon: LayoutDashboard },
  { name: "Tasks",           href: "/tasks",     icon: ListTodo },
  { name: "AI Briefing",     href: "/analysis",  icon: Brain },
  { name: "Execution Plan",  href: "/planner",   icon: CalendarDays },
  { name: "Performance",     href: "/insights",  icon: BarChart3 },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="flex h-screen w-[220px] shrink-0 flex-col bg-sidebar border-r border-sidebar-border select-none">
      {/* Wordmark */}
      <div className="flex h-[60px] shrink-0 items-center px-5 border-b border-sidebar-border/70">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-[28px] w-[28px] items-center justify-center rounded-[7px] bg-foreground/[0.07] border border-foreground/[0.10] text-foreground/65 text-[10px] font-bold tracking-widest">
            CH
          </div>
          <div>
            <div className="text-[13px] font-semibold tracking-tight text-foreground/90 leading-none">
              ChronoHub
            </div>
            <div className="text-[9px] text-muted-foreground/50 tracking-[0.14em] uppercase mt-[3px] leading-none font-semibold">
              AI OS
            </div>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2.5 py-4 space-y-px">
        {navigation.map((item) => {
          const isActive = location === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`group flex items-center gap-2.5 px-3 py-[9px] rounded-[8px] text-[13px] font-medium transition-all duration-150 ${
                isActive
                  ? "bg-white/80 text-foreground shadow-sm shadow-black/[0.06] border border-black/[0.05]"
                  : "text-foreground/50 hover:bg-black/[0.04] hover:text-foreground/75"
              }`}
            >
              <item.icon
                className={`h-[14px] w-[14px] flex-shrink-0 transition-colors duration-150 ${
                  isActive
                    ? "text-foreground/70"
                    : "text-foreground/35 group-hover:text-foreground/55"
                }`}
                strokeWidth={isActive ? 2.2 : 1.7}
              />
              <span className="truncate">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-sidebar-border/70">
        <div className="flex items-center gap-2">
          <div className="w-[6px] h-[6px] rounded-full bg-success/60 flex-shrink-0" />
          <span className="text-[11px] text-muted-foreground/45 tracking-wide font-medium">
            Gemini · Active
          </span>
        </div>
      </div>
    </aside>
  );
}
