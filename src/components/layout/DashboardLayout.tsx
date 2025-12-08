import { ReactNode, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { ShaderAnimation } from "@/components/ShaderAnimation";
import { 
  Car, 
  Users, 
  Bell,
  User, 
  LogOut, 
  Menu, 
  X, 
  Home,
  PlusCircle,
  Search,
  History,
  Settings,
  Shield,
  LayoutDashboard,
  Map
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardLayoutProps {
  children: ReactNode;
  type: "rider" | "driver" | "admin";
}

const DashboardLayout = ({ children, type }: DashboardLayoutProps) => {
  const { user, signOut, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const riderNav = [
    { href: "/rider", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/rider/search", icon: Search, label: "Find Rides" },
    { href: "/map", icon: Map, label: "Map View" },
    { href: "/rider/alerts", icon: Bell, label: "My Alerts" },
    { href: "/rider/bookings", icon: History, label: "My Bookings" },
    { href: "/rider/profile", icon: User, label: "Profile" },
  ];

  const driverNav = [
    { href: "/driver", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/driver/create", icon: PlusCircle, label: "Post Ride" },
    { href: "/driver/rides", icon: Car, label: "My Rides" },
    { href: "/driver/profile", icon: User, label: "Profile" },
  ];

  const adminNav = [
    { href: "/admin", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/admin/users", icon: Users, label: "Users" },
    { href: "/admin/rides", icon: Car, label: "All Rides" },
    { href: "/admin/settings", icon: Settings, label: "Settings" },
  ];

  const navItems = type === "rider" ? riderNav : type === "driver" ? driverNav : adminNav;

  const themeColors = {
    rider: { accent: "blue", bg: "from-blue-500/5 to-transparent", border: "border-blue-500/20" },
    driver: { accent: "emerald", bg: "from-emerald-500/5 to-transparent", border: "border-emerald-500/20" },
    admin: { accent: "purple", bg: "from-purple-500/5 to-transparent", border: "border-purple-500/20" }
  };

  const theme = themeColors[type];

  return (
    <div className="min-h-screen relative">
      <ShaderAnimation />
      {/* Mobile Header - Glass morphism */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 h-16 border-b border-border/50 glass-strong">
        <div className="flex items-center justify-between h-full px-4">
          <Link to="/" className="flex items-center gap-2">
            <div className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center",
              type === "rider" ? "bg-blue-500" : type === "driver" ? "bg-emerald-500" : "bg-purple-500"
            )}>
              {type === "rider" ? <Users className="w-5 h-5 text-white" /> : 
               type === "driver" ? <Car className="w-5 h-5 text-white" /> : 
               <Shield className="w-5 h-5 text-white" />}
            </div>
            <span className="font-display font-bold capitalize">{type} Mode</span>
          </Link>
          
          <div className="flex items-center gap-2">
            <NotificationBell />
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-secondary rounded-lg"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Sidebar - Glass morphism */}
      <aside className={cn(
        "fixed top-0 left-0 z-40 h-screen w-64 border-r border-border/50 glass-strong transition-transform duration-300 lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="h-16 flex items-center gap-2 px-4 border-b border-border/50">
            <Link to="/" className="flex items-center gap-2">
              <div className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center",
                type === "rider" ? "bg-blue-500" : type === "driver" ? "bg-emerald-500" : "bg-purple-500"
              )}>
                {type === "rider" ? <Users className="w-5 h-5 text-white" /> : 
                 type === "driver" ? <Car className="w-5 h-5 text-white" /> : 
                 <Shield className="w-5 h-5 text-white" />}
              </div>
              <div>
                <span className="font-display font-bold text-sm">College Carpool</span>
                <p className={cn(
                  "text-xs capitalize",
                  type === "rider" ? "text-blue-400" : type === "driver" ? "text-emerald-400" : "text-purple-400"
                )}>
                  {type} Dashboard
                </p>
              </div>
            </Link>
          </div>

          {/* Mode Switcher - Only show for rider/driver */}
          {type !== "admin" && (
            <div className="p-4 border-b border-border/50">
              <div className="flex rounded-lg bg-background/30 backdrop-blur-sm p-1">
                <Link 
                  to="/rider"
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all",
                    type === "rider" 
                      ? "bg-blue-500 text-white shadow-lg shadow-blue-500/25" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Users className="w-4 h-4" />
                  Rider
                </Link>
                <Link 
                  to="/driver" 
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all",
                    type === "driver" 
                      ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/25" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Car className="w-4 h-4" />
                  Driver
                </Link>
              </div>
            </div>
          )}

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.href;
              const activeColor = type === "rider" ? "bg-blue-500/10 text-blue-400 border-l-2 border-blue-500" : 
                                  type === "driver" ? "bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500" :
                                  "bg-purple-500/10 text-purple-400 border-l-2 border-purple-500";
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                    isActive 
                      ? activeColor
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </Link>
              );
            })}
            
            {isAdmin && type !== "admin" && (
              <>
                <div className="pt-4 pb-2">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider px-3">Admin</p>
                </div>
                <Link
                  to="/admin"
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-purple-400 hover:bg-purple-500/10"
                >
                  <Shield className="w-5 h-5" />
                  Admin Panel
                </Link>
              </>
            )}
          </nav>

          {/* User */}
          <div className="p-4 border-t border-border/50">
            <div className="flex items-center gap-3 mb-3">
              <div className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center",
                type === "rider" ? "bg-blue-500/10" : type === "driver" ? "bg-emerald-500/10" : "bg-purple-500/10"
              )}>
                <User className={cn(
                  "w-5 h-5",
                  type === "rider" ? "text-blue-400" : type === "driver" ? "text-emerald-400" : "text-purple-400"
                )} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user?.email}</p>
                <p className={cn(
                  "text-xs capitalize",
                  type === "rider" ? "text-blue-400" : type === "driver" ? "text-emerald-400" : "text-purple-400"
                )}>
                  {type}
                </p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive"
              onClick={handleSignOut}
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-30 bg-background/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content - Transparent to show shader */}
      <main className="lg:pl-64 pt-16 lg:pt-0 min-h-screen relative z-10">
        {/* Desktop notification bell */}
        <div className="hidden lg:flex justify-end p-4 pb-0">
          <NotificationBell />
        </div>
        <div className="p-4 lg:p-8 lg:pt-4">
          {children}
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
