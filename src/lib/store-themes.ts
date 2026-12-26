export type ThemeId = string;

export type StoreTheme = {
  id: ThemeId;
  name: string;
  category: string;
  description: string;
  access: "starter" | "business";
  preview: {
    background: string;
    surface: string;
    ink: string;
    accent: string;
    hero: string;
  };
  heroHeadline?: string;
  heroDescription?: string;
  heroCta?: string;
  heroEyebrow?: string;
};

const BASE_THEMES: StoreTheme[] = [
  {
    id: "minimal",
    name: "Minimal",
    category: "Modern essentials",
    description: "A clean, spacious storefront that puts products first.",
    access: "starter",
    preview: { background: "#f7f6f1", surface: "#ffffff", ink: "#1d2923", accent: "#315a43", hero: "#e7eadf" },
  },
  {
    id: "retail",
    name: "Everyday Retail",
    category: "General retail",
    description: "A practical catalogue layout with clear prices and product discovery.",
    access: "starter",
    preview: { background: "#f4f6f8", surface: "#ffffff", ink: "#182433", accent: "#245b9a", hero: "#e3edf7" },
  },
  {
    id: "luxury",
    name: "Luxury",
    category: "Premium brands",
    description: "Editorial typography, rich contrast and a refined shopping experience.",
    access: "business",
    preview: { background: "#171714", surface: "#24231f", ink: "#f4efe4", accent: "#c8a96b", hero: "#39352b" },
  },
  {
    id: "boutique",
    name: "Fashion Boutique",
    category: "Fashion & accessories",
    description: "Large campaign imagery and expressive product collections.",
    access: "business",
    preview: { background: "#faf4f0", surface: "#ffffff", ink: "#30221f", accent: "#a85d50", hero: "#ead8d0" },
  },
  {
    id: "beauty",
    name: "Beauty & Lifestyle",
    category: "Beauty & wellness",
    description: "Soft tones and calm layouts for beauty and lifestyle products.",
    access: "business",
    preview: { background: "#fbf5f5", surface: "#ffffff", ink: "#382b31", accent: "#ad718b", hero: "#f0dfe6" },
  },
  {
    id: "driving",
    name: "Driving School",
    category: "Driving lessons & learner support",
    description: "A confident, high-contrast layout for driving schools, lesson packages and learner resources.",
    access: "business",
    preview: { background: "#f5f7f9", surface: "#ffffff", ink: "#172433", accent: "#e5b92e", hero: "#e8edf2" },
    heroHeadline: "Your journey starts here.",
    heroDescription: "Explore driving lessons, instructor-led training and learner resources to help you get road ready.",
    heroCta: "Explore lesson packages",
    heroEyebrow: "DRIVING LESSONS & LEARNER SUPPORT",
  },
  {
    id: "insurance",
    name: "Insurance",
    category: "Insurance & financial protection",
    description: "A reassuring, professional layout for insurance products, cover information and quote enquiries.",
    access: "business",
    preview: { background: "#f3f6fa", surface: "#ffffff", ink: "#142b46", accent: "#2f8c83", hero: "#e2edf0" },
    heroHeadline: "Protection for what matters.",
    heroDescription: "Explore cover options and find clear information to help you make confident protection decisions.",
    heroCta: "Explore cover options",
    heroEyebrow: "COVER THAT MOVES WITH YOU",
  },
  {
    id: "household",
    name: "Household & Essentials",
    category: "Home, kitchen & everyday essentials",
    description: "A warm, practical shopping experience for household products, useful gadgets and everyday finds.",
    access: "business",
    preview: { background: "#faf7f1", surface: "#ffffff", ink: "#302a22", accent: "#a96f42", hero: "#eee3d5" },
    heroHeadline: "Make everyday living easier.",
    heroDescription: "Discover useful home, kitchen and household essentials selected for everyday life.",
    heroCta: "Shop household essentials",
    heroEyebrow: "THOUGHTFUL FINDS FOR YOUR HOME",
  },
];

