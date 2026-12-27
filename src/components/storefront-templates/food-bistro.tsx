"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-menu"><header><b>{p.store.name}</b><nav>MENU / OUR STORY / ORDER</nav></header><section className="tpl-menu-hero"><h1>{p.headline}</h1><p>{p.intro}</p>{p.heroImage}</section><nav className="tpl-menu-cats">Breakfast · Lunch · Dinner · Drinks · Specials</nav><h2>Today's menu</h2>{p.collections}<section>{p.products}</section></div>;}
