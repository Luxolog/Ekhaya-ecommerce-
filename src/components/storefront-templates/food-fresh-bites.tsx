"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-fresh"><header><b>FRESH / DAILY</b><nav>PRODUCE · PANTRY · OFFERS · BASKET</nav></header><section className="tpl-fresh-hero"><div><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>Shop fresh today</a></div>{p.heroImage}</section><nav className="tpl-fresh-cats">Fruit & Veg · Pantry · Dairy · Bakery · Meal ideas</nav>{p.collections}<h2>Fresh picks</h2>{p.products}</div>;}
