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
    <aside
      className="flex h-screen w-[220px] shrink-0 flex-col bg-sidebar border-r border-sidebar-border select-none"
      style={{ boxShadow: "1px 0 0 0 rgba(255,255,255,0.03)" }}
    >
      {/* Wordmark */}
      <div className="flex h-[60px] shrink-0 items-center px-5 border-b border-sidebar-border/60">
        <Link href="/" className="flex items-center gap-3 group">
          {/* Logo mark — hexagonal monogram */}
          <div
            className="flex h-[30px] w-[30px] items-center justify-center rounded-[8px] bg-primary/10 border border-primary/20 text-primary text-[11px] font-semibold tracking-widest"
            style={{ fontFeatureSettings: "'ss01'" }}
          >
            CH
          </div>
          <div>
            <div className="text-[13px] font-semibold tracking-tight text-foreground leading-none">
              Chrono-Hub
            </div>
            <div className="text-[10px] text-muted-foreground/60 tracking-widest uppercase mt-0.5 leading-none">
              AI Planner
            </div>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {navigation.map((item) => {
          const isActive = location === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-[8px] text-[13px] font-medium transition-all duration-150 ${
                isActive
                  ? "bg-sidebar-accent text-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground/90"
              }`}
            >
              <item.icon
                className={`h-[15px] w-[15px] flex-shrink-0 transition-colors duration-150 ${
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground/50 group-hover:text-muted-foreground"
                }`}
                strokeWidth={isActive ? 2.25 : 1.75}
              />
              {item.name}
              {isActive && (
                <span className="ml-auto w-1 h-1 rounded-full bg-primary flex-shrink-0" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-sidebar-border/60">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-success/60" />
          <span className="text-[11px] text-muted-foreground/50 tracking-wide">
            Gemini AI · Active
          </span>
        </div>
      </div>
    </aside>
  );
}
