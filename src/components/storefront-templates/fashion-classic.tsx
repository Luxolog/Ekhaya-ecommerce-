"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-editorial"><header><span>{p.store.name}</span><nav>COLLECTIONS · JOURNAL · SHOP</nav></header><section className="tpl-editorial-hero"><em>THE CONSIDERED WARDROBE</em><h1>{p.headline}</h1><p>{p.intro}</p>{p.heroImage}<a href={p.collectionUrl}>Explore the collection</a></section><section className="tpl-editorial-chapters">{p.collections}</section><section>{p.products}</section></div>;}
