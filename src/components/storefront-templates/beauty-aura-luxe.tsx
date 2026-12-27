"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-luxury"><header><span>✦ {p.store.name}</span><small>THE SIGNATURE EDIT</small></header><section className="tpl-luxury-hero"><div><em>{p.eyebrow}</em><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>Discover the collection ↗</a></div><figure>{p.heroImage}</figure></section><section className="tpl-luxury-edits">{p.collections}</section><section className="tpl-products">{p.products}</section></div>;}
