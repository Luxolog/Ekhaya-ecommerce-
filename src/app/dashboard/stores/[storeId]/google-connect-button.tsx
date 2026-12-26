"use client";export default function GoogleConnectButton({storeId}:{storeId:string}){return <a className="text-link" href={"/api/stores/"+storeId+"/google/connect"}>Connect Google account →</a>}
