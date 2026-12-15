import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { User, Instagram, Phone, GraduationCap, Loader2, AlertTriangle, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { AvatarUpload } from "@/components/profile/AvatarUpload";

const Profile = () => {
  const { user } = useAuth();
  const location = useLocation();
  const type = location.pathname.includes('/driver') ? 'driver' : 'rider';
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({
    full_name: "",
    phone: "",
    instagram_handle: "",
    college: "",
    bio: "",
    avatar_url: "",
    emergency_contact_name: "",
    emergency_contact_phone: ""
  });

  useEffect(() => {
    if (user) fetchProfile();
  }, [user]);

  const fetchProfile = async () => {
    try {
      const [{ data }, { data: priv }] = await Promise.all([
        supabase.from('profiles').select('full_name, instagram_handle, college, bio, avatar_url').eq('id', user?.id).single(),
        supabase.from('profile_private').select('phone, emergency_contact_name, emergency_contact_phone').eq('user_id', user?.id).maybeSingle(),
      ]);
      if (data) setProfile({
        full_name: data.full_name || "",
        phone: priv?.phone || "",
        instagram_handle: data.instagram_handle || "",
        college: data.college || "",
        bio: data.bio || "",
        avatar_url: data.avatar_url || "",
        emergency_contact_name: priv?.emergency_contact_name || "",
        emergency_contact_phone: priv?.emergency_contact_phone || ""
      });
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { phone, emergency_contact_name, emergency_contact_phone, ...publicFields } = profile;
      const { error } = await supabase.from('profiles').update(publicFields).eq('id', user?.id);
      if (error) throw error;
      const { error: privError } = await supabase.from('profile_private').upsert({
        user_id: user?.id,
        phone: phone || null,
        emergency_contact_name: emergency_contact_name || null,
        emergency_contact_phone: emergency_contact_phone || null,
      });
      if (privError) throw privError;
      toast.success('Profile updated!');
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = (url: string) => {
    setProfile({ ...profile, avatar_url: url });
    // Also save to database
    supabase.from('profiles').update({ avatar_url: url }).eq('id', user?.id);
  };

  if (loading) {
    return (
      <DashboardLayout type={type}>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout type={type}>
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-3xl font-display font-bold">Profile Settings</h1>
        
        {/* Avatar Upload */}
        <Card className="glass">
          <CardContent className="p-6">
            <AvatarUpload
              userId={user?.id || ''}
              currentAvatarUrl={profile.avatar_url}
              onUpload={handleAvatarUpload}
              userName={profile.full_name}
            />
          </CardContent>
        </Card>

        {/* Personal Info */}
        <Card className="glass">
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input value={profile.full_name} onChange={(e) => setProfile({...profile, full_name: e.target.value})} className="pl-10" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input value={profile.phone} onChange={(e) => setProfile({...profile, phone: e.target.value})} className="pl-10" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Instagram Handle</Label>
                <div className="relative">
                  <Instagram className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="username" value={profile.instagram_handle} onChange={(e) => setProfile({...profile, instagram_handle: e.target.value})} className="pl-10" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>College</Label>
                <div className="relative">
                  <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input value={profile.college} onChange={(e) => setProfile({...profile, college: e.target.value})} className="pl-10" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Bio</Label>
                <Textarea value={profile.bio} onChange={(e) => setProfile({...profile, bio: e.target.value})} />
              </div>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Save Changes
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Emergency Contact */}
        <Card className="glass border-orange-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-500">
              <AlertTriangle className="w-5 h-5" />
              Emergency Contact
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                This contact will be notified if you trigger an SOS alert during a ride.
              </p>
              <div className="space-y-2">
                <Label>Contact Name</Label>
                <div className="relative">
                  <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Mom, Dad, Friend..." 
                    value={profile.emergency_contact_name} 
                    onChange={(e) => setProfile({...profile, emergency_contact_name: e.target.value})} 
                    className="pl-10" 
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Contact Phone</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    type="tel"
                    placeholder="+1 (555) 123-4567" 
                    value={profile.emergency_contact_phone} 
                    onChange={(e) => setProfile({...profile, emergency_contact_phone: e.target.value})} 
                    className="pl-10" 
                  />
                </div>
              </div>
              <Button 
                onClick={handleSave}
                variant="outline" 
                disabled={saving}
                className="border-orange-500/50 text-orange-500 hover:bg-orange-500/10"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Save Emergency Contact
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Profile;
