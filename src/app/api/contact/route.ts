import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
export const runtime = "nodejs";
const allowed = new Set(["https://ekhayatech.co.za","https://www.ekhayatech.co.za"]);
export async function POST(req:NextRequest){
 if(!allowed.has(req.headers.get("origin")??""))return NextResponse.json({error:"Request not allowed."},{status:403});
 if(!(req.headers.get("content-type")??"").includes("application/json"))return NextResponse.json({error:"Invalid request."},{status:415});
 let b:any;try{b=await req.json()}catch{return NextResponse.json({error:"Invalid submission."},{status:400})}
 if(String(b.website??"").trim())return NextResponse.json({ok:true});
 const name=String(b.name??"").trim(),business=String(b.business??"").trim(),email=String(b.email??"").trim().toLowerCase(),phone=String(b.phone??"").trim(),service=String(b.service??"").trim(),message=String(b.message??"").trim();
 const services=["Ekhaya Hub","Ekhaya Price Checker","Domains and hosting","Website development","Custom applications","Business systems and integrations","General enquiry"];
 if(b.consent!=="yes"||name.length<2||name.length>100||email.length>254||!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)||business.length>120||phone.length>30||!services.includes(service)||message.length<10||message.length>4000)return NextResponse.json({error:"Please check the form fields and try again."},{status:400});
 const host=process.env.CONTACT_SMTP_HOST,user=process.env.CONTACT_SMTP_USER,pass=process.env.CONTACT_SMTP_PASS,port=Number(process.env.CONTACT_SMTP_PORT||587),from=process.env.CONTACT_FROM_EMAIL||user;
 if(!host||!user||!pass||!from||!Number.isInteger(port))return NextResponse.json({error:"The contact email service is not configured yet. Please email support@ekhayatech.co.za directly."},{status:503});
 try{const transporter=nodemailer.createTransport({host,port,secure:port===465,requireTLS:port!==465,auth:{user,pass},connectionTimeout:12000,greetingTimeout:12000,socketTimeout:20000});await transporter.sendMail({from:{name:"Ekhaya Technologies Website",address:from},to:"support@ekhayatech.co.za",replyTo:email,subject:"Website enquiry: "+service+" — "+name,text:["Name: "+name,"Business: "+(business||"Not supplied"),"Email: "+email,"Phone: "+(phone||"Not supplied"),"Service: "+service,"","Message:",message].join("\\n")});return NextResponse.json({ok:true});}catch{return NextResponse.json({error:"We could not send your enquiry right now. Please email support@ekhayatech.co.za directly."},{status:502});}
}
