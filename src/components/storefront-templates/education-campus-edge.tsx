"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-campus"><header><b>CAMPUS / FUTURE</b><nav>FACULTIES · CAMPUS LIFE · ADMISSIONS · EVENTS</nav></header><section className="tpl-campus-hero">{p.heroImage}<div><em>YOUR CAMPUS, YOUR FUTURE</em><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>Explore campus</a></div></section><nav className="tpl-campus-quick">Admissions · Student support · Campus events · Careers</nav>{p.collections}<h2>Find your programme</h2>{p.products}</div>;}
