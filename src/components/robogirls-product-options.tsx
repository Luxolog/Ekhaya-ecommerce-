"use client";

import { useState } from "react";
import AddToCartButton from "@/app/s/[slug]/products/[productSlug]/add-to-cart-button";
import { useState } from "react";

const ages = ["4–5 years","5–6 years","6–7 years","7–8 years","8–9 years","9–10 years","10–11 years","11–12 years","12–13 years","13–14 years"];
const fits = [{id:"regular",name:"Regular Fit",note:"Classic & comfortable"},{id:"comfort",name:"Comfort Fit",note:"Roomier & relaxed"}];
const colours = [
  {id:"pink",name:"Pink",hex:"#ef8bbd"},
  {id:"purple",name:"Purple",hex:"#9c77dc"},
  {id:"yellow",name:"Yellow",hex:"#f6d846"},
  {id:"white",name:"White",hex:"#ffffff"},
  {id:"black",name:"Black",hex:"#26232b"},
];
type Product={id:string;slug:string;name:string;price:number;imageUrl?:string};
export type RoboGirlsMeasurements = {label:string;value:string}[];

export default function RoboGirlsProductOptions({storeSlug,product,measurements=[]}:{storeSlug:string;product:Product;measurements?:RoboGirlsMeasurements}) {
  const [age,setAge]=useState("");
  const [ageError,setAgeError]=useState(false);
  const [fit,setFit]=useState("regular");
  const [colour,setColour]=useState("purple");
  const selectedFit=fits.find(value=>value.id===fit)?.name ?? "Regular Fit";
  const selectedColour=colours.find(value=>value.id===colour)?.name ?? "Purple";
  const option=[age,selectedFit,selectedColour].join(" / ");
  function addToCart(){if(!age){setAgeError(true);return;}setAgeError(false);document.getElementById("robogirls-add-cart")?.click();}
  return <div className="robogirls-options">
    <section className="robogirls-option-section">
      <h3><span className="robogirls-option-icon">♡</span> Choose her age</h3>
      <div className="robogirls-age-grid">{ages.map(value=><button type="button" key={value} className={age===value?"selected":""} onClick={()=>{setAge(value);setAgeError(false)}} aria-pressed={age===value}>{value}</button>)}</div>
    </section>
    <section className="robogirls-option-section">
      <h3><span className="robogirls-option-icon">♧</span> Find her fit</h3>
      <div className="robogirls-fit-grid">{fits.map(value=><button type="button" key={value.id} className={fit===value.id?"selected":""} onClick={()=>setFit(value.id)} aria-pressed={fit===value.id}><strong>{value.name}</strong><small>{value.note}</small></button>)}</div>
    </section>
    <section className="robogirls-option-section">
      <h3><span className="robogirls-option-icon">✿</span> Pick her colour</h3>
      <div className="robogirls-colour-grid">{colours.map(value=><button type="button" key={value.id} className={colour===value.id?"selected":""} onClick={()=>setColour(value.id)} aria-pressed={colour===value.id}><span style={{background:value.hex}}/><strong>{value.name}</strong></button>)}</div>
    </section>
    {measurements.length>0?<section className="robogirls-measurements"><div><span className="robogirls-option-icon">↔</span><div><h3>Size & measurements</h3><p>Product measurements to help you choose with confidence.</p></div></div><dl>{measurements.map(item=><div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl></section>:null}
    {ageError?<p role="alert" className="robogirls-age-error">Please choose her age before adding to your bag.</p>:null}\n    <p className="robogirls-selection-summary">Your selection: {age||"Choose age"} · {selectedFit} · {selectedColour}</p>
    <div onClick={addToCart}><div id="robogirls-add-cart"><AddToCartButton storeSlug={storeSlug} product={{...product,selectedOption:option}}/></div></div>
  </div>;
}
