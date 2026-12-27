"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-curated"><aside>THE HOUSE EDIT<br/>01 — SIGNATURE</aside><section className="tpl-curated-hero"><div><em>CURATED FOR YOU</em><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>View the edit</a></div>{p.heroImage}</section><section className="tpl-curated-collections">{p.collections}</section><section>{p.products}</section></div>;}
