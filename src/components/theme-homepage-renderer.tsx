import Link from "next/link";
import { BeautyNoirTemplate, PinkEleganceTemplate, CrownPrestigeTemplate, GlossStudioTemplate, AfroChicBeautyTemplate, VioletMuseTemplate, OceanSerenityTemplate, BeautyPopTemplate, LuxeAvenueTemplate, AfricanHeritageTemplate } from "@/components/storefront-templates/25-standalone-templates";

import { ScentNoirTemplate, OudRoyaleTemplate, FloralEssenceTemplate, FreshAuraTemplate, AfricanOriginsTemplate, GoldenElixirTemplate, VelvetRoseTemplate, BotanicalMistTemplate, SignatureCollectionTemplate, FragranceMarketplaceTemplate } from "@/components/storefront-templates/25-standalone-templates";

import { ProductCard } from "@/components/storefront";
import type { ReactNode } from "react";
import type { PublicProduct, PublicStore } from "@/lib/storefront";
import { AuraLuxeTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { BotanicTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { GlamourTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { PureLivingTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { ModernBoutiqueTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { UrbanStreetTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { ClassicFashionTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { StyleHubTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { MinimalWardrobeTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { SportActiveTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { BistroTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { CafeCraftTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { FreshBitesTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { BakeryDelightTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { FoodExpressTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { AcademyProTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { DriveSchoolTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { ELearnTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { CampusEdgeTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { MasterclassTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { MarketProTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { PrimeStoreTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { MegaMartTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { EssentialsTemplate } from "@/components/storefront-templates/25-standalone-templates";
import { ClassicStoreTemplate } from "@/components/storefront-templates/25-standalone-templates";

type Collection={id:string;slug?:string|null;name?:string|null;description?:string|null};
type Props={store:PublicStore;products:PublicProduct[];collections:Collection[];imageByProduct:Map<string,string>;heroImageUrl?:string;design:Record<string,unknown>};
export type Recipe={mode:string;eyebrow:string;headline:string;intro:string;collections:string;products:string;journey:"luxury"|"botanical"|"campaign"|"room"|"boutique"|"drop"|"classic"|"trend"|"capsule"|"sport"|"menu"|"craft"|"fresh"|"bakery"|"quick"|"pathway"|"driving"|"elearn"|"campus"|"masterclass"|"tech"|"interior"|"deals"|"essential"|"departments";};
const R:Record<string,Recipe>={
"beauty-aura-luxe":{mode:"luxury-editorial",eyebrow:"THE SIGNATURE SCENT EDIT",headline:"A ritual, refined.",intro:"Discover signature fragrances and considered essentials.",collections:"The fragrance wardrobe",products:"Signature creations",journey:"luxury"},
"beauty-botanic":{mode:"botanical-story",eyebrow:"ROOTED IN NATURE",headline:"Care, grown beautifully.",intro:"Explore ingredient-led favourites, gentle rituals and botanical collections.",collections:"Explore by ritual",products:"Naturally considered",journey:"botanical"},
"beauty-glamour":{mode:"campaign",eyebrow:"THE NEW BEAUTY CAMPAIGN",headline:"Your moment. Your glow.",intro:"Meet the edit, discover new arrivals and shop the looks everyone is talking about.",collections:"The campaign edits",products:"New & noteworthy",journey:"campaign"},
"beauty-pure-living":{mode:"room-discovery",eyebrow:"SCENT FOR EVERY SPACE",headline:"Make room for calm.",intro:"Find a fragrance for every room, mood and moment at home.",collections:"Discover by room",products:"Quiet everyday favourites",journey:"room"},
"beauty-modern-boutique":{mode:"curated-boutique",eyebrow:"A SMALL, CONSIDERED COLLECTION",headline:"Less, but exceptional.",intro:"Shop a curated selection of signature pieces, chosen to make an impression.",collections:"The boutique edit",products:"Our signature pieces",journey:"boutique"},
"fashion-urban-street":{mode:"streetwear-drop",eyebrow:"DROP CULTURE / NEW SEASON",headline:"Make your own rules.",intro:"Fresh drops, bold essentials and street-ready pieces. Get in before they're gone.",collections:"Shop the drops",products:"Latest drop",journey:"drop"},
"fashion-classic":{mode:"classic-editorial",eyebrow:"THE TIMELESS WARDROBE",headline:"Elegance, without effort.",intro:"Thoughtful pieces, enduring silhouettes and a wardrobe built to last.",collections:"The wardrobe chapters",products:"Considered classics",journey:"classic"},
"fashion-stylehub":{mode:"trend-discovery",eyebrow:"TRENDING NOW",headline:"Find your next look.",intro:"Shop what's new, what's trending and the styles worth saving.",collections:"Shop by trend",products:"Trending this week",journey:"trend"},
"fashion-minimal-wardrobe":{mode:"minimal-capsule",eyebrow:"FEWER PIECES. BETTER STYLE.",headline:"Your everyday uniform.",intro:"A clean edit of versatile staples. Easy to browse, easy to wear.",collections:"Shop the essentials",products:"The capsule collection",journey:"capsule"},
"fashion-sport-active":{mode:"performance",eyebrow:"BUILT TO MOVE",headline:"Find your next gear.",intro:"Performance essentials for training, running and everyday movement.",collections:"Choose your discipline",products:"Performance picks",journey:"sport"},
"food-bistro":{mode:"restaurant-menu",eyebrow:"MADE FRESH / SERVED WITH CARE",headline:"Good food. Great moments.",intro:"Browse the menu, discover house favourites and order what you're craving.",collections:"Browse the menu",products:"House favourites",journey:"menu"},
"food-cafe-craft":{mode:"artisan-story",eyebrow:"SMALL BATCH / SLOW MOMENTS",headline:"A better daily brew.",intro:"Discover artisan blends, thoughtful brewing essentials and the story behind every cup.",collections:"Explore the craft",products:"Our coffee counter",journey:"craft"},
"food-fresh-bites":{mode:"fresh-category",eyebrow:"FRESH PICKS FOR EVERY DAY",headline:"Good choices, made easy.",intro:"Shop fresh favourites by category with a simple, practical grocery experience.",collections:"Shop fresh categories",products:"Fresh today",journey:"fresh"},
"food-bakery-delight":{mode:"bakery-campaign",eyebrow:"BAKED TODAY / SHARED WITH LOVE",headline:"A little sweetness goes far.",intro:"Seasonal bakes, signature treats and fresh favourites for every occasion.",collections:"From the bakery",products:"Fresh from the oven",journey:"bakery"},
"food-express":{mode:"quick-order",eyebrow:"ORDER QUICK / EAT HAPPY",headline:"Your favourites, faster.",intro:"Popular picks, great-value combos and a quick route to your next order.",collections:"Quick picks",products:"Popular right now",journey:"quick"},
"education-academy-pro":{mode:"qualification-pathways",eyebrow:"LEARN / QUALIFY / ADVANCE",headline:"Build your next chapter.",intro:"Explore professional programmes, recognised qualifications and clear learning pathways.",collections:"Explore programmes",products:"Featured courses",journey:"pathway"},
"education-drive-school":{mode:"driving-enrolment",eyebrow:"LEARNER SUPPORT & DRIVING LESSONS",headline:"Confidence starts on the road.",intro:"Find learner licence support, lesson packages and the right next step in your driving journey.",collections:"Choose your journey",products:"Driving packages & resources",journey:"driving"},
"education-elearn":{mode:"digital-learning",eyebrow:"LEARN AT YOUR OWN PACE",headline:"Skills for what's next.",intro:"Browse digital courses, learning paths and practical skills you can build from anywhere.",collections:"Learning paths",products:"Popular online courses",journey:"elearn"},
"education-campus-edge":{mode:"campus-discovery",eyebrow:"YOUR CAMPUS / YOUR FUTURE",headline:"Find your next opportunity.",intro:"Discover student-focused programmes, learning communities and new skills.",collections:"Explore campus",products:"Programmes to explore",journey:"campus"},
"education-masterclass":{mode:"premium-expertise",eyebrow:"EXECUTIVE LEARNING / EXPERT GUIDANCE",headline:"Expertise, elevated.",intro:"Explore premium training, advisory programmes and professional development.",collections:"Our areas of expertise",products:"Featured masterclasses",journey:"masterclass"},
"retail-marketpro":{mode:"tech-spec-discovery",eyebrow:"SMARTER TECH SHOPPING",headline:"Compare. Choose. Upgrade.",intro:"Explore technology, discover key features and find the right gear for your setup.",collections:"Browse technology",products:"Tech worth a closer look",journey:"tech"},
"retail-primestore":{mode:"interior-story",eyebrow:"DESIGN YOUR EVERYDAY",headline:"A home with a point of view.",intro:"Furniture, homeware and considered pieces to make every room feel like yours.",collections:"Shop by space",products:"Styled for your home",journey:"interior"},
"retail-megamart":{mode:"deal-led-retail",eyebrow:"BIG VALUE / DAILY DEALS",headline:"More choice. More value.",intro:"Discover popular departments, special offers and everyday deals in one place.",collections:"Shop top departments",products:"Deals & bestsellers",journey:"deals"},
"retail-essentials":{mode:"practical-catalogue",eyebrow:"THE EVERYDAY SHOP",headline:"Useful things, made simple.",intro:"Find household essentials and everyday favourites with practical, clear shopping.",collections:"Shop essentials by category",products:"Everyday favourites",journey:"essential"},
"retail-classic-store":{mode:"balanced-departments",eyebrow:"THE STORE, THOUGHTFULLY CURATED",headline:"A little of everything. A lot to love.",intro:"Explore a balanced edit of useful finds, standout products and everyday favourites.",collections:"Explore departments",products:"Featured across the store",journey:"departments"},"scent-noir":{mode:"noir-fragrance",eyebrow:"SCENT, IN ITS MOST ELEGANT FORM",headline:"A signature in the dark.",intro:"Discover refined fragrance, deep notes and an elegant private collection.",collections:"The fragrance wardrobe",products:"Private signatures",journey:"luxury"},
"oud-royale":{mode:"oud-royale",eyebrow:"OUD / AMBER / RITUAL",headline:"Depth. Warmth. Presence.",intro:"Explore rich oud, amber and distinctive oriental fragrance blends.",collections:"Discover by note",products:"Notes of distinction",journey:"luxury"},
"floral-essence":{mode:"floral-garden",eyebrow:"INSPIRED BY THE BEAUTY OF BLOOM",headline:"A garden in every bottle.",intro:"Discover floral signatures, delicate petals and luminous fragrance.",collections:"Explore the garden",products:"Petal-soft favourites",journey:"botanical"},
"fresh-aura":{mode:"fresh-aura",eyebrow:"CLEAN / LIGHT / EVERYDAY",headline:"Your fresh start.",intro:"Find crisp, clean and uplifting scents for every day.",collections:"Find your freshness",products:"Clean signature scents",journey:"room"},
"african-origins":{mode:"african-origins",eyebrow:"ROOTED IN PLACE. MADE TO TRAVEL.",headline:"Origin, beautifully expressed.",intro:"A fragrance house inspired by heritage, botanical stories and modern craft.",collections:"Explore our story",products:"Signature creations",journey:"classic"},
"golden-elixir":{mode:"golden-elixir",eyebrow:"THE GOLDEN EDIT",headline:"A touch of golden luxury.",intro:"Discover rich, luminous fragrance and gift-worthy signature blends.",collections:"Collections of distinction",products:"Golden signatures",journey:"boutique"},
"velvet-rose":{mode:"velvet-rose",eyebrow:"SOFTNESS WITH A SIGNATURE",headline:"Romance in every note.",intro:"Explore warm, elegant and romantic fragrance profiles.",collections:"Romantic discoveries",products:"Velvet favourites",journey:"campaign"},
"botanical-mist":{mode:"botanical-mist",eyebrow:"PLANT INSPIRED / EVERYDAY WELLBEING",headline:"A lighter kind of fragrance.",intro:"Discover botanical notes, gentle aromas and fresh everyday rituals.",collections:"Shop by botanical",products:"Natural fragrance picks",journey:"botanical"},
"signature-collection":{mode:"signature-collection",eyebrow:"THE HOUSE SIGNATURE",headline:"Made unmistakably yours.",intro:"Explore the house signatures, distinctive blends and carefully curated fragrance.",collections:"Made for your moment",products:"Our signature range",journey:"luxury"},
"fragrance-marketplace":{mode:"fragrance-marketplace",eyebrow:"FIND YOUR SCENT",headline:"Your next fragrance awaits.",intro:"Browse fragrance by profile, occasion and collection. Find a scent that feels like you.",collections:"Shop fragrance by category",products:"Popular fragrance finds",journey:"trend"},"beauty-noir":{mode:"beauty-noir",eyebrow:"BEAUTY NOIR / SIGNATURE COSMETICS",headline:"Beauty, after dark.",intro:"Explore bold cosmetics, premium beauty essentials and a dramatic signature edit.",collections:"The beauty edit",products:"Noir favourites",journey:"luxury"},
"pink-elegance":{mode:"pink-elegance",eyebrow:"SOFT BEAUTY / FEMININE DETAILS",headline:"A little more lovely.",intro:"Discover elegant beauty essentials, soft color and boutique favourites.",collections:"Explore elegance",products:"Pink edit favourites",journey:"campaign"},
"crown-prestige":{mode:"crown-prestige",eyebrow:"CROWN PRESTIGE / HAIR & BEAUTY",headline:"Your crown. Your signature.",intro:"Premium hair, extensions and beauty essentials chosen to make every look feel exceptional.",collections:"Shop your look",products:"Prestige favourites",journey:"boutique"},
"gloss-studio":{mode:"gloss-studio",eyebrow:"COLOR / GLOSS / YOUR STYLE",headline:"Color outside the lines.",intro:"Explore nail colors, polish trends and playful beauty essentials.",collections:"Shop by shade",products:"Gloss studio picks",journey:"trend"},
"afro-chic-beauty":{mode:"afro-chic-beauty",eyebrow:"ROOTED IN BEAUTY / MADE FOR YOU",headline:"Beauty with a story.",intro:"Discover contemporary beauty inspired by heritage, natural textures and self-expression.",collections:"Explore your ritual",products:"Afro chic signatures",journey:"botanical"},
"violet-muse":{mode:"violet-muse",eyebrow:"A MODERN BEAUTY MUSE",headline:"Find your softer side.",intro:"Explore modern beauty essentials in a fresh, expressive and graceful edit.",collections:"The violet edit",products:"Muse favourites",journey:"campaign"},
"ocean-serenity":{mode:"ocean-serenity",eyebrow:"SPA / CALM / EVERYDAY WELLNESS",headline:"Make space for calm.",intro:"Discover spa-inspired care, wellness essentials and soothing everyday rituals.",collections:"Explore wellness",products:"Serenity favourites",journey:"room"},
"beauty-pop":{mode:"beauty-pop",eyebrow:"COLORFUL / FUN / FEEL-GOOD BEAUTY",headline:"Your beauty. Your pop.",intro:"Shop playful cosmetics, colorful favorites and fresh beauty trends.",collections:"Shop the pop edit",products:"Trending beauty picks",journey:"trend"},
"luxe-avenue":{mode:"luxe-avenue",eyebrow:"RUNWAY / DESIGNER / LUXE",headline:"Walk your own runway.",intro:"Discover designer-inspired fashion, considered silhouettes and a luxury wardrobe edit.",collections:"The designer edit",products:"Luxe Avenue signatures",journey:"classic"},
"african-heritage":{mode:"african-heritage",eyebrow:"CONTEMPORARY AFRICAN STYLE",headline:"Heritage, worn forward.",intro:"Explore modern fashion with a story—bold design, rich textures and expressive collections.",collections:"Explore heritage styles",products:"African heritage edit",journey:"classic"},,
};
export const themeNavigation:Record<Recipe["journey"],string[]>={luxury:["Home","Fragrance","Collections","New In","Discovery","Bag"],botanical:["Rituals","Ingredients","Skin","Body","Wellness","Bag"],campaign:["Campaign","New Season","Women","Men","Editorial","Bag"],room:["Rooms","Living","Bedroom","Bath","Styling","Bag"],boutique:["The Edit","Designers","Collections","Journal","Our Story","Bag"],drop:["Drops","Shop","Streetwear","Lookbook","Community","Bag"],classic:["New Arrivals","Wardrobe","Collections","Journal","About","Bag"],trend:["Trending","Looks","New In","Saved Styles","Sale","Bag"],capsule:["Capsule","Essentials","Tops","Bottoms","Layers","Bag"],sport:["Training","Running","Outdoor","Gear","Performance","Bag"],menu:["Menu","Breakfast","Lunch","Dinner","Drinks","Order"],craft:["Our Craft","Coffee","Brewing","Subscriptions","Visit","Shop"],fresh:["Fresh Today","Fruit & Veg","Pantry","Meal Ideas","Offers","Basket"],bakery:["Today's Bakes","Bread","Cakes","Seasonal","Occasions","Order"],quick:["Quick Order","Popular","Combos","Deals","Reorder","Basket"],pathway:["Study Areas","Programmes","Qualifications","Career Paths","Admissions","Apply"],driving:["Learner Licence","Lessons","Packages","Instructors","School Info","Enquire"],elearn:["Learning Paths","Courses","Skills","Certificates","My Learning","Start"],campus:["Faculties","Campus Life","Admissions","Student Hub","Events","Explore"],masterclass:["Experts","Masterclasses","Executive","Outcomes","Insights","Apply"],tech:["Phones","Computing","Audio","Compare","Buying Guide","Deals"],interior:["Rooms","Furniture","Decor","Inspiration","Design Help","Shop"],deals:["Departments","Daily Deals","Bestsellers","Clearance","Rewards","Shop"],essential:["Household","Cleaning","Kitchen","Storage","Everyday","Shop"],departments:["Departments","New Arrivals","Best Sellers","Collections","Our Story","Shop"],"noir-fragrance":["Fragrance","Private Collection","Signature","Discovery","The House","Bag"],"oud-royale":["Oud","Amber","Woods","Oriental","Ritual","Bag"],"floral-garden":["Floral","Rose","Petals","New Bloom","Garden","Bag"],"fresh-aura":["Fresh","Clean","Citrus","Everyday","Discovery","Bag"],"african-origins":["Origin","Heritage","Botanical","Signature","Our Story","Bag"],"golden-elixir":["Golden Edit","Amber","Signature","Gift Sets","Discovery","Bag"],"velvet-rose":["Rose","Romantic","Velvet","Collections","The House","Bag"],"botanical-mist":["Botanical","Natural Notes","Rituals","Wellbeing","Ingredients","Bag"],"signature-collection":["Signature","The House","Exclusive","Collections","Discovery","Bag"],"fragrance-marketplace":["For Him","For Her","Unisex","Home","Gifts","Bag"],};export function getThemeRecipe(themeId:string){return R[themeId]??null;}
function Heading({label,title,href}:{label:string;title:string;href:string}){return <header className="theme-engine-heading"><span>{label}</span><h2>{title}</h2><Link href={href}>View all ↗</Link></header>}
const TEMPLATE_BY_THEME:Record<string,(p:import("@/components/storefront-templates/25-standalone-templates").TemplateProps)=>ReactNode>={"beauty-aura-luxe": AuraLuxeTemplate,
"beauty-botanic": BotanicTemplate,
"beauty-glamour": GlamourTemplate,
"beauty-pure-living": PureLivingTemplate,
"beauty-modern-boutique": ModernBoutiqueTemplate,
"fashion-urban-street": UrbanStreetTemplate,
"fashion-classic": ClassicFashionTemplate,
"fashion-stylehub": StyleHubTemplate,
"fashion-minimal-wardrobe": MinimalWardrobeTemplate,
"fashion-sport-active": SportActiveTemplate,
"food-bistro": BistroTemplate,
"food-cafe-craft": CafeCraftTemplate,
"food-fresh-bites": FreshBitesTemplate,
"food-bakery-delight": BakeryDelightTemplate,
"food-express": FoodExpressTemplate,
"education-academy-pro": AcademyProTemplate,
"education-drive-school": DriveSchoolTemplate,
"education-elearn": ELearnTemplate,
"education-campus-edge": CampusEdgeTemplate,
"education-masterclass": MasterclassTemplate,
"retail-marketpro": MarketProTemplate,
"retail-primestore": PrimeStoreTemplate,
"retail-megamart": MegaMartTemplate,
"retail-essentials": EssentialsTemplate,
"retail-classic-store": ClassicStoreTemplate,"scent-noir":ScentNoirTemplate,"oud-royale":OudRoyaleTemplate,"floral-essence":FloralEssenceTemplate,"fresh-aura":FreshAuraTemplate,"african-origins":AfricanOriginsTemplate,"golden-elixir":GoldenElixirTemplate,"velvet-rose":VelvetRoseTemplate,"botanical-mist":BotanicalMistTemplate,"signature-collection":SignatureCollectionTemplate,"fragrance-marketplace":FragranceMarketplaceTemplate,};
export default function ThemeHomepageRenderer({store,products,collections,imageByProduct,heroImageUrl,design}:Props){
 const id=store.storefront_theme_id??""; const recipe=R[id]; if(!recipe)return <main className="public-store-empty">This storefront theme is not available.</main>;
 const slug=store.slug??""; const headline=typeof design.headline==="string"&&design.headline.trim()?design.headline:recipe.headline; const intro=typeof design.heroDescription==="string"&&design.heroDescription.trim()?design.heroDescription:recipe.intro;
 const imageUrl=typeof design.heroImageUrl==="string"?design.heroImageUrl:heroImageUrl;
 const image=imageUrl?<img src={imageUrl} alt={store.name??"Featured store image"}/>:store.logo_url?<img src={store.logo_url} alt={store.name??"Store logo"}/>:<div className="theme-template-art" aria-label="Store feature artwork">{store.name}</div>;
 const collectionCards=collections.map((c,i)=><Link key={c.id} href={`/s/${slug}/collections/${c.slug??c.id}`} className="theme-template-collection"><small>{String(i+1).padStart(2,"0")}</small><h3>{c.name??"Explore collection"}</h3><p>{c.description??recipe.intro}</p><b>Explore ↗</b></Link>);
 const productsView=products.length?<div className="theme-template-products">{products.map(p=><ProductCard key={p.id} store={store} product={p} imageUrl={imageByProduct.get(p.id??"")}/>)}</div>:<div className="public-store-empty">Products are being prepared. Check back soon.</div>;
 const Template=TEMPLATE_BY_THEME[id]; return <Template store={store} headline={headline} intro={intro} eyebrow={recipe.eyebrow} url={`/s/${slug}/collections`} image={image} collections={collectionCards} products={productsView}/>;
}