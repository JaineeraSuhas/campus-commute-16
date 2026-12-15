import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Car, Users, IndianRupee } from "lucide-react";

interface RideFiltersProps {
  filters: {
    vehicleType: string;
    genderPreference: string;
    maxPrice: number;
    amenities: string[];
  };
  onFiltersChange: (filters: any) => void;
}

const VEHICLE_TYPES = [
  { value: 'any', label: 'Any Vehicle' },
  { value: 'sedan', label: 'Sedan' },
  { value: 'suv', label: 'SUV' },
  { value: 'van', label: 'Van' },
  { value: 'truck', label: 'Truck' }
];

const GENDER_PREFERENCES = [
  { value: 'any', label: 'Any' },
  { value: 'male_only', label: 'Male Only' },
  { value: 'female_only', label: 'Female Only' }
];

const AMENITIES = [
  { value: 'ac', label: 'Air Conditioning' },
  { value: 'music', label: 'Music/Aux' },
  { value: 'wifi', label: 'WiFi' },
  { value: 'luggage', label: 'Luggage Space' },
  { value: 'pets', label: 'Pet Friendly' },
  { value: 'smoking', label: 'Smoking Allowed' }
];

export const RideFilters = ({ filters, onFiltersChange }: RideFiltersProps) => {
  const handleAmenityToggle = (amenity: string) => {
    const newAmenities = filters.amenities.includes(amenity)
      ? filters.amenities.filter(a => a !== amenity)
      : [...filters.amenities, amenity];
    onFiltersChange({ ...filters, amenities: newAmenities });
  };

  return (
    <div className="space-y-6">
      {/* Vehicle Type */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2">
          <Car className="w-4 h-4" />
          Vehicle Type
        </Label>
        <Select
          value={filters.vehicleType}
          onValueChange={(value) => onFiltersChange({ ...filters, vehicleType: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select vehicle type" />
          </SelectTrigger>
          <SelectContent>
            {VEHICLE_TYPES.map(type => (
              <SelectItem key={type.value} value={type.value}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Gender Preference */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2">
          <Users className="w-4 h-4" />
          Gender Preference
        </Label>
        <Select
          value={filters.genderPreference}
          onValueChange={(value) => onFiltersChange({ ...filters, genderPreference: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select preference" />
          </SelectTrigger>
          <SelectContent>
            {GENDER_PREFERENCES.map(pref => (
              <SelectItem key={pref.value} value={pref.value}>
                {pref.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Max Price */}
      <div className="space-y-3">
        <Label className="flex items-center gap-2">
          <IndianRupee className="w-4 h-4" />
          Max Price: ${filters.maxPrice}
        </Label>
        <Slider
          value={[filters.maxPrice]}
          onValueChange={([value]) => onFiltersChange({ ...filters, maxPrice: value })}
          min={5}
          max={200}
          step={5}
        />
      </div>

      {/* Amenities */}
      <div className="space-y-3">
        <Label>Amenities</Label>
        <div className="grid grid-cols-2 gap-3">
          {AMENITIES.map(amenity => (
            <div key={amenity.value} className="flex items-center gap-2">
              <Checkbox
                id={amenity.value}
                checked={filters.amenities.includes(amenity.value)}
                onCheckedChange={() => handleAmenityToggle(amenity.value)}
              />
              <label 
                htmlFor={amenity.value}
                className="text-sm cursor-pointer"
              >
                {amenity.label}
              </label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
