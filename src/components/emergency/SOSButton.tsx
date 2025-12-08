import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { AlertTriangle, Loader2, Phone } from "lucide-react";
import { toast } from "sonner";

interface SOSButtonProps {
  rideId?: string;
}

export const SOSButton = ({ rideId }: SOSButtonProps) => {
  const { user } = useAuth();
  const [sending, setSending] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleSOS = async () => {
    if (!user) return;
    
    setSending(true);
    try {
      let latitude: number | null = null;
      let longitude: number | null = null;

      // Try to get current location
      if (navigator.geolocation) {
        try {
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 5000
            });
          });
          latitude = position.coords.latitude;
          longitude = position.coords.longitude;
        } catch (locError) {
          console.log('Could not get location:', locError);
        }
      }

      const { error } = await supabase
        .from('sos_alerts')
        .insert({
          user_id: user.id,
          ride_id: rideId || null,
          latitude,
          longitude,
          message: 'Emergency SOS alert triggered',
          status: 'active'
        });

      if (error) throw error;

      toast.success('SOS alert sent! Stay safe.', {
        description: 'Your location has been shared with emergency contacts.',
        duration: 10000
      });
      setDialogOpen(false);
    } catch (error) {
      console.error('SOS error:', error);
      toast.error('Failed to send SOS alert');
    } finally {
      setSending(false);
    }
  };

  return (
    <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <AlertDialogTrigger asChild>
        <Button 
          variant="destructive" 
          size="sm" 
          className="gap-2 animate-pulse hover:animate-none"
        >
          <AlertTriangle className="w-4 h-4" />
          SOS
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="w-5 h-5" />
            Emergency SOS Alert
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-3">
            <p>
              This will send an emergency alert with your current location to your emergency contacts and app administrators.
            </p>
            <div className="bg-destructive/10 p-3 rounded-lg text-destructive text-sm">
              <p className="font-medium">Only use this in real emergencies!</p>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Phone className="w-4 h-4" />
              <span>For immediate danger, also call 911</span>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleSOS}
            disabled={sending}
            className="bg-destructive hover:bg-destructive/90"
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <AlertTriangle className="w-4 h-4 mr-2" />
            )}
            Send SOS Alert
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
