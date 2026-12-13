export type Design = {
  slug: string;
  name: string;
  batch: "W26" | "S26";
  one_liner: string;
  industries: string[];
  tags: string[];
  website: string;
  yc_url: string;
  screenshot: string;
  page_title: string;
  theme: "light" | "dark";
  background_lightness: number | null;
  palette: string[];
  fonts: {
    headline: string | null;
    body: string | null;
    nav: string | null;
    headline_stack: string | null;
    body_stack: string | null;
    headline_size_px: number | null;
    headline_weight: string | null;
    tight_tracking: boolean;
    sources: string[];
  };
  font_type: "serif" | "sans";
  hero: { headline: string; words: number | null; align: string | null; visual: string; uppercase: boolean; email_input: boolean };
  cta: { text: string | null; type: string; shape: string | null; color: string | null; background: string | null; header_text: string | null; uppercase: boolean };
  stack: { builder: string; signals: string[] };
  yc_badge: boolean;
  yc_badge_first_view: boolean;
  logo_strip: boolean;
  pricing_in_nav: boolean;
  nav: { count: number | null; links: string[] };
  page: { height_px: number | null; word_count: number | null; sections: number | null; minimal: boolean };
};

export type Row = [string, number, number];
