"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-botanical"><section className="tpl-botanical-hero"><figure>{p.heroImage}</figure><div><em>ROOTED IN NATURE</em><h1>{p.headline}</h1><p>{p.intro}</p><a href={p.collectionUrl}>Explore rituals</a></div></section><nav className="tpl-rituals"><a>Skin</a><a>Body</a><a>Wellness</a><a>Ingredients</a></nav><section className="tpl-story"><h2>Nature, thoughtfully chosen</h2>{p.collections}</section>{p.products}</div>;}
