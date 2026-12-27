"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-minimal"><header>{p.store.name}<nav>SHOP / ESSENTIALS / BAG</nav></header><section className="tpl-minimal-hero"><div><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>Shop the capsule</a></div>{p.heroImage}</section><h2>Fewer things. Better choices.</h2>{p.collections}<section className="tpl-minimal-products">{p.products}</section></div>;}
