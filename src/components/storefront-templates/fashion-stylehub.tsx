"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-trend"><header><b>STYLEHUB</b><nav>TRENDING / NEW / SAVED / SALE</nav></header><section className="tpl-trend-hero"><div><em>WHAT'S HOT RIGHT NOW</em><h1>{p.headline}</h1><p>{p.intro}</p></div>{p.heroImage}</section><nav className="tpl-trend-tabs">Trending now · Most saved · New arrivals · Sale</nav>{p.collections}<h2>Trending this week</h2>{p.products}</div>;}
