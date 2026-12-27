"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-performance"><header><b>ACTIVE / PERFORMANCE</b><nav>TRAIN · RUN · OUTDOOR · GEAR</nav></header><section className="tpl-performance-hero">{p.heroImage}<div><em>BUILT TO MOVE</em><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>Find your gear →</a></div></section><section className="tpl-performance-disciplines">{p.collections}</section><h2>Performance picks</h2>{p.products}</div>;}
