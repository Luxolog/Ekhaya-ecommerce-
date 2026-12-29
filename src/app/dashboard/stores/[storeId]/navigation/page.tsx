import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NavigationEditor from "./navigation-editor";
import { STORE_THEMES } from "@/lib/store-themes";

function getTemplateMenu(theme: (typeof STORE_THEMES)[number] | undefined) {
  if (theme?.menu?.length) return theme.menu;
  return ["Home", "Shop", "Collections", "About", "Contact"];
}

