/**
 * Ekhaya Digital — rebuilt storefront theme engine (staging)
 *
 * New registry-based architecture. Keep merchant data, routes and platform
 * services outside this layer. Theme definitions are validated at startup and
 * rendered by dedicated layouts; theme IDs are never duplicated in object
 * literals.
 */
export type StorefrontVertical =
  | "fragrance"
  | "driving-school"
  | "retail"
  | "beauty"
  | "fashion"
  | "food"
  | "home"
  | "technology"
  | "education"
  | "property"
  | "services";

export type ThemeLayout =
  | "editorial-commerce"
  | "academy-enrolment"
  | "department-market";

export type ThemeDefinition = {
  id: string;
  name: string;
  vertical: StorefrontVertical;
  layout: ThemeLayout;
  palette: {
    background: string;
    surface: string;
    text: string;
    muted: string;
    accent: string;
    accentText: string;
  };
  navigation: string[];
  sections: Array<
    | "announcement"
    | "hero"
    | "trust"
    | "collections"
    | "featured-products"
    | "story"
    | "testimonials"
    | "faq"
    | "contact"
  >;
};

const definitions: ThemeDefinition[] = [
  {
    id: "staging-fragrance-editorial",
    name: "Fragrance Editorial",
    vertical: "fragrance",
    layout: "editorial-commerce",
    palette: {
      background: "#f6f1e9",
      surface: "#fffdf9",
      text: "#201b18",
      muted: "#756b62",
      accent: "#8a5a32",
      accentText: "#ffffff",
    },
    navigation: ["Shop fragrances", "Collections", "Our story", "Contact"],
    sections: ["announcement", "hero", "trust", "collections", "featured-products", "story", "testimonials", "contact"],
  },
  {
    id: "staging-driving-academy",
    name: "Driving Academy",
    vertical: "driving-school",
    layout: "academy-enrolment",
    palette: {
      background: "#f4f7fa",
      surface: "#ffffff",
      text: "#10253d",
      muted: "#5b6d7f",
      accent: "#1463a5",
      accentText: "#ffffff",
    },
    navigation: ["Courses", "Learner licence", "Driving lessons", "How to enrol", "Contact"],
    sections: ["announcement", "hero", "trust", "collections", "featured-products", "story", "faq", "contact"],
  },
  {
    id: "staging-retail-department",
    name: "Department Market",
    vertical: "retail",
    layout: "department-market",
    palette: {
      background: "#f5f5f2",
      surface: "#ffffff",
      text: "#20231f",
      muted: "#687067",
      accent: "#3f6b45",
      accentText: "#ffffff",
    },
    navigation: ["Departments", "Offers", "Popular products", "Delivery", "Contact"],
    sections: ["announcement", "hero", "collections", "featured-products", "trust", "testimonials", "contact"],
  },
];

function validateTheme(theme: ThemeDefinition): void {
  if (!theme.id.trim() || !theme.name.trim()) throw new Error("Theme id and name are required.");
  if (!theme.navigation.length) throw new Error(`Theme ${theme.id} needs navigation.`);
  if (!theme.sections.includes("hero")) throw new Error(`Theme ${theme.id} needs a hero section.`);
  for (const color of Object.values(theme.palette)) {
    if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error(`Invalid palette color in ${theme.id}: ${color}`);
  }
}

const registry = new Map<string, ThemeDefinition>();
for (const theme of definitions) {
  validateTheme(theme);
  if (registry.has(theme.id)) throw new Error(`Duplicate theme id: ${theme.id}`);
  registry.set(theme.id, theme);
}

export function getThemeDefinition(id: string | null | undefined): ThemeDefinition | undefined {
  return id ? registry.get(id) : undefined;
}

export function listThemeDefinitions(): ThemeDefinition[] {
  return [...registry.values()];
}
