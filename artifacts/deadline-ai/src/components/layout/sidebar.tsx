import { LayoutDashboard, ListTodo, Brain, CalendarDays, BarChart3 } from "lucide-react";
import { Link, useLocation } from "wouter";

const navigation = [
  { name: "Overview", href: "/", icon: LayoutDashboard },
  { name: "Tasks", href: "/tasks", icon: ListTodo },
  { name: "Analysis", href: "/analysis", icon: Brain },
  { name: "Planner", href: "/planner", icon: CalendarDays },
  { name: "Insights", href: "/insights", icon: BarChart3 },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="flex h-screen w-56 shrink-0 flex-col bg-sidebar border-r border-sidebar-border select-none">
      <div className="flex h-14 shrink-0 items-center px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-foreground/90 text-background text-xs font-bold tracking-tight">
            D
          </div>
          <span className="font-semibold text-[15px] tracking-tight text-foreground">
            DeadlineAI
          </span>
        </Link>
      </div>

      <nav className="flex-1 px-2.5 py-2">
        {navigation.map((item) => {
          const isActive = location === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`group flex items-center gap-2.5 px-2.5 py-2 mb-0.5 text-sm font-medium rounded-lg transition-all duration-150 ${
                isActive
                  ? "bg-sidebar-accent text-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
              }`}
            >
              <item.icon
                className={`h-4 w-4 flex-shrink-0 transition-colors duration-150 ${
                  isActive ? "text-foreground" : "text-muted-foreground/70 group-hover:text-foreground"
                }`}
                strokeWidth={isActive ? 2 : 1.75}
              />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-sidebar-border">
        <p className="text-xs text-muted-foreground/50 font-medium tracking-wide">
          Powered by Gemini
        </p>
      </div>
    </aside>
  );
}
