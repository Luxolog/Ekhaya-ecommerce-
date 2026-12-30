import Link from "next/link";

const services = [
  ["Business development & strategy","Business planning, growth roadmaps, opportunity identification and turning ideas into actionable next steps."],
  ["Marketing & customer acquisition","Improve visibility, sharpen your message, build sales activity and find practical ways to reach the right customers."],
  ["Operations & management","Review daily workflows, customer service, administration and business processes to help your operation run better."],
  ["Start-up & business improvement","Support for entrepreneurs starting out or established businesses that need structure, direction or a fresh plan."],
  ["Digital business transformation","Guidance on websites, online selling and choosing digital systems that fit your business needs."],
  ["Ongoing business support","A practical sounding board and continued guidance as your business evolves and new challenges appear."]
];

export default function ConsultancyPage(){return <main style={{fontFamily:"Arial,Helvetica,sans-serif",color:"#152238"}}>
  <header style={{padding:"22px 7%",display:"flex",justifyContent:"space-between",alignItems:"center",borderBottom:"1px solid #e5e9ef"}}><Link href="/" style={{textDecoration:"none",fontWeight:800,color:"#152238",letterSpacing:1}}>EKHAYA TECHNOLOGIES</Link><Link href="/" style={{color:"#59677b",fontSize:13}}>← Back to Ekhaya Technologies</Link></header>
  <section style={{background:"#0b1728",color:"white",padding:"80px 8%"}}>
    <p style={{color:"#e9c56e",fontSize:11,letterSpacing:2,fontWeight:700}}>EKHAYA BUSINESS CONSULTANCY</p>
    <h1 style={{fontSize:"clamp(36px,5vw,60px)",lineHeight:1.1,maxWidth:800}}>Practical support to help your business <em style={{color:"#e9c56e",fontFamily:"Georgia,serif",fontWeight:400}}>move forward.</em></h1>
    <p style={{maxWidth:650,color:"#c0cada",lineHeight:1.8,fontSize:16}}>We help start-ups, entrepreneurs and small businesses get organised, attract customers, improve operations and build a stronger foundation for growth.</p>
    <a href="mailto:gozongo@live.com?subject=Ekhaya%20Business%20Consultancy%20Enquiry" style={{display:"inline-block",background:"#e9c56e",color:"#152238",padding:"15px 20px",marginTop:20,textDecoration:"none",fontWeight:700,borderRadius:5}}>Book an introductory conversation ↗</a>
  </section>
  <section style={{padding:"75px 8%",background:"#f6f7f9"}}>
    <p style={{color:"#997629",fontSize:10,letterSpacing:2,fontWeight:700}}>HOW WE CAN HELP</p><h2 style={{fontSize:38,margin:"15px 0 35px"}}>Business challenges.<br/>Practical solutions.</h2>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(250px,1fr))",gap:18}}>{services.map(([title,desc],i)=><article key={title} style={{background:"white",padding:25,borderTop:"3px solid #d8b458",borderRadius:6}}><span style={{fontSize:10,color:"#a17b2b"}}>0{i+1}</span><h3 style={{fontSize:20}}>{title}</h3><p style={{fontSize:13,lineHeight:1.8,color:"#687589"}}>{desc}</p></article>)}</div>
  </section>
  <section style={{background:"#101d32",color:"white",padding:"65px 8%",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:35,alignItems:"center"}}>
    <div><p style={{color:"#e9c56e",fontSize:11,letterSpacing:2,fontWeight:700}}>WHY CHOOSE EKHAYA BUSINESS CONSULTANCY?</p><h2 style={{fontSize:35,lineHeight:1.15}}>Experience that understands the real world of business.</h2><p style={{color:"#b7c3d2",lineHeight:1.8,fontSize:13}}>Our approach is grounded in practical business experience and focused on useful action, not just theory.</p></div>
    <ul style={{listStyle:"none",padding:0,lineHeight:2.7,fontSize:15}}>{["Real business experience (15+ years)","Practical, results-driven support","Solutions for small and growing businesses","A focus on growth and sustainability","Ongoing guidance, not just advice"].map(x=><li key={x} style={{display:"flex",gap:13,alignItems:"center"}}><span style={{background:"#e9c56e",color:"#152238",borderRadius:"50%",width:27,height:27,display:"inline-grid",placeItems:"center",fontWeight:800,flexShrink:0}}>✓</span>{x}</li>)}</ul>
  </section>
  <section style={{padding:"65px 8%",display:"flex",justifyContent:"space-between",gap:25,alignItems:"center",flexWrap:"wrap"}}><div><h2 style={{fontSize:32}}>Let’s talk about your business.</h2><p style={{color:"#687589",lineHeight:1.8}}>Tell us what you need help with and let’s find a practical way forward.</p></div><a href="mailto:gozongo@live.com?subject=Ekhaya%20Business%20Consultancy%20Enquiry" style={{background:"#101d32",color:"white",padding:"16px 22px",textDecoration:"none",borderRadius:5,fontWeight:700}}>Contact the Consultancy ↗</a></section>
  <footer style={{padding:"25px 8%",borderTop:"1px solid #e5e9ef",fontSize:11,color:"#778397"}}>© {new Date().getFullYear()} Ekhaya Technologies · Ekhaya Business Consultancy</footer>
</main>}
