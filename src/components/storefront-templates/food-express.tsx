"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-quick"><header><b>EXPRESS ORDER</b><nav>POPULAR · COMBOS · DEALS · REORDER</nav></header><section className="tpl-quick-hero"><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>Start quick order →</a></section><h2>Popular picks — order in a tap</h2>{p.products}<section className="tpl-quick-categories">{p.collections}</section></div>;}