const THEME_PALETTES = [
  ["Ivory & Forest", "#f7f6f1", "#ffffff", "#1d2923", "#315a43", "#e7eadf"],
  ["Ink & Gold", "#171714", "#24231f", "#f4efe4", "#c8a96b", "#39352b"],
  ["Rose & Clay", "#faf4f0", "#ffffff", "#30221f", "#a85d50", "#ead8d0"],
  ["Blush & Plum", "#fbf5f5", "#ffffff", "#382b31", "#ad718b", "#f0dfe6"],
  ["Sky & Navy", "#f4f6f8", "#ffffff", "#182433", "#245b9a", "#e3edf7"],
  ["Sand & Copper", "#faf7f1", "#ffffff", "#302a22", "#a96f42", "#eee3d5"],
  ["Mint & Teal", "#f2f8f5", "#ffffff", "#19372f", "#278a78", "#dcefe7"],
  ["Slate & Blue", "#f3f6fa", "#ffffff", "#142b46", "#386da8", "#e2edf0"],
  ["Charcoal & Coral", "#202124", "#2d2e31", "#f6f3ee", "#ef795f", "#414044"],
  ["Cream & Burgundy", "#fbf7ed", "#ffffff", "#38202b", "#8c304b", "#efe2dc"],
  ["Lavender & Violet", "#f7f4fc", "#ffffff", "#2e2541", "#7757b8", "#e9e0f6"],
  ["Ocean & Aqua", "#eff8fb", "#ffffff", "#153343", "#2196b5", "#d9edf4"],
  ["Olive & Linen", "#f6f5eb", "#ffffff", "#303522", "#737d3c", "#e5e7d3"],
  ["Black & Silver", "#191b1d", "#292c30", "#f0f1f2", "#aeb6bf", "#383c42"],
  ["Peach & Terracotta", "#fff5ef", "#ffffff", "#432a22", "#c66f4b", "#f6dfd2"],
  ["Cobalt & White", "#f3f6ff", "#ffffff", "#17264b", "#345de0", "#e0e8ff"],
  ["Sage & Stone", "#f4f7f3", "#ffffff", "#26372d", "#77917b", "#e1e9e0"],
  ["Honey & Cocoa", "#fbf5e8", "#ffffff", "#3a2b1e", "#c28a2c", "#f0e2c7"],
  ["Ruby & Mist", "#f9f2f4", "#ffffff", "#3b1f2b", "#a6385a", "#eedde4"],
  ["Pine & Brass", "#f3f6f1", "#ffffff", "#1d3024", "#a68b48", "#dfe8db"],
  ["Graphite & Lime", "#202321", "#2c302e", "#f2f5ed", "#9bc43b", "#41483b"],
  ["Denim & Tan", "#f6f4ef", "#ffffff", "#263448", "#647f9f", "#e5e0d5"],
  ["Orchid & Cream", "#fcf5fa", "#ffffff", "#39263a", "#b35da3", "#f0dced"],
  ["Red & Concrete", "#f5f4f2", "#ffffff", "#292929", "#c33a35", "#e6e2df"],
  ["Midnight & Champagne", "#171923", "#262735", "#f6f0e5", "#d6bd8a", "#39394a"],
] as const;

// 8 distinct storefront archetypes × 25 coordinated colour systems = 200 selectable presets.
const PRESET_THEMES: StoreTheme[] = BASE_THEMES.flatMap((base, archetypeIndex) =>
  THEME_PALETTES.map((palette, paletteIndex) => ({
    ...base,
    id: `preset-${String(archetypeIndex * 25 + paletteIndex + 1).padStart(3, "0")}`,
    name: `${base.name} · ${palette[0]}`,
    category: `${base.category} / Style ${paletteIndex + 1}`,
    description: `${base.description} Palette: ${palette[0]}.`,
    access: "business",
    preview: { background: palette[1], surface: palette[2], ink: palette[3], accent: palette[4], hero: palette[5] },
  }))
);

export const STORE_THEMES: StoreTheme[] = [...BASE_THEMES, ...PRESET_THEMES];

export function getStoreTheme(id: string | undefined | null) {
  return STORE_THEMES.find((theme) => theme.id === id) ?? STORE_THEMES[0];
}
