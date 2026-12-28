"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";
export default function ForgotPasswordPage(){
  const [email,setEmail]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  useEffect(()=>setEmail(new URLSearchParams(window.location.search).get("email")??""),[]);
  async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setMessage("");
    try{const res=await fetch("/api/auth/portal/forgot-password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email})});
      setMessage(res.ok?"If your active company account is registered, a reset link will be sent to your mailbox. Check your inbox and spam.":"Unable to request a reset. Try again later.");
    }catch{setMessage("Unable to request a reset. Try again later.");}finally{setBusy(false);}
  }
  return <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4"><div className="card space-y-4"><BrandLogo linked={false} size="login"/><h1 className="text-lg font-semibold">Forgot password / 忘记密码</h1><p className="text-sm text-slate-600">Enter your LRE company email to receive a one-time reset link.</p><form onSubmit={submit} className="space-y-3"><label htmlFor="email" className="label">Company email</label><input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={e=>setEmail(e.target.value)}/><button disabled={busy} className="btn-primary w-full">{busy?"Requesting…":"Send reset link"}</button></form>{message&&<p role="status" className="text-sm text-slate-700">{message}</p>}<Link href="/login" className="text-sm text-brand-700 underline">Back to sign in</Link></div></div>;
}
