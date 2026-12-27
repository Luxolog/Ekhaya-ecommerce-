"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-learning"><header>{p.store.name}<nav>LEARNING PATHS · COURSES · SKILLS · CERTIFICATES</nav></header><section className="tpl-learning-hero"><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>Find your learning path</a>{p.heroImage}</section><section className="tpl-learning-paths">{p.collections}</section><h2>Popular courses</h2>{p.products}</div>;}
