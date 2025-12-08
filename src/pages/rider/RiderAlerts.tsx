import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Bell, 
  Plus, 
  Trash2, 
  MapPin,
  Loader2,
  BellOff
} from "lucide-react";
import { toast } from "sonner";

const RiderAlerts = () => {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  useEffect(() => {
    if (user) {
      fetchAlerts();
    }
  }, [user]);

  const fetchAlerts = async () => {
    try {
      const { data, error } = await supabase
        .from('ride_alerts')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAlerts(data || []);
    } catch (error) {
      console.error('Error fetching alerts:', error);
      toast.error('Failed to load alerts');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin || !destination) {
      toast.error('Please enter origin and destination');
      return;
    }

    setCreating(true);
    try {
      const { error } = await supabase
        .from('ride_alerts')
        .insert({
          user_id: user?.id,
          origin,
          destination,
          max_price: maxPrice ? parseFloat(maxPrice) : null,
          is_active: true
        });

      if (error) throw error;
      
      toast.success('Alert created! You\'ll be notified when matching rides are posted.');
      setOrigin("");
      setDestination("");
      setMaxPrice("");
      fetchAlerts();
    } catch (error) {
      console.error('Error creating alert:', error);
      toast.error('Failed to create alert');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteAlert = async (alertId: string) => {
    try {
      const { error } = await supabase
        .from('ride_alerts')
        .delete()
        .eq('id', alertId);

      if (error) throw error;
      
      toast.success('Alert deleted');
      fetchAlerts();
    } catch (error) {
      console.error('Error deleting alert:', error);
      toast.error('Failed to delete alert');
    }
  };

  const toggleAlert = async (alertId: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('ride_alerts')
        .update({ is_active: !isActive })
        .eq('id', alertId);

      if (error) throw error;
      
      toast.success(isActive ? 'Alert paused' : 'Alert activated');
      fetchAlerts();
    } catch (error) {
      console.error('Error updating alert:', error);
      toast.error('Failed to update alert');
    }
  };

  if (loading) {
    return (
      <DashboardLayout type="rider">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout type="rider">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold mb-2">Ride Alerts</h1>
          <p className="text-muted-foreground">
            Get notified when rides matching your criteria are posted.
          </p>
        </div>

        {/* Create Alert Form */}
        <Card className="glass-strong">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary" />
              Create New Alert
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateAlert} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="origin">From</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="origin"
                      placeholder="Starting location"
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="destination">To</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="destination"
                      placeholder="Destination"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxPrice">Max Price (optional)</Label>
                  <Input
                    id="maxPrice"
                    type="number"
                    placeholder="$"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                  />
                </div>
              </div>
              <Button type="submit" disabled={creating}>
                {creating && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                <Bell className="w-4 h-4 mr-2" />
                Create Alert
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Existing Alerts */}
        <div>
          <h2 className="text-xl font-display font-semibold mb-4">Your Alerts</h2>
          
          {alerts.length === 0 ? (
            <Card className="glass">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Bell className="w-12 h-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No alerts yet</p>
                <p className="text-sm text-muted-foreground">
                  Create an alert above to get notified of matching rides
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {alerts.map((alert) => (
                <Card key={alert.id} className={`glass ${!alert.is_active ? 'opacity-60' : ''}`}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${alert.is_active ? 'bg-primary/10' : 'bg-muted'}`}>
                        {alert.is_active ? (
                          <Bell className="w-5 h-5 text-primary" />
                        ) : (
                          <BellOff className="w-5 h-5 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium">
                          {alert.origin} → {alert.destination}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {alert.max_price ? `Max $${alert.max_price}` : 'Any price'} • 
                          {alert.is_active ? ' Active' : ' Paused'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleAlert(alert.id, alert.is_active)}
                      >
                        {alert.is_active ? 'Pause' : 'Activate'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteAlert(alert.id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default RiderAlerts;
