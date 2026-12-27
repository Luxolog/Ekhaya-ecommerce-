"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-storyshop"><section className="tpl-storyshop-hero"><div><em>MADE WITH CARE</em><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>Explore our craft</a></div>{p.heroImage}</section><section className="tpl-storyshop-story"><h2>Our story, in every detail</h2><p>Thoughtful sourcing. Signature quality. Made for your everyday ritual.</p></section>{p.collections}<h2>From our counter</h2>{p.products}</div>;}
