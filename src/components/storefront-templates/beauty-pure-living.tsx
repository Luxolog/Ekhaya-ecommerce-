"use client";
import type { ReactNode } from "react";
export type TemplateProps={store:{name?:string|null};headline:string;intro:string;eyebrow:string;collectionUrl:string;heroImage:ReactNode;collections:ReactNode;products:ReactNode};
export default function Template(p:TemplateProps){return <div className="tpl-room"><header><h1>{p.store.name}</h1><nav>ROOMS / SCENT / INSPIRATION</nav></header><section className="tpl-room-hero"><h1>{p.headline}</h1><p>{p.intro}</p>{p.heroImage}</section><h2>Find your feeling, room by room</h2><section className="tpl-room-tiles">{p.collections}</section><aside>Calm spaces · Thoughtful details · Everyday rituals</aside>{p.products}</div>;}
