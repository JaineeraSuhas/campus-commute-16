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
          // Location is optional; the alert is still sent without it.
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

      const { data: contact } = await supabase
        .from('profile_private')
        .select('emergency_contact_phone')
        .eq('user_id', user.id)
        .maybeSingle();
      const phone = contact?.emergency_contact_phone?.replace(/[^\d+]/g, '');

      toast.success('SOS sent to the platform admins' + (rideId ? ' and your driver' : '') + '.', {
        description: 'If you are in danger, call 112 now. This button does not call anyone for you.',
        duration: 20000,
        action: phone ? { label: 'Call emergency contact', onClick: () => { window.location.href = `tel:${phone}`; } } : undefined,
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
