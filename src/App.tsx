import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import RiderDashboard from "./pages/rider/RiderDashboard";
import SearchRides from "./pages/rider/SearchRides";
import RiderAlerts from "./pages/rider/RiderAlerts";
import RiderBookings from "./pages/rider/RiderBookings";
import DriverDashboard from "./pages/driver/DriverDashboard";
import CreateRide from "./pages/driver/CreateRide";
import DriverMyRides from "./pages/driver/DriverMyRides";
import DriverVerification from "./pages/driver/DriverVerification";
import Profile from "./pages/Profile";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminRides from "./pages/admin/AdminRides";
import AdminSettings from "./pages/admin/AdminSettings";
import RideChat from "./pages/chat/RideChat";
import FullMapView from "./pages/map/FullMapView";
import PublicDriverProfile from "./pages/profile/PublicDriverProfile";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Index />} />
    <Route path="/auth" element={<Auth />} />
    
    {/* Rider Routes */}
    <Route path="/rider" element={<ProtectedRoute><RiderDashboard /></ProtectedRoute>} />
    <Route path="/rider/search" element={<ProtectedRoute><SearchRides /></ProtectedRoute>} />
    <Route path="/rider/alerts" element={<ProtectedRoute><RiderAlerts /></ProtectedRoute>} />
    <Route path="/rider/bookings" element={<ProtectedRoute><RiderBookings /></ProtectedRoute>} />
    <Route path="/rider/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
    
    {/* Driver Routes */}
    <Route path="/driver" element={<ProtectedRoute><DriverDashboard /></ProtectedRoute>} />
    <Route path="/driver/create" element={<ProtectedRoute><CreateRide /></ProtectedRoute>} />
    <Route path="/driver/rides" element={<ProtectedRoute><DriverMyRides /></ProtectedRoute>} />
    <Route path="/driver/verification" element={<ProtectedRoute><DriverVerification /></ProtectedRoute>} />
    <Route path="/driver/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
    
    {/* Public Driver Profile */}
    <Route path="/driver/:driverId" element={<PublicDriverProfile />} />
    
    {/* Chat Route */}
    <Route path="/chat/:rideId" element={<ProtectedRoute><RideChat /></ProtectedRoute>} />
    
    {/* Map Route */}
    <Route path="/map" element={<ProtectedRoute><FullMapView /></ProtectedRoute>} />
    
    {/* Admin Routes */}
    <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
    <Route path="/admin/users" element={<ProtectedRoute><AdminUsers /></ProtectedRoute>} />
    <Route path="/admin/rides" element={<ProtectedRoute><AdminRides /></ProtectedRoute>} />
    <Route path="/admin/settings" element={<ProtectedRoute><AdminSettings /></ProtectedRoute>} />
    
    <Route path="*" element={<NotFound />} />
  </Routes>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
