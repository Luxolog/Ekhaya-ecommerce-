import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NavigationEditor from "./navigation-editor";
import { STORE_THEMES } from "@/lib/store-themes";
import { getThemeRecipe, themeNavigation } from "@/components/theme-homepage-renderer";

function getTemplateMenu(theme: (typeof STORE_THEMES)[number] | undefined) {
  if (theme?.menu?.length) return theme.menu;
  const recipe = theme ? getThemeRecipe(theme.id) : null;
  const journeyItems = recipe ? themeNavigation[recipe.journey] : null;
  if (journeyItems?.length) return journeyItems.map((label, index) => ({
    label,
    type: index === 0 ? "home" as const : label.toLowerCase() === "bag" || label.toLowerCase() === "basket" || label.toLowerCase() === "cart" ? "page" as const : "collections" as const,
    value: index === 0 ? "/" : label.toLowerCase() === "bag" || label.toLowerCase() === "basket" || label.toLowerCase() === "cart" ? "cart" : "/collections"
  }));
  return [{ label: "Home", type: "home" as const, value: "/" }, { label: "Collections", type: "collections" as const, value: "/collections" }, { label: "Contact", type: "page" as const, value: "pages/contact" }];
}

