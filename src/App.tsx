import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { ErrorBoundary } from "@/components/ErrorBoundary";
const Index = lazy(() => import("./pages/Index"));
const Auth = lazy(() => import("./pages/Auth"));
const NotFound = lazy(() => import("./pages/NotFound"));
const RiderDashboard = lazy(() => import("./pages/rider/RiderDashboard"));
const SearchRides = lazy(() => import("./pages/rider/SearchRides"));
const RiderAlerts = lazy(() => import("./pages/rider/RiderAlerts"));
const RiderBookings = lazy(() => import("./pages/rider/RiderBookings"));
const DriverDashboard = lazy(() => import("./pages/driver/DriverDashboard"));
const CreateRide = lazy(() => import("./pages/driver/CreateRide"));
const DriverMyRides = lazy(() => import("./pages/driver/DriverMyRides"));
const DriverVerification = lazy(() => import("./pages/driver/DriverVerification"));
const Profile = lazy(() => import("./pages/Profile"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminRides = lazy(() => import("./pages/admin/AdminRides"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const RideChat = lazy(() => import("./pages/chat/RideChat"));
const FullMapView = lazy(() => import("./pages/map/FullMapView"));
const PublicDriverProfile = lazy(() => import("./pages/profile/PublicDriverProfile"));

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
    <Route path="/driver/:driverId" element={<ProtectedRoute><PublicDriverProfile /></ProtectedRoute>} />
    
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
          <ErrorBoundary>
            <Suspense
              fallback={
                <div className="min-h-screen flex items-center justify-center bg-background">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              }
            >
              <AppRoutes />
            </Suspense>
          </ErrorBoundary>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
