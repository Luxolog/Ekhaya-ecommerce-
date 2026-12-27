"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-courses"><header><b>{p.store.name} / ACADEMY</b><nav>PROGRAMMES · QUALIFICATIONS · CAREERS · APPLY</nav></header><section className="tpl-courses-hero"><div><em>LEARN / QUALIFY / ADVANCE</em><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>Explore programmes</a></div><aside>Expert-led<br/>Clear pathways<br/>Career-focused</aside></section><section className="tpl-courses-paths">{p.collections}</section><h2>Featured programmes</h2>{p.products}</div>;}
