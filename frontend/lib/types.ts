export type DivisionRef = { id: string; slug: string; name: string };

export type Company = {
  id: string;
  legal_name: string;
  summary: string;
  about: string;
  vision?: string | null;
  mission?: string | null;
  signage_since_year: number | null;
  country: string;
  head_office_address: string;
  factory_address: string;
  phone_primary: string;
  phone_mobile: string | null;
  phone_secondary: string | null;
  email_primary: string;
  email_careers: string;
  hours_weekday: string;
  hours_sunday: string;
  facebook_url: string | null;
  map_factory_lat: string | null;
  map_factory_lng: string | null;
  map_factory_note: string | null;
  map_office_url?: string | null;
  seo_title: string;
  seo_description: string;
};

export type Value = { id: string; title: string; description: string; icon_key: string; sort_order: number };
export type Statistic = { id: string; label: string; value: string; source_note: string };
export type Offering = { id: string; title: string; description: string };
export type Division = DivisionRef & {
  summary: string;
  show_in_navigation?: boolean;
  body?: string;
  hero_image: string | null;
  hero_caption: string | null;
  hero_is_company_photo: boolean;
  offerings?: Offering[];
  projects?: ProjectCard[];
  seo_title?: string | null;
  seo_description?: string | null;
};
export type Highlight = { id: string; group_key: string; title: string; summary: string; href: string | null; sort_order?: number };
export type Category = { id: string; slug: string; name: string; description: string };
export type Spec = { id: string; label: string; value: string };
export type ProductDocument = { id: string; title: string; file_url: string };
export type ProductCard = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description?: string;
  hero_image: string | null;
  hero_caption: string | null;
  hero_is_company_photo: boolean;
  verification_note?: string | null;
  category: Category | null;
  division: DivisionRef | null;
  specs?: Spec[];
  documents?: ProductDocument[];
  projects?: ProjectCard[];
  related_products?: ProductCard[];
  seo_title?: string | null;
  seo_description?: string | null;
};
export type ProjectImage = { id: string; url: string; alt: string; is_company_photo: boolean };
export type ProjectCard = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description?: string;
  client_name: string | null;
  location: string | null;
  cover_image: string | null;
  division: DivisionRef | null;
  images?: ProjectImage[];
  products?: { id: string; slug: string; name: string }[];
  seo_title?: string | null;
  seo_description?: string | null;
};
export type Industry = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  body?: string;
  image: string | null;
  image_caption: string | null;
  image_is_company_photo: boolean;
  seo_title?: string | null;
  seo_description?: string | null;
};
export type Organization = {
  id: string;
  name: string;
  kind: string;
  logo_url: string | null;
  notes: string | null;
  /** Position within the organisation's kind, which sets the order logos are shown in. */
  sort_order?: number;
  /** Logo is published in its own colours and is never greyscaled. */
  is_colored?: boolean;
};
export type Resource = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body?: string;
  category: string;
  file_url: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
};
export type Job = {
  id: string;
  slug: string;
  title: string;
  department: string;
  location: string;
  description?: string;
  seo_title?: string | null;
  seo_description?: string | null;
};
export type PageMeta = { page: number; page_size: number; total: number };
export type HomePayload = {
  profile: Company;
  settings: Record<string, string>;
  values: Value[];
  divisions: Division[];
  highlights: Highlight[];
  projects: ProjectCard[];
  industries: Industry[];
  organizations: Organization[];
  statistics: Statistic[];
};
