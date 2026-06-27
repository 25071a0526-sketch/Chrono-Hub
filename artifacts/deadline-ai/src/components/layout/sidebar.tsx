import { LayoutDashboard, ListTodo, Brain, CalendarDays, BarChart3 } from "lucide-react";
import { Link, useLocation } from "wouter";

const navigation = [
  { name: "Overview",  href: "/",         icon: LayoutDashboard },
  { name: "Tasks",     href: "/tasks",     icon: ListTodo },
  { name: "Analysis",  href: "/analysis",  icon: Brain },
  { name: "Planner",   href: "/planner",   icon: CalendarDays },
  { name: "Insights",  href: "/insights",  icon: BarChart3 },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="flex h-screen w-[220px] shrink-0 flex-col bg-sidebar border-r border-sidebar-border select-none">
      {/* Wordmark */}
      <div className="flex h-[60px] shrink-0 items-center px-5 border-b border-sidebar-border/70">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-[28px] w-[28px] items-center justify-center rounded-[7px] bg-foreground/[0.07] border border-foreground/[0.10] text-foreground/70 text-[10px] font-semibold tracking-widest">
            CH
          </div>
          <div>
            <div className="text-[13px] font-semibold tracking-tight text-foreground/90 leading-none">
              Chrono-Hub
            </div>
            <div className="text-[9px] text-muted-foreground/60 tracking-[0.12em] uppercase mt-[3px] leading-none font-medium">
              AI Planner
            </div>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2.5 py-4 space-y-0.5">
        {navigation.map((item) => {
          const isActive = location === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`group flex items-center gap-2.5 px-3 py-2.5 rounded-[8px] text-[13px] font-medium transition-all duration-150 ${
                isActive
                  ? "bg-white/70 text-foreground shadow-sm shadow-black/5 border border-black/[0.04]"
                  : "text-muted-foreground hover:bg-black/[0.04] hover:text-foreground/80"
              }`}
            >
              <item.icon
                className={`h-[14px] w-[14px] flex-shrink-0 transition-colors duration-150 ${
                  isActive
                    ? "text-foreground/80"
                    : "text-muted-foreground/50 group-hover:text-muted-foreground"
                }`}
                strokeWidth={isActive ? 2.25 : 1.75}
              />
              {item.name}
              {isActive && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-foreground/25 flex-shrink-0" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-sidebar-border/70">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-success/70" />
          <span className="text-[11px] text-muted-foreground/50 tracking-wide font-medium">
            Gemini AI · Active
          </span>
        </div>
      </div>
    </aside>
  );
}
