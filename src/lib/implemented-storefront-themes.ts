export type ImplementedThemeLayout = "editorial"|"story"|"campaign"|"discovery"|"curated"|"catalog"|"feature"|"menu"|"quick"|"courses";
export type ImplementedTheme = { id:string; name:string; industry:string; description:string; layout:ImplementedThemeLayout; palette:{background:string;surface:string;ink:string;accent:string;hero:string}; status:"implemented"; };
export const IMPLEMENTED_STOREFRONT_THEMES: ImplementedTheme[] = [
  {
    "id": "beauty-aura-luxe",
    "name": "Aura Luxe",
    "industry": "Beauty & Fragrance",
    "description": "Luxury editorial; large imagery, premium serif, curated collection blocks.",
    "layout": "editorial",
    "palette": {
      "background": "#171512",
      "surface": "#25221e",
      "ink": "#f6f0e5",
      "accent": "#c5a46a",
      "hero": "#39332a"
    },
    "status": "implemented"
  },
  {
    "id": "beauty-botanic",
    "name": "Botanic",
    "industry": "Beauty & Fragrance",
    "description": "Ingredient-led natural skincare, clean benefit panels and wellness collections.",
    "layout": "story",
    "palette": {
      "background": "#f7f8f3",
      "surface": "#ffffff",
      "ink": "#28342c",
      "accent": "#67846c",
      "hero": "#e6ede2"
    },
    "status": "implemented"
  },
  {
    "id": "beauty-glamour",
    "name": "Glamour",
    "industry": "Beauty & Fragrance",
    "description": "Bold campaign masthead, lifestyle-led feature products and new arrivals.",
    "layout": "campaign",
    "palette": {
      "background": "#1d1720",
      "surface": "#2b2230",
      "ink": "#fff7fb",
      "accent": "#d16b9a",
      "hero": "#4a3044"
    },
    "status": "implemented"
  },
  {
    "id": "beauty-pure-living",
    "name": "Pure Living",
    "industry": "Beauty & Fragrance",
    "description": "Room-by-room scent discovery, home styling and calm product browsing.",
    "layout": "discovery",
    "palette": {
      "background": "#f5f3ed",
      "surface": "#ffffff",
      "ink": "#2e3028",
      "accent": "#8b9275",
      "hero": "#e5e1d4"
    },
    "status": "implemented"
  },
  {
    "id": "beauty-modern-boutique",
    "name": "Modern Boutique",
    "industry": "Beauty & Fragrance",
    "description": "Small curated assortment, signature product focus and brand storytelling.",
    "layout": "curated",
    "palette": {
      "background": "#faf6f1",
      "surface": "#ffffff",
      "ink": "#302820",
      "accent": "#b28a68",
      "hero": "#eee1d3"
    },
    "status": "implemented"
  },
  {
    "id": "fashion-urban-street",
    "name": "Urban Street",
    "industry": "Fashion & Apparel",
    "description": "Streetwear campaign hero, drops, oversized image-led product cards.",
    "layout": "campaign",
    "palette": {
      "background": "#191a1e",
      "surface": "#24262b",
      "ink": "#f8f8fa",
      "accent": "#e56a3b",
      "hero": "#34363d"
    },
    "status": "implemented"
  },
  {
    "id": "fashion-classic",
    "name": "Classic Fashion",
    "industry": "Fashion & Apparel",
    "description": "Timeless editorial typography, refined collections and elegant product detail.",
    "layout": "editorial",
    "palette": {
      "background": "#f8f5ef",
      "surface": "#ffffff",
      "ink": "#27251f",
      "accent": "#8c7556",
      "hero": "#e8dfd1"
    },
    "status": "implemented"
  },
  {
    "id": "fashion-stylehub",
    "name": "StyleHub",
    "industry": "Fashion & Apparel",
    "description": "Trending products, category-led discovery and promotional merchandising.",
    "layout": "discovery",
    "palette": {
      "background": "#f7f7fa",
      "surface": "#ffffff",
      "ink": "#20253a",
      "accent": "#555fc7",
      "hero": "#e8e9f5"
    },
    "status": "implemented"
  },
  {
    "id": "fashion-minimal-wardrobe",
    "name": "Minimal Wardrobe",
    "industry": "Fashion & Apparel",
    "description": "Quiet whitespace, clean grid and understated shopping journey.",
    "layout": "catalog",
    "palette": {
      "background": "#fbfaf7",
      "surface": "#ffffff",
      "ink": "#282823",
      "accent": "#8b8b80",
      "hero": "#efeee8"
    },
    "status": "implemented"
  },
  {
    "id": "fashion-sport-active",
    "name": "Sport Active",
    "industry": "Fashion & Apparel",
    "description": "Performance category tiles, dynamic campaign and athletic product focus.",
    "layout": "feature",
    "palette": {
      "background": "#151d22",
      "surface": "#242e34",
      "ink": "#f4f8fa",
      "accent": "#78c2a3",
      "hero": "#34464d"
    },
    "status": "implemented"
  },
  {
    "id": "food-bistro",
    "name": "Bistro",
    "industry": "Food & Beverage",
    "description": "Menu categories, featured meals, restaurant story and order-first flow.",
    "layout": "menu",
    "palette": {
      "background": "#f8f2e9",
      "surface": "#ffffff",
      "ink": "#38281e",
      "accent": "#a95d35",
      "hero": "#e8d6c2"
    },
    "status": "implemented"
  },
  {
    "id": "food-cafe-craft",
    "name": "Café Craft",
    "industry": "Food & Beverage",
    "description": "Warm coffee editorial, artisan story, beans and brewing collection blocks.",
    "layout": "story",
    "palette": {
      "background": "#f7f0e5",
      "surface": "#ffffff",
      "ink": "#493727",
      "accent": "#9a6c3f",
      "hero": "#e8d5bc"
    },
    "status": "implemented"
  },
  {
    "id": "food-fresh-bites",
    "name": "Fresh Bites",
    "industry": "Food & Beverage",
    "description": "Produce-led category tiles, healthy picks and fresh assortment grid.",
    "layout": "catalog",
    "palette": {
      "background": "#f5f9f2",
      "surface": "#ffffff",
      "ink": "#26392b",
      "accent": "#4d8a52",
      "hero": "#dcebd9"
    },
    "status": "implemented"
  },
  {
    "id": "food-bakery-delight",
    "name": "Bakery Delight",
    "industry": "Food & Beverage",
    "description": "Seasonal bakery feature, artisan storytelling and treat collections.",
    "layout": "campaign",
    "palette": {
      "background": "#fff7f0",
      "surface": "#ffffff",
      "ink": "#47291e",
      "accent": "#bc6745",
      "hero": "#f2ddce"
    },
    "status": "implemented"
  },
  {
    "id": "food-express",
    "name": "Food Express",
    "industry": "Food & Beverage",
    "description": "Fast order-first layout, popular meals, deals and compact product cards.",
    "layout": "quick",
    "palette": {
      "background": "#fff8ed",
      "surface": "#ffffff",
      "ink": "#33271e",
      "accent": "#d66b2b",
      "hero": "#f7dfc5"
    },
    "status": "implemented"
  },
  {
    "id": "education-academy-pro",
    "name": "Academy Pro",
    "industry": "Education & Training",
    "description": "Professional qualification hero, course pathways and programme cards.",
    "layout": "courses",
    "palette": {
      "background": "#f3f6fb",
      "surface": "#ffffff",
      "ink": "#1e2c42",
      "accent": "#3e6aa8",
      "hero": "#dce7f6"
    },
    "status": "implemented"
  },
  {
    "id": "education-drive-school",
    "name": "Drive School",
    "industry": "Education & Training",
    "description": "Lesson packages, learner licence services, clear enquiry/action panels.",
    "layout": "courses",
    "palette": {
      "background": "#f7f9fb",
      "surface": "#ffffff",
      "ink": "#172c3d",
      "accent": "#e2ad36",
      "hero": "#e2edf3"
    },
    "status": "implemented"
  },
  {
    "id": "education-elearn",
    "name": "eLearn",
    "industry": "Education & Training",
    "description": "Digital course catalogue, course outcomes, format and enrolment cards.",
    "layout": "catalog",
    "palette": {
      "background": "#f7f8fc",
      "surface": "#ffffff",
      "ink": "#202d4a",
      "accent": "#5c70c8",
      "hero": "#e4e9f8"
    },
    "status": "implemented"
  },
  {
    "id": "education-campus-edge",
    "name": "Campus Edge",
    "industry": "Education & Training",
    "description": "Youthful course discovery, campus feature blocks and colourful category navigation.",
    "layout": "feature",
    "palette": {
      "background": "#f7f3fb",
      "surface": "#ffffff",
      "ink": "#302441",
      "accent": "#8c63ba",
      "hero": "#e8ddf4"
    },
    "status": "implemented"
  },
  {
    "id": "education-masterclass",
    "name": "MasterClass",
    "industry": "Education & Training",
    "description": "Premium training editorial, instructor credibility and programme detail.",
    "layout": "editorial",
    "palette": {
      "background": "#171923",
      "surface": "#252735",
      "ink": "#f5f2fb",
      "accent": "#b49ae5",
      "hero": "#39384b"
    },
    "status": "implemented"
  },
  {
    "id": "retail-marketpro",
    "name": "MarketPro",
    "industry": "General Retail",
    "description": "Technology category navigation, specification highlights and compare-friendly cards.",
    "layout": "catalog",
    "palette": {
      "background": "#f4f7fa",
      "surface": "#ffffff",
      "ink": "#1c2c3c",
      "accent": "#2479b9",
      "hero": "#dceaf5"
    },
    "status": "implemented"
  },
  {
    "id": "retail-primestore",
    "name": "PrimeStore",
    "industry": "General Retail",
    "description": "Room-set hero, furniture collections, styled home inspiration and large product visuals.",
    "layout": "story",
    "palette": {
      "background": "#f6f2ec",
      "surface": "#ffffff",
      "ink": "#352c24",
      "accent": "#9c7652",
      "hero": "#e7d9c8"
    },
    "status": "implemented"
  },
  {
    "id": "retail-megamart",
    "name": "MegaMart",
    "industry": "General Retail",
    "description": "Deal strip, popular departments, bestsellers and high-volume catalogue grid.",
    "layout": "quick",
    "palette": {
      "background": "#fff8f2",
      "surface": "#ffffff",
      "ink": "#38261b",
      "accent": "#cf4b28",
      "hero": "#f3d8c8"
    },
    "status": "implemented"
  },
  {
    "id": "retail-essentials",
    "name": "Essentials",
    "industry": "General Retail",
    "description": "Practical category-first discovery, compact cards and everyday essentials.",
    "layout": "catalog",
    "palette": {
      "background": "#f7f7f3",
      "surface": "#ffffff",
      "ink": "#2a302b",
      "accent": "#6d846e",
      "hero": "#e4e8df"
    },
    "status": "implemented"
  },
  {
    "id": "retail-classic-store",
    "name": "Classic Store",
    "industry": "General Retail",
    "description": "Flexible premium multi-category layout with featured departments and editorial hero.",
    "layout": "feature",
    "palette": {
      "background": "#f8f5ef",
      "surface": "#ffffff",
      "ink": "#302a22",
      "accent": "#a96f42",
      "hero": "#eee3d5"
    },
    "status": "implemented"
  }
];
export const IMPLEMENTED_THEME_IDS = new Set(IMPLEMENTED_STOREFRONT_THEMES.map(theme=>theme.id));
export function getImplementedStorefrontTheme(id:string){return IMPLEMENTED_STOREFRONT_THEMES.find(theme=>theme.id===id) ?? null;}
