import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  ShieldCheck, 
  Upload, 
  Car, 
  FileText, 
  Loader2, 
  CheckCircle,
  XCircle,
  Clock
} from "lucide-react";
import { toast } from "sonner";

const DriverVerification = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [verification, setVerification] = useState<any>(null);
  const [uploadingLicense, setUploadingLicense] = useState(false);
  const [uploadingVehicle, setUploadingVehicle] = useState(false);
  
  const licenseInputRef = useRef<HTMLInputElement>(null);
  const vehicleInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    vehicle_make: '',
    vehicle_model: '',
    vehicle_year: '',
    vehicle_color: '',
    license_plate: '',
    license_url: '',
    vehicle_photo_url: ''
  });

  useEffect(() => {
    if (user) fetchVerification();
  }, [user]);

  const fetchVerification = async () => {
    try {
      const { data, error } = await supabase
        .from('driver_verifications')
        .select('*')
        .eq('user_id', user?.id)
        .single();

      if (data) {
        setVerification(data);
        setForm({
          vehicle_make: data.vehicle_make || '',
          vehicle_model: data.vehicle_model || '',
          vehicle_year: data.vehicle_year?.toString() || '',
          vehicle_color: data.vehicle_color || '',
          license_plate: data.license_plate || '',
          license_url: data.license_url || '',
          vehicle_photo_url: data.vehicle_photo_url || ''
        });
      }
    } catch (error) {
      // No verification found is ok
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (
    file: File, 
    bucket: string, 
    setUploading: (v: boolean) => void,
    fieldName: 'license_url' | 'vehicle_photo_url'
  ) => {
    if (!file || !user) return;

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const filePath = `${user.id}/${fieldName}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      setForm(prev => ({ ...prev, [fieldName]: publicUrl }));
      toast.success('File uploaded!');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.license_url || !form.vehicle_make || !form.license_plate) {
      toast.error('Please fill required fields and upload license');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        user_id: user?.id,
        vehicle_make: form.vehicle_make,
        vehicle_model: form.vehicle_model,
        vehicle_year: form.vehicle_year ? parseInt(form.vehicle_year) : null,
        vehicle_color: form.vehicle_color,
        license_plate: form.license_plate,
        license_url: form.license_url,
        vehicle_photo_url: form.vehicle_photo_url || null,
        status: 'pending',
        rejection_reason: null,
        reviewed_by: null,
        reviewed_at: null,
      };

      let error;
      if (verification) {
        ({ error } = await supabase
          .from('driver_verifications')
          .update(payload)
          .eq('user_id', user?.id));
      } else {
        ({ error } = await supabase
          .from('driver_verifications')
          .insert(payload));
      }

      if (error) throw error;
      
      toast.success('Verification submitted for review!');
      fetchVerification();
    } catch (error) {
      console.error('Submit error:', error);
      toast.error('Failed to submit verification');
    } finally {
      setSaving(false);
    }
  };

  const getStatusBadge = () => {
    if (!verification) return null;
    
    switch (verification.status) {
      case 'approved':
        return <Badge className="bg-green-500"><CheckCircle className="w-3 h-3 mr-1" /> Verified</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" /> Rejected</Badge>;
      default:
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" /> Pending Review</Badge>;
    }
  };

  if (loading) {
    return (
      <DashboardLayout type="driver">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout type="driver">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold flex items-center gap-2">
              <ShieldCheck className="w-8 h-8 text-primary" />
              Driver Verification
            </h1>
            <p className="text-muted-foreground mt-1">
              Get verified to build trust with riders
            </p>
          </div>
          {getStatusBadge()}
        </div>

        {verification?.status === 'rejected' && (
          <Card className="border-destructive bg-destructive/5">
            <CardContent className="p-4">
              <p className="text-destructive font-medium">Rejection Reason:</p>
              <p className="text-sm">{verification.rejection_reason || 'No reason provided'}</p>
            </CardContent>
          </Card>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* License Upload */}
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="w-5 h-5" />
                Driver's License *
              </CardTitle>
              <CardDescription>Upload a clear photo of your valid driver's license</CardDescription>
            </CardHeader>
            <CardContent>
              <input
                ref={licenseInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file, 'verification-docs', setUploadingLicense, 'license_url');
                }}
                className="hidden"
              />
              {form.license_url ? (
                <div className="flex items-center gap-4">
                  <div className="w-32 h-20 rounded-lg overflow-hidden bg-secondary">
                    <img src={form.license_url} alt="License" className="w-full h-full object-cover" />
                  </div>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={() => licenseInputRef.current?.click()}
                  >
                    Replace
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => licenseInputRef.current?.click()}
                  disabled={uploadingLicense}
                  className="w-full h-24 border-dashed"
                >
                  {uploadingLicense ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="w-6 h-6" />
                      <span>Upload License Photo</span>
                    </div>
                  )}
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Vehicle Info */}
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Car className="w-5 h-5" />
                Vehicle Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Make *</Label>
                  <Input
                    placeholder="Toyota"
                    value={form.vehicle_make}
                    onChange={(e) => setForm({ ...form, vehicle_make: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Model</Label>
                  <Input
                    placeholder="Camry"
                    value={form.vehicle_model}
                    onChange={(e) => setForm({ ...form, vehicle_model: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Year</Label>
                  <Input
                    type="number"
                    placeholder="2022"
                    min="1990"
                    max={new Date().getFullYear() + 1}
                    value={form.vehicle_year}
                    onChange={(e) => setForm({ ...form, vehicle_year: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Color</Label>
                  <Input
                    placeholder="Silver"
                    value={form.vehicle_color}
                    onChange={(e) => setForm({ ...form, vehicle_color: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>License Plate *</Label>
                <Input
                  placeholder="ABC-1234"
                  value={form.license_plate}
                  onChange={(e) => setForm({ ...form, license_plate: e.target.value })}
                  required
                />
              </div>

              {/* Vehicle Photo */}
              <div className="space-y-2">
                <Label>Vehicle Photo (Optional)</Label>
                <input
                  ref={vehicleInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file, 'verification-docs', setUploadingVehicle, 'vehicle_photo_url');
                  }}
                  className="hidden"
                />
                {form.vehicle_photo_url ? (
                  <div className="flex items-center gap-4">
                    <div className="w-32 h-20 rounded-lg overflow-hidden bg-secondary">
                      <img src={form.vehicle_photo_url} alt="Vehicle" className="w-full h-full object-cover" />
                    </div>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm"
                      onClick={() => vehicleInputRef.current?.click()}
                    >
                      Replace
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => vehicleInputRef.current?.click()}
                    disabled={uploadingVehicle}
                    className="w-full h-20 border-dashed"
                  >
                    {uploadingVehicle ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <div className="flex flex-col items-center gap-1">
                        <Upload className="w-5 h-5" />
                        <span className="text-sm">Upload Vehicle Photo</span>
                      </div>
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Button 
            type="submit" 
            size="lg" 
            className="w-full" 
            disabled={saving || verification?.status === 'approved'}
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            {verification?.status === 'approved' ? 'Already Verified' : 'Submit for Verification'}
          </Button>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default DriverVerification;
