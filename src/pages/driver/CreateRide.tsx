import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PenLine, ArrowRight, MapPin, Calendar, IndianRupee, Users, Loader2 } from "lucide-react";
import { toast } from "sonner";

const CreateRide = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  
  const [form, setForm] = useState({
    origin: "", destination: "", origin_college: "", destination_college: "",
    departure_time: "", price_per_seat: "", total_seats: "3", details: ""
  });

  const handleAIFill = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-autofill', {
        body: { prompt: aiPrompt, type: 'ride_details' }
      });
      if (error) throw error;
      if (data.success && data.data) {
        const d = data.data;
        setForm(prev => ({
          ...prev,
          origin: d.origin || prev.origin,
          destination: d.destination || prev.destination,
          origin_college: d.origin_college || prev.origin_college,
          destination_college: d.destination_college || prev.destination_college,
          departure_time: d.departure_time ? new Date(d.departure_time).toISOString().slice(0, 16) : prev.departure_time,
          price_per_seat: d.price_per_seat?.toString() || prev.price_per_seat,
          total_seats: d.total_seats?.toString() || prev.total_seats,
          details: d.details || prev.details
        }));
        toast.success('Details extracted!');
      }
    } catch (error) {
      toast.error('Could not read that. Please fill the form in by hand.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.origin || !form.destination || !form.departure_time || !form.price_per_seat) {
      toast.error('Please fill required fields');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.from('rides').insert({
        driver_id: user?.id,
        origin: form.origin,
        destination: form.destination,
        origin_college: form.origin_college || null,
        destination_college: form.destination_college || null,
        departure_time: new Date(form.departure_time).toISOString(),
        price_per_seat: parseFloat(form.price_per_seat),
        total_seats: parseInt(form.total_seats),
        available_seats: parseInt(form.total_seats),
        details: form.details || null,
        status: 'scheduled'
      });
      if (error) throw error;
      toast.success('Ride posted!');
      navigate('/driver');
    } catch (error: any) {
      toast.error(error?.message || 'Failed to post ride');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout type="driver">
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-3xl font-display font-bold">Post a Ride</h1>

        <Card className="glass-strong animated-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PenLine className="w-5 h-5 text-primary" />
              Describe your ride
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Input
                placeholder='e.g. "Driving from RVCE to Manipal tomorrow at 9am, ₹150 per seat"'
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
              />
              <Button onClick={handleAIFill} disabled={aiLoading}>
                {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>From *</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="City" value={form.origin} onChange={(e) => setForm({...form, origin: e.target.value})} className="pl-10" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>To *</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="City" value={form.destination} onChange={(e) => setForm({...form, destination: e.target.value})} className="pl-10" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>From College</Label>
                  <Input placeholder="College name" value={form.origin_college} onChange={(e) => setForm({...form, origin_college: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>To College</Label>
                  <Input placeholder="College name" value={form.destination_college} onChange={(e) => setForm({...form, destination_college: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Departure *</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input type="datetime-local" value={form.departure_time} onChange={(e) => setForm({...form, departure_time: e.target.value})} className="pl-10" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Price/Seat *</Label>
                  <div className="relative">
                    <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input type="number" min="1" placeholder="25" value={form.price_per_seat} onChange={(e) => setForm({...form, price_per_seat: e.target.value})} className="pl-10" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Seats *</Label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input type="number" min="1" max="8" value={form.total_seats} onChange={(e) => setForm({...form, total_seats: e.target.value})} className="pl-10" required />
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Details</Label>
                <Textarea placeholder="Additional info..." value={form.details} onChange={(e) => setForm({...form, details: e.target.value})} />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Post Ride
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default CreateRide;
