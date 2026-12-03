export type ProductBadge = 'popular' | 'new' | 'featured' | null;

export interface SearchConfig {
  enabled: boolean;
  placeholder_ar: string;
  placeholder_en: string;
  search_by_ingredients: boolean;
  search_by_description: boolean;
  search_by_keywords: boolean;
  suggestions_enabled: boolean;
  price_filter_enabled: boolean;
  calories_filter_enabled: boolean;
  max_results_preview: number;
  trending_ar: string[];
  trending_en: string[];
}

export interface RestaurantSettings {
  id: number;
  name_ar: string;
  name_en: string;
  tagline_ar: string;
  tagline_en: string;
  description_ar: string;
  description_en: string;
  logo_url: string;
  hero_image_url: string;
  cover_image_url: string;
  phone_primary: string;
  phone_secondary: string;
  address_ar: string;
  address_en: string;
  hours_ar: string;
  hours_en: string;
  instagram_url: string;
  tiktok_url: string;
  whatsapp_url: string;
  maps_url: string;
  primary_color: string;
  accent_color: string;
  hero_cta_ar: string;
  hero_cta_en: string;
  builder_enabled: number;
  wheel_enabled: number;
  banners_enabled: number;
  special_arc_enabled: number;
  delivery_fee_iqd: number;
  order_delivery_enabled: number;
  order_dinein_enabled: number;
  order_pickup_enabled: number;
  menu_version: number;
}

export interface Category {
  id: number;
  slug: string;
  name_ar: string;
  name_en: string;
  description_ar: string;
  description_en: string;
  image_url: string;
  cover_url: string;
  accent_color: string;
  sort_order: number;
  is_visible: number;
}

export interface ProductOption {
  id?: number;
  product_id?: number;
  label_ar: string;
  label_en: string;
  price_iqd: number;
}

export interface Product {
  id: number;
  category_id: number;
  name_ar: string;
  name_en: string;
  description_ar: string;
  description_en: string;
  price_iqd: number;
  image_url: string;
  thumbnail_url: string;
  badge: ProductBadge;
  serving_size: string;
  calories: number | null;
  sort_order: number;
  is_visible: number;
  ingredients_ar: string[];
  ingredients_en: string[];
  keywords_ar?: string[];
  keywords_en?: string[];
  options: ProductOption[];
}

export interface CustomizationOption {
  id: number;
  group_id: number;
  name_ar: string;
  name_en: string;
  extra_price_iqd: number;
  color_hex: string;
  sort_order: number;
  is_visible: number;
}

export interface CustomizationGroup {
  id: number;
  key: string;
  name_ar: string;
  name_en: string;
  selection_type: 'single' | 'multiple';
  sort_order: number;
  is_visible: number;
  options: CustomizationOption[];
}

export interface Banner {
  id: number;
  title_ar: string;
  title_en: string;
  subtitle_ar: string;
  subtitle_en: string;
  image_url: string;
  accent_color: string;
  target_type: 'category' | 'product' | 'none';
  target_id: number | null;
  start_date: string | null;
  end_date: string | null;
  is_visible: number;
  sort_order: number;
}

export interface MenuBundle {
  settings: RestaurantSettings;
  searchConfig: SearchConfig;
  categories: Category[];
  products: Product[];
  customizationGroups: CustomizationGroup[];
  banners: Banner[];
  version: number;
}

export type Language = 'ar' | 'en';
