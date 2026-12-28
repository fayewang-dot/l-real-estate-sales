"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";
export default function ResetPasswordPage(){
  const [token,setToken]=useState(""),[password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[done,setDone]=useState(false);
  useEffect(()=>{setToken(new URLSearchParams(window.location.hash.slice(1)).get("token")??"");window.history.replaceState(null,"",window.location.pathname);},[]);
  async function submit(e:React.FormEvent){e.preventDefault();if(password!==confirm){setMessage("Passwords do not match.");return;}setBusy(true);setMessage("");
    try{const res=await fetch("/api/auth/portal/reset-password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token,password})});const data=await res.json();setDone(res.ok);setMessage(res.ok?"Password updated. Sign in again with your new password.":data.error??"Reset failed.");
    }catch{setMessage("Reset failed. Try again.");}finally{setBusy(false);}
  }
  return <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4"><div className="card space-y-4"><BrandLogo linked={false} size="login"/><h1 className="text-lg font-semibold">Reset password / 重置密码</h1>{!done&&<form onSubmit={submit} className="space-y-3"><label htmlFor="new-password" className="label">New password (at least 12 characters)</label><input id="new-password" type="password" autoComplete="new-password" required minLength={12} maxLength={256} className="input" value={password} onChange={e=>setPassword(e.target.value)}/><label htmlFor="confirm-password" className="label">Confirm password</label><input id="confirm-password" type="password" autoComplete="new-password" required minLength={12} maxLength={256} className="input" value={confirm} onChange={e=>setConfirm(e.target.value)}/><button className="btn-primary w-full" disabled={busy||!token}>{busy?"Updating…":"Reset password"}</button></form>}{message&&<p role="status" className="text-sm">{message}</p>}<Link href={done?"/login":"/forgot-password"} className="text-sm text-brand-700 underline">{done?"Sign in":"Request a new link"}</Link></div></div>;
}
