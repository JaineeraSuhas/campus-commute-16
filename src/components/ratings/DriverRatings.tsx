import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

interface DriverRatingsProps {
  driverId: string;
  showCount?: boolean;
  size?: "sm" | "md";
}

interface RatingData {
  averageRating: number;
  totalRatings: number;
}

export function DriverRatings({ driverId, showCount = true, size = "sm" }: DriverRatingsProps) {
  const [ratingData, setRatingData] = useState<RatingData | null>(null);

  useEffect(() => {
    const fetchRatings = async () => {
      const { data, error } = await supabase
        .from("ride_ratings")
        .select("rating")
        .eq("driver_id", driverId);

      if (error || !data || data.length === 0) {
        setRatingData(null);
        return;
      }

      const total = data.reduce((sum, r) => sum + r.rating, 0);
      setRatingData({
        averageRating: total / data.length,
        totalRatings: data.length,
      });
    };

    fetchRatings();
  }, [driverId]);

  if (!ratingData) {
    return (
      <span className="text-xs text-muted-foreground">No ratings yet</span>
    );
  }

  const starSize = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";
  const textSize = size === "sm" ? "text-xs" : "text-sm";

  return (
    <div className="flex items-center gap-1">
      <div className="flex">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              starSize,
              star <= Math.round(ratingData.averageRating)
                ? "fill-yellow-400 text-yellow-400"
                : "text-muted-foreground"
            )}
          />
        ))}
      </div>
      <span className={cn(textSize, "text-muted-foreground")}>
        {ratingData.averageRating.toFixed(1)}
        {showCount && ` (${ratingData.totalRatings})`}
      </span>
    </div>
  );
}