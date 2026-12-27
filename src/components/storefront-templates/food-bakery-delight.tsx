"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-bakery"><header>{p.store.name}<nav>BAKES / CAKES / SEASONAL / ORDER</nav></header><section className="tpl-bakery-hero">{p.heroImage}<div><em>BAKED TODAY</em><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>Order today's bakes</a></div></section><section className="tpl-bakery-special">{p.collections}</section><h2>Fresh from the oven</h2>{p.products}</div>;}
