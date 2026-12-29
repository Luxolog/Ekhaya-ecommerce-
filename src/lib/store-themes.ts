export type ThemeId = string;

export type StoreTheme = {\n  menu?: { label:string; type:"home"|"collections"|"category"|"page"|"url"; value:string }[];
  id: ThemeId;
  name: string;
  category: string;
  description: string;
  access: "starter" | "business";
  layout?: string;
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

import { INDUSTRY_THEME_CONCEPTS, getRenderableIndustryTheme } from "@/lib/industry-theme-registry";
import { IMPLEMENTED_STOREFRONT_THEMES } from "@/lib/implemented-storefront-themes";
const INDUSTRY_THEMES: StoreTheme[] = INDUSTRY_THEME_CONCEPTS.map((concept, index) => {
  const style = getRenderableIndustryTheme(concept.id)!;
  const layoutByTheme: Record<string,string> = { "beauty-aura-luxe":"luxury-editorial", "beauty-botanic":"botanical-story", "beauty-glamour":"campaign-masthead", "beauty-pure-living":"room-discovery", "beauty-modern-boutique":"curated-boutique", "fashion-urban-street":"streetwear-drop", "fashion-classic":"classic-editorial", "fashion-stylehub":"trend-discovery", "fashion-minimal-wardrobe":"minimal-capsule", "fashion-sport-active":"performance-feature", "food-bistro":"restaurant-menu", "food-cafe-craft":"artisan-story", "food-fresh-bites":"fresh-category", "food-bakery-delight":"bakery-campaign", "food-express":"quick-order", "education-academy-pro":"qualification-pathways", "education-drive-school":"driving-enrolment", "education-elearn":"digital-learning", "education-campus-edge":"campus-discovery", "education-masterclass":"premium-expertise", "retail-marketpro":"tech-spec-discovery", "retail-primestore":"interior-story", "retail-megamart":"deal-led-retail", "retail-essentials":"practical-catalogue", "retail-classic-store":"balanced-departments","SCENT-11":"scent-noir","SCENT-12":"oud-royale","SCENT-13":"floral-essence","SCENT-14":"fresh-aura","SCENT-15":"african-origins","SCENT-16":"golden-elixir","SCENT-17":"velvet-rose","SCENT-18":"botanical-mist","SCENT-19":"signature-collection","SCENT-20":"fragrance-marketplace","BEAUTY-11":"beauty-noir","BEAUTY-12":"pink-elegance","BEAUTY-13":"crown-prestige","BEAUTY-14":"gloss-studio","BEAUTY-15":"afro-chic-beauty","BEAUTY-16":"violet-muse","BEAUTY-17":"ocean-serenity","BEAUTY-18":"beauty-pop","FASHION-11":"luxe-avenue","FASHION-12":"african-heritage","AUTO-11":"street-torque","AUTO-12":"clean-drive","AUTO-13":"wheel-masters","AUTO-14":"roadtrip","AUTO-15":"auto-parts-hub","AUTO-16":"drive-academy","AUTO-17":"fleetpro","AUTO-18":"classic-motors","FINANCE-11":"insurance-prestige","FINANCE-12":"securelife","FOOD-11":"mamas-kitchen","FOOD-12":"golden-grill","FOOD-13":"street-bites","FOOD-14":"royal-catering","FOOD-15":"pizza-district","FOOD-16":"taste-of-africa","PROPERTY-11":"urban-living","PROPERTY-12":"home-haven","PROPERTY-13":"commercial-estates","PROPERTY-14":"holiday-homes","BUILD-11":"buildpro","BUILD-12":"trade-masters","PROPERTY-15":"interior-studio","RETAIL-15":"garden-living","RETAIL-16":"techhub","RETAIL-17":"book-haven","RETAIL-18":"office-essentials","RETAIL-19":"natural-living","FASHION-13":"kids-couture","FASHION-14":"bridal-elegance","EDU-11":"campus-academy","EDU-12":"learn-online","EDU-13":"skills-academy","WELLNESS-01":"wellness-studio","FITNESS-01":"fitness-motion","PETS-01":"pet-pals","TRAVEL-01":"travel-escape","EVENT-01":"event-moments","CREATIVE-01":"creative-portfolio","PRO-01":"professional-services","EVENT-02":"wedding-moments","BEAUTY-19":"beauty-salon-pro","HEALTH-01":"health-pharmacy","TECH-01":"electro-world","GAMING-01":"gaming-arena","SPORT-01":"sports-club","LUXURY-01":"luxury-watches","RETAIL-20":"gifts-personalised","RETAIL-21":"home-decor","BEAUTY-20":"beauty-hair-studio","FINANCE-13":"finance-ledger","FINANCE-14":"capital-edge","PROPERTY-16":"property-prestige","PROPERTY-17":"student-living","PROPERTY-18":"land-legacy","AUTO-19":"auto-prestige","AUTO-20":"motorworks","AUTO-21":"road-ready","FINANCE-15":"cover-direct","FINANCE-16":"business-shield","PRO-02":"venture-launch","DIGITAL-01":"digital-agency","FINANCE-17":"accounting-pro","PRO-03":"legal-counsel","PRO-04":"consulting-edge","LOGISTICS-01":"logistics-hub","FOOD-17":"farm-fresh","CRAFT-01":"craft-market","CREATIVE-02":"music-studio","CREATIVE-03":"photography-studio","PROPERTY-19":"luxury-interiors","FASHION-15":"streetwear-culture","BEAUTY-21":"minimal-beauty","FOOD-18":"food-market","TECH-02":"premium-electronics","FASHION-16":"luxury-fashion","WELLNESS-02":"wellness-retreat","HEALTH-02":"modern-pharmacy","TECH-03":"smart-home","RETAIL-22":"everyday-market","SCENT-21":"perfume-atelier","SCENT-22":"scent-discovery","BEAUTY-22":"beauty-essentials","FASHION-17":"fashion-edit","RETAIL-23":"home-living","FOOD-19":"grocery-express","EDU-14":"learning-path","AUTO-22":"driving-success","PRO-05":"business-growth","RETAIL-24":"local-marketplace","BEAUTY-23":"african-beauty-house","BEAUTY-24":"modern-cosmetics","FASHION-18":"designer-wardrobe","FASHION-19":"active-street","RETAIL-25":"home-essentials-plus","RETAIL-26":"garden-outdoor","FOOD-20":"food-pantry","EDU-15":"premium-learning","AUTO-23":"driving-school-plus","RETAIL-27":"merchant-hub-market","BEAUTY-25":"beauty-boutique","FASHION-20":"fashion-studio","SCENT-23":"fragrance-boutique","RETAIL-28":"home-design-market","FOOD-21":"foodie-corner","TECH-04":"tech-essentials","EDU-16":"education-centre","AUTO-24":"auto-care-centre","PROPERTY-20":"property-finder","PRO-06":"local-services-pro","BEAUTY-26":"beauty-rituals","FASHION-21":"fashion-collective","SCENT-24":"scent-story","RETAIL-29":"african-home","FOOD-22":"fresh-kitchen","TECH-05":"device-district","EDU-17":"career-academy","AUTO-25":"road-skills","PROPERTY-21":"property-living","RETAIL-30":"community-store","SCENT-25":"scent-signature","BEAUTY-27":"beauty-glow","FASHION-22":"urban-fashion","RETAIL-31":"home-sanctuary","FOOD-23":"fresh-market-plus","EDU-18":"digital-campus","AUTO-26":"driving-academy-pro","AUTO-27":"auto-parts-pro","PROPERTY-22":"property-connect","PRO-07":"business-services-hub","SCENT-26":"scent-house","BEAUTY-28":"beauty-lab","FASHION-23":"fashion-avenue","RETAIL-32":"home-atelier","FOOD-24":"gourmet-market","TECH-06":"tech-central","EDU-19":"study-centre-plus","AUTO-28":"roadwise-academy","PROPERTY-23":"property-showcase","PRO-08":"service-experts","BEAUTY-29":"beauty-signature","FASHION-24":"fashion-noir","SCENT-27":"scent-gallery","RETAIL-33":"home-living-luxe","FOOD-25":"organic-pantry","TECH-07":"tech-innovation","EDU-20":"learning-pro","AUTO-29":"driving-pro","PROPERTY-24":"property-elite","PRO-09":"business-elite","BEAUTY-30":"beauty-luxe-studio","FASHION-25":"fashion-luxe-studio","SCENT-28":"fragrance-luxe-studio","RETAIL-34":"home-luxe-studio","FOOD-26":"gourmet-luxe","TECH-08":"tech-luxe","EDU-21":"academy-luxe","AUTO-30":"driving-luxe","PROPERTY-25":"property-luxe","PRO-10":"business-luxe","SCENT-29":"scent-heritage","BEAUTY-31":"beauty-botanical","FASHION-26":"fashion-heritage","RETAIL-35":"home-natural","FOOD-27":"fresh-origins","TECH-09":"tech-future","EDU-22":"learning-heritage","AUTO-31":"road-heritage","PROPERTY-26":"property-origins","PRO-11":"community-business","BEAUTY-32":"beauty-prestige","FASHION-27":"fashion-prestige","SCENT-30":"fragrance-prestige","RETAIL-36":"interior-prestige","FOOD-28":"gourmet-prestige","TECH-10":"technology-prestige","EDU-23":"academy-prestige","AUTO-32":"driving-prestige","PROPERTY-27":"property-prestige-plus","PRO-12":"business-prestige","BEAUTY-33":"beauty-essentials-pro","FASHION-28":"fashion-everyday","SCENT-31":"scent-everyday","RETAIL-37":"home-everyday","FOOD-29":"food-everyday","TECH-11":"tech-everyday","EDU-24":"learning-everyday","AUTO-33":"driving-everyday","PROPERTY-28":"property-everyday","PRO-13":"services-everyday","BEAUTY-34":"beauty-express","FASHION-29":"fashion-express","SCENT-32":"scent-express","RETAIL-38":"home-express","FOOD-30":"food-express-market","TECH-12":"tech-express","EDU-25":"learning-express","AUTO-34":"driving-express","PROPERTY-29":"property-express","PRO-14":"services-express","BEAUTY-35":"beauty-discovery","FASHION-30":"fashion-discovery","SCENT-33":"scent-discovery-plus","RETAIL-39":"home-discovery","FOOD-31":"food-discovery","TECH-13":"tech-discovery","EDU-26":"learning-discovery","AUTO-35":"driving-discovery","PROPERTY-30":"property-discovery","PRO-15":"service-discovery","BEAUTY-36":"beauty-marketplace","FASHION-31":"fashion-marketplace","SCENT-34":"fragrance-marketplace-plus","RETAIL-40":"home-marketplace","FOOD-32":"food-marketplace","TECH-14":"tech-marketplace","EDU-27":"education-marketplace","AUTO-36":"driving-marketplace","PROPERTY-31":"property-marketplace","PRO-16":"services-marketplace","BEAUTY-37":"beauty-editorial","FASHION-32":"fashion-editorial","SCENT-35":"fragrance-editorial","RETAIL-41":"home-editorial","FOOD-33":"food-editorial","TECH-15":"tech-editorial","EDU-28":"education-editorial","AUTO-37":"driving-editorial","PROPERTY-32":"property-editorial","PRO-17":"services-editorial","BEAUTY-38":"beauty-minimal","FASHION-33":"fashion-minimal","SCENT-36":"fragrance-minimal","RETAIL-42":"home-minimal","FOOD-34":"food-minimal","TECH-16":"tech-minimal","EDU-29":"education-minimal","AUTO-38":"driving-minimal","PROPERTY-33":"property-minimal","PRO-18":"services-minimal","BEAUTY-39":"beauty-color-pop","FASHION-34":"fashion-color-pop","SCENT-37":"scent-color-pop","RETAIL-43":"home-color-pop","FOOD-35":"food-color-pop","TECH-17":"tech-color-pop","EDU-30":"education-color-pop","AUTO-39":"driving-color-pop","PROPERTY-34":"property-color-pop","PRO-19":"services-color-pop","BEAUTY-40":"beauty-premium","FASHION-35":"fashion-premium","SCENT-38":"scent-premium","RETAIL-44":"home-premium","FOOD-36":"food-premium","TECH-18":"tech-premium","EDU-31":"education-premium","AUTO-40":"driving-premium","PROPERTY-35":"property-premium","PRO-20":"services-premium","BEAUTY-41":"beauty-boutique-luxe","FASHION-36":"fashion-boutique-luxe","SCENT-39":"fragrance-boutique-luxe","RETAIL-45":"home-boutique-luxe","FOOD-37":"food-boutique-luxe","TECH-19":"tech-boutique-luxe","EDU-32":"education-boutique-luxe","AUTO-41":"driving-boutique-luxe","PROPERTY-36":"property-boutique-luxe","PRO-21":"services-boutique-luxe","BEAUTY-42":"beauty-signature-luxe","FASHION-37":"fashion-signature-luxe","SCENT-40":"fragrance-signature-luxe","RETAIL-46":"home-signature-luxe","FOOD-38":"food-signature-luxe","TECH-20":"tech-signature-luxe","EDU-33":"education-signature-luxe","AUTO-42":"driving-signature-luxe","PROPERTY-37":"property-signature-luxe","PRO-22":"services-signature-luxe","BEAUTY-43":"beauty-nature","FASHION-38":"fashion-nature","SCENT-41":"scent-nature","RETAIL-47":"home-nature","FOOD-39":"food-nature","TECH-21":"tech-nature","EDU-34":"education-nature","AUTO-43":"driving-nature","PROPERTY-38":"property-nature","PRO-23":"services-nature","BEAUTY-44":"beauty-modern","FASHION-39":"fashion-modern","SCENT-42":"scent-modern","RETAIL-48":"home-modern","FOOD-40":"food-modern","TECH-22":"tech-modern","EDU-35":"education-modern","AUTO-44":"driving-modern","PROPERTY-39":"property-modern","PRO-24":"services-modern","BEAUTY-45":"beauty-classic","FASHION-40":"fashion-classic-2","SCENT-43":"scent-classic","RETAIL-49":"home-classic","FOOD-41":"food-classic","TECH-23":"tech-classic","EDU-36":"education-classic","AUTO-45":"driving-classic","PROPERTY-40":"property-classic","PRO-25":"services-classic","BEAUTY-46":"beauty-luxe-editorial","FASHION-41":"fashion-luxe-editorial","SCENT-44":"fragrance-luxe-editorial","RETAIL-50":"home-luxe-editorial","FOOD-42":"food-luxe-editorial","TECH-24":"tech-luxe-editorial","EDU-37":"education-luxe-editorial","AUTO-46":"driving-luxe-editorial","PROPERTY-41":"property-luxe-editorial","PRO-26":"services-luxe-editorial","BEAUTY-47":"beauty-boutique-editorial","FASHION-42":"fashion-boutique-editorial","SCENT-45":"fragrance-boutique-editorial","RETAIL-51":"home-boutique-editorial","FOOD-43":"food-boutique-editorial","TECH-25":"tech-boutique-editorial","EDU-38":"education-boutique-editorial","AUTO-47":"driving-boutique-editorial","PROPERTY-42":"property-boutique-editorial","PRO-27":"services-boutique-editorial","BEAUTY-48":"beauty-heritage-luxe","FASHION-43":"fashion-heritage-luxe","SCENT-46":"fragrance-heritage-luxe","RETAIL-52":"home-heritage-luxe","FOOD-44":"food-heritage-luxe","TECH-26":"tech-heritage-luxe","EDU-39":"education-heritage-luxe","AUTO-48":"driving-heritage-luxe","PROPERTY-43":"property-heritage-luxe","PRO-28":"services-heritage-luxe","BEAUTY-49":"beauty-urban-luxe","FASHION-44":"fashion-urban-luxe","SCENT-47":"fragrance-urban-luxe","RETAIL-53":"home-urban-luxe","FOOD-45":"food-urban-luxe","TECH-27":"tech-urban-luxe","EDU-40":"education-urban-luxe","AUTO-49":"driving-urban-luxe","PROPERTY-44":"property-urban-luxe","PRO-29":"services-urban-luxe","BEAUTY-50":"beauty-boutique-modern","FASHION-45":"fashion-boutique-modern","SCENT-48":"fragrance-boutique-modern","RETAIL-54":"home-boutique-modern","FOOD-46":"food-boutique-modern","TECH-28":"tech-boutique-modern","EDU-41":"education-boutique-modern","AUTO-50":"driving-boutique-modern","PROPERTY-45":"property-boutique-modern","PRO-30":"services-boutique-modern","BEAUTY-51":"beauty-boutique-minimal","FASHION-46":"fashion-boutique-minimal","SCENT-49":"fragrance-boutique-minimal","RETAIL-55":"home-boutique-minimal","FOOD-47":"food-boutique-minimal","TECH-29":"tech-boutique-minimal","EDU-42":"education-boutique-minimal","AUTO-51":"driving-boutique-minimal","PROPERTY-46":"property-boutique-minimal","PRO-31":"services-boutique-minimal", };
  return { id: concept.id, name: concept.name, category: concept.industry, description: concept.designDirection,
    access: "business", layout: layoutByTheme[concept.id] ?? "classic-editorial",
    preview: { background: style.background, surface: style.surface, ink: style.ink, accent: style.accent, hero: style.hero },
    heroHeadline: concept.name, heroDescription: concept.description ?? concept.designDirection,
    heroCta: concept.industry.toLowerCase().includes("driving") ? "Explore lessons" : concept.industry.toLowerCase().includes("insurance") ? "Request a quote" : "Explore the collection",
    heroEyebrow: concept.industry.toUpperCase() } as StoreTheme;
});
const IMPLEMENTED_THEMES: StoreTheme[] = IMPLEMENTED_STOREFRONT_THEMES.map(theme => ({ id: theme.id, name: theme.name, category: theme.industry, description: theme.description, access: "business", layout: theme.layout, menu: theme.menu, preview: theme.palette, heroHeadline: theme.name, heroDescription: theme.description, heroCta: theme.industry === "Education & Training" ? "Explore programmes" : theme.industry === "Food & Beverage" ? "Browse menu" : "Explore collection", heroEyebrow: theme.industry.toUpperCase() }));
export const STORE_THEMES: StoreTheme[] = [...BASE_THEMES, ...INDUSTRY_THEMES, ...IMPLEMENTED_THEMES];
export function getStoreTheme(id: string | undefined | null) {
  return STORE_THEMES.find((theme) => theme.id === id) ?? STORE_THEMES[0];
}
