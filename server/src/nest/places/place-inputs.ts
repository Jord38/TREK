import type { ExtraCategoryMode } from '@trek/shared';

/** Fields accepted when creating a place. */
export interface PlaceCreateInput {
  name: string;
  description?: string;
  lat?: number;
  lng?: number;
  address?: string;
  category_id?: number;
  price?: number;
  currency?: string;
  place_time?: string;
  end_time?: string;
  duration_minutes?: number;
  notes?: string;
  image_url?: string;
  google_place_id?: string;
  google_ftid?: string;
  osm_id?: string;
  amap_poi_id?: string;
  website?: string;
  phone?: string;
  email?: string | null;
  opening_hours?: string | null;
  /** What kind of stop this is on a drive (fuel, charging, rest_area, campsite); null for an ordinary place. */
  stop_type?: string | null;
  /** How full THIS stop fills the tank, 1-100; null to follow the traveller's own setting. */
  fill_percent?: number | null;
  transport_mode?: string;
  route_geometry?: string;
  route_color?: string;
  tags?: number[];
  /** Categories the place is also in beside `category_id`; that one and unknown ids drop out. */
  extra_category_ids?: number[];
}

/** Fields accepted when patching a place. */
export interface PlaceUpdateInput {
  name?: string;
  description?: string;
  lat?: number;
  lng?: number;
  address?: string;
  category_id?: number;
  price?: number;
  currency?: string;
  place_time?: string;
  end_time?: string;
  duration_minutes?: number;
  notes?: string;
  image_url?: string;
  google_place_id?: string;
  google_ftid?: string;
  osm_id?: string;
  amap_poi_id?: string;
  website?: string;
  phone?: string;
  email?: string | null;
  opening_hours?: string | null;
  /** What kind of stop this is on a drive (fuel, charging, rest_area, campsite); null for an ordinary place. */
  stop_type?: string | null;
  /** How full THIS stop fills the tank, 1-100; null to follow the traveller's own setting. */
  fill_percent?: number | null;
  transport_mode?: string;
  route_color?: string | null;
  tags?: number[];
  /** The extra categories, applied per `extra_category_mode`; absent leaves them as they are. */
  extra_category_ids?: number[];
  /** `replace` (the default) sets the extras to the list, `add` and `remove` change the place's own set. */
  extra_category_mode?: ExtraCategoryMode;
}
