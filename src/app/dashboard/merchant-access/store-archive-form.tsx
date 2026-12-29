"use client";
import { useState } from "react";
type StoreOption = {id:string;name:string;slug:string;status:string};
export default function StoreArchiveForm({stores}:{stores:StoreOption[]}) {
 const [storeId,setStoreId]=useState(stores[0]?.id??"");
 const [confirmationName,setConfirmationName]=useState("");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 const selected=stores.find(s=>s.id===storeId);
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();setBusy(true);setMessage("");setError("");
  if(!selected){setError("Select a store first.");setBusy(false);return;}
  if(confirmationName.trim()!==selected.name){setError("Enter the exact store name to confirm.");setBusy(false);return;}
  try{
   const response=await fetch("/api/admin/stores/delete",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({storeId,confirmationName})});
   const result=await response.json();if(!response.ok)throw new Error(result.error??"Store could not be archived.");
   setMessage(result.message);setConfirmationName("");
  }catch(cause){setError(cause instanceof Error?cause.message:"Unexpected error.");}
  finally{setBusy(false);}
 }
 return <form onSubmit={submit} className="merchant-access-form">
 <h2>Archive a store</h2><p>Safely remove a store from active use. This archives it instead of permanently deleting records; merchant account and order history remain available for recovery/audit.</p>
 <label>Store to archive<select required value={storeId} onChange={e=>{setStoreId(e.target.value);setConfirmationName("");}}>{stores.map(s=><option key={s.id} value={s.id}>{s.name} · {s.slug} ({s.status})</option>)}</select></label>
 <label>Type the exact store name to confirm<input required value={confirmationName} onChange={e=>setConfirmationName(e.target.value)} /></label>
 <button type="submit" disabled={busy||!storeId}>{busy?"Archiving…":"Archive selected store"}</button>
 {message&&<div role="status">{message}</div>}{error&&<div role="alert">{error}</div>}
 </form>;
}
