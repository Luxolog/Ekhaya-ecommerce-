"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-campaign"><header><span>{p.store.name}</span><nav>NEW SEASON · EDITORIAL · SHOP</nav></header><section className="tpl-campaign-hero"><div><em>THE NEW EDIT</em><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>Shop the campaign →</a></div>{p.heroImage}</section><section className="tpl-campaign-feature">{p.products}</section><section>{p.collections}</section></div>;}
