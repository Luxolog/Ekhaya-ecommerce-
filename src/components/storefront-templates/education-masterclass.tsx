"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-expert"><header><b>MASTERCLASS / EXPERTISE</b><nav>EXPERTS · PROGRAMMES · OUTCOMES · INSIGHTS</nav></header><section className="tpl-expert-hero"><div><em>LEARN FROM THE BEST</em><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>Explore masterclasses</a></div>{p.heroImage}</section><section className="tpl-expert-proof">Expert faculty · Practical outcomes · Premium learning</section>{p.collections}<h2>Featured masterclasses</h2>{p.products}</div>;}
