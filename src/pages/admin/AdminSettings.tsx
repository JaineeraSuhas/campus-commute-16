import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Settings, Shield, Mail, Loader2, Save } from "lucide-react";
import { toast } from "sonner";

const parseDomains = (text: string) =>
  Array.from(
    new Set(
      text
        .split(/[\s,;]+/)
        .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
        .filter(Boolean)
    )
  );

const validDomain = (d: string) => /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(d);

const AdminSettings = () => {
  const { isAdmin, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [supportEmail, setSupportEmail] = useState("");
  const [domains, setDomains] = useState("");
  const [emailNotifications, setEmailNotifications] = useState(true);

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      const { data, error } = await supabase.from("app_settings").select("key, value");
      if (error) {
        toast.error("Could not load settings");
      } else {
        for (const row of data ?? []) {
          if (row.key === "support_email") setSupportEmail(String(row.value ?? ""));
          if (row.key === "allowed_email_domains") setDomains(((row.value as string[]) ?? []).join(", "));
          if (row.key === "email_notifications") setEmailNotifications(row.value !== false);
        }
      }
      setLoading(false);
    })();
  }, [isAdmin]);

  const handleSave = async () => {
    const list = parseDomains(domains);
    const bad = list.find((d) => !validDomain(d));
    if (bad) {
      toast.error(`"${bad}" is not a valid domain. Use something like college.edu`);
      return;
    }
    if (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) {
      toast.error("Support email is not valid");
      return;
    }

    setSaving(true);
    const { error } = await supabase.from("app_settings").upsert([
      { key: "support_email", value: supportEmail },
      { key: "allowed_email_domains", value: list },
      { key: "email_notifications", value: emailNotifications },
    ]);
    setSaving(false);

    if (error) {
      toast.error("Could not save settings");
    } else {
      setDomains(list.join(", "));
      toast.success("Settings saved");
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <DashboardLayout type="admin">
      <div className="space-y-6 max-w-4xl">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-display font-bold mb-2 flex items-center gap-3">
            <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
              Platform Settings
            </span>
            <Settings className="w-6 h-6 text-indigo-400" />
          </h1>
          <p className="text-muted-foreground">These settings take effect immediately for everyone.</p>
        </motion.div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
          </div>
        ) : (
          <>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <Card className="glass border-indigo-500/20">
                <CardHeader>
                  <CardTitle className="font-display flex items-center gap-2">
                    <Shield className="w-5 h-5 text-indigo-400" />
                    Who can sign up
                  </CardTitle>
                  <CardDescription>
                    Limit new accounts to your college email domains. Leave empty to allow any email address.
                    Existing accounts are not affected.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-2">
                  <Label htmlFor="domains">Allowed email domains</Label>
                  <Input
                    id="domains"
                    value={domains}
                    onChange={(e) => setDomains(e.target.value)}
                    placeholder="college.edu, students.college.ac.in"
                    className="glass border-indigo-500/20"
                  />
                  <p className="text-xs text-muted-foreground">
                    Separate with commas. Subdomains such as cs.college.edu are included automatically.
                  </p>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <Card className="glass border-indigo-500/20">
                <CardHeader>
                  <CardTitle className="font-display flex items-center gap-2">
                    <Mail className="w-5 h-5 text-indigo-400" />
                    Email
                  </CardTitle>
                  <CardDescription>In-app notifications are always on.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Send email notifications</Label>
                      <p className="text-sm text-muted-foreground">Bookings, cancellations, completed rides and SOS alerts</p>
                    </div>
                    <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="support-email">Support email</Label>
                    <Input
                      id="support-email"
                      type="email"
                      value={supportEmail}
                      onChange={(e) => setSupportEmail(e.target.value)}
                      placeholder="support@yourcollege.edu"
                      className="glass border-indigo-500/20"
                    />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <div className="flex justify-end">
              <Button onClick={handleSave} disabled={saving} className="gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save settings
              </Button>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminSettings;
