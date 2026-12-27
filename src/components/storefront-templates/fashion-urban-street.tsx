"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-drop"><header><b>DROP / CULTURE</b><nav>DROPS · LOOKBOOK · SHOP</nav></header><section className="tpl-drop-hero">{p.heroImage}<div><em>LIMITED / LATEST</em><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>Shop the drop ↗</a></div></section><section className="tpl-drop-rail">{p.collections}</section><h2>JUST DROPPED</h2>{p.products}</div>;}
