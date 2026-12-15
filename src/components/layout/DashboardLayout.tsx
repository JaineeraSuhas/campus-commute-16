import { ReactNode, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { RoleMark } from "@/components/RoleMark";
import { GridPulse } from "@/components/ui/grid-pulse";
import { SiteFooter } from "@/components/SiteFooter";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PANEL_BACKGROUNDS, PANEL_BACKGROUND_OVERLAY } from "@/config/panelBackgrounds";
import {
  Car,
  Users,
  Bell,
  User,
  LogOut,
  PlusCircle,
  Search,
  History,
  Settings,
  Shield,
  LayoutDashboard,
  Map,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Role = "rider" | "driver" | "admin";

interface DashboardLayoutProps {
  children: ReactNode;
  type: Role;
}

const NAV: Record<Role, { href: string; icon: typeof Car; label: string; short?: string }[]> = {
  rider: [
    { href: "/rider", icon: LayoutDashboard, label: "Home" },
    { href: "/rider/search", icon: Search, label: "Find a ride", short: "Find" },
    { href: "/map", icon: Map, label: "Map" },
    { href: "/rider/bookings", icon: History, label: "My bookings", short: "Bookings" },
    { href: "/rider/profile", icon: User, label: "Profile" },
    { href: "/rider/alerts", icon: Bell, label: "Ride alerts" },
  ],
  driver: [
    { href: "/driver", icon: LayoutDashboard, label: "Home" },
    { href: "/driver/create", icon: PlusCircle, label: "Post a ride", short: "Post" },
    { href: "/driver/rides", icon: Car, label: "My rides", short: "Rides" },
    { href: "/driver/verification", icon: Shield, label: "Verification", short: "Verify" },
    { href: "/driver/profile", icon: User, label: "Profile" },
  ],
  admin: [
    { href: "/admin", icon: LayoutDashboard, label: "Overview" },
    { href: "/admin/users", icon: Users, label: "Users" },
    { href: "/admin/rides", icon: Car, label: "Rides" },
    { href: "/admin/settings", icon: Settings, label: "Settings" },
  ],
};

const ROLE_LABEL: Record<Role, string> = { rider: "Rider", driver: "Driver", admin: "Admin" };

// Each panel keeps its own colour family in the background grid: blue, green, purple.
const GRID_HUES: Record<Role, { hueTop: number; hueSpan: number }> = {
  rider: { hueTop: 250, hueSpan: 50 },
  driver: { hueTop: 165, hueSpan: 45 },
  admin: { hueTop: 285, hueSpan: 40 },
};

const DashboardLayout = ({ children, type }: DashboardLayoutProps) => {
  const { user, signOut, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Colour theme for this panel. Set on <html> so dialogs and toasts follow it too.
  useEffect(() => {
    document.documentElement.dataset.role = type;
    return () => {
      delete document.documentElement.dataset.role;
    };
  }, [type]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const items = NAV[type];
  const bottomItems = items.slice(0, 5);
  const overflowItems = items.slice(5);
  const background = PANEL_BACKGROUNDS[type];
  const initial = (user?.email ?? "?").charAt(0).toUpperCase();
  const isActive = (href: string) =>
    location.pathname === href || (href.split("/").length > 2 && location.pathname.startsWith(href));

  return (
    <div data-panel className="min-h-screen flex flex-col relative bg-background text-foreground">
      {/* Background: an optional image (src/config/panelBackgrounds.ts) under the pulsing grid */}
      {background && (
        <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${background})` }} />
          <div className="absolute inset-0 bg-background" style={{ opacity: PANEL_BACKGROUND_OVERLAY }} />
        </div>
      )}
      <GridPulse
        className="fixed z-0"
        avoid="[data-panel] main h1, [data-panel] main h1 + p"
        {...GRID_HUES[type]}
      />

      {/* Top bar */}
      <header className="fixed top-0 inset-x-0 z-50 h-16 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto max-w-6xl h-full px-4 flex items-center gap-4">
          <Link to={`/${type}`} className="flex items-center gap-2.5 shrink-0">
            <RoleMark role={type} size={32} />
            <span className="font-display font-bold text-lg leading-none">Humsafar</span>
            <span className="hidden sm:inline rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary">
              {ROLE_LABEL[type]}
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden lg:flex items-center gap-1 ml-6" aria-label={`${ROLE_LABEL[type]} navigation`}>
            {bottomItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  "flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                  isActive(item.href)
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {type !== "admin" && (
              <div className="hidden md:flex rounded-full bg-secondary p-1 text-sm font-medium">
                <Link
                  to="/rider"
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors",
                    type === "rider" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Users className="w-4 h-4" /> Rider
                </Link>
                <Link
                  to="/driver"
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors",
                    type === "driver" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Car className="w-4 h-4" /> Driver
                </Link>
              </div>
            )}

            <NotificationBell />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="h-9 w-9 rounded-full bg-primary/15 text-primary font-semibold flex items-center justify-center hover:bg-primary/25 transition-colors"
                  aria-label="Account menu"
                >
                  {initial}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="font-normal">
                  <p className="text-sm font-medium truncate">{user?.email}</p>
                  <p className="text-xs text-primary">{ROLE_LABEL[type]} account</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {type !== "admin" && (
                  <>
                    <DropdownMenuItem asChild className="md:hidden">
                      <Link to={type === "rider" ? "/driver" : "/rider"}>
                        {type === "rider" ? <Car className="mr-2 h-4 w-4" /> : <Users className="mr-2 h-4 w-4" />}
                        Switch to {type === "rider" ? "driver" : "rider"}
                      </Link>
                    </DropdownMenuItem>
                    {overflowItems.map((item) => (
                      <DropdownMenuItem key={item.href} asChild>
                        <Link to={item.href}>
                          <item.icon className="mr-2 h-4 w-4" />
                          {item.label}
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </>
                )}
                {isAdmin && type !== "admin" && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin">
                      <Shield className="mr-2 h-4 w-4" />
                      Admin panel
                    </Link>
                  </DropdownMenuItem>
                )}
                {isAdmin && type === "admin" && (
                  <DropdownMenuItem asChild>
                    <Link to="/rider">
                      <Users className="mr-2 h-4 w-4" />
                      Back to rider view
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pt-24 pb-12">{children}</main>

      <div className="relative z-10 bg-background/80 backdrop-blur-sm pb-20 lg:pb-0">
        <SiteFooter wide />
      </div>

      {/* Phone navigation: bottom tab bar */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-50 border-t border-border bg-background/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
        aria-label={`${ROLE_LABEL[type]} navigation`}
      >
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${bottomItems.length}, minmax(0, 1fr))` }}>
          {bottomItems.map((item) => {
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  to={item.href}
                  className={cn(
                    "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  <item.icon className={cn("w-5 h-5", active && "stroke-[2.4]")} />
                  {item.short ?? item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
};

export default DashboardLayout;
