"use client";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SignaturePreview } from "@/components/email/SignaturePreview";
import { signatureDisplayEmail, type EmailSignature } from "@/lib/signature/format";

export default function SignatureSettingsPage() {
  const [signature,setSignature]=useState<EmailSignature|null>(null);
  const [saving,setSaving]=useState(false);
  const [message,setMessage]=useState("");
  useEffect(()=>{fetch("/api/settings/signature",{cache:"no-store"}).then(async r=>{
    if(!r.ok) throw Error(); setSignature((await r.json()).signature);
  }).catch(()=>setMessage("Unable to load your signature. Please sign in again."));},[]);
  const save=async(e:React.FormEvent)=>{e.preventDefault();if(!signature||saving)return;setSaving(true);setMessage("");
    try {
      const {name,phone,signOff,showLogo}=signature;
      const r=await fetch("/api/settings/signature",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,phone,signOff,showLogo})});
      const data=await r.json();if(!r.ok)throw Error(data.error);setSignature(data.signature);setMessage("Signature saved.");
    } catch {setMessage("Could not save signature. Check your details and try again.");}finally{setSaving(false);}
  };
  return <><PageHeader title="My email signature" description="Automatically appended when your connected email is selected as From." backHref="/portal"/>
    {message && <p role="status" className="mb-3 text-sm">{message}</p>}
    {signature && <div className="grid gap-5 md:grid-cols-2">
      <form className="card space-y-4" onSubmit={save}>
        <label className="label">Full name<input className="input" required maxLength={100} value={signature.name} onChange={e=>setSignature({...signature,name:e.target.value})}/></label>
        <label className="label">Personal phone<input className="input" type="tel" maxLength={50} value={signature.phone} onChange={e=>setSignature({...signature,phone:e.target.value})}/></label>
        <label className="label">Email (verified Portal account)<input className="input" type="email" readOnly value={signatureDisplayEmail(signature.email)}/></label>
        <label className="label">Signature greeting<input className="input" required maxLength={100} value={signature.signOff} onChange={e=>setSignature({...signature,signOff:e.target.value})}/></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={signature.showLogo} onChange={e=>setSignature({...signature,showLogo:e.target.checked})}/> Include additional company logo in my signature</label>
        <button className="btn-primary" disabled={saving} type="submit">{saving?"Saving…":"Save signature"}</button>
      </form><div className="card"><h2 className="font-semibold">Signature preview</h2><SignaturePreview signature={signature}/><p className="mt-3 text-xs text-slate-500">This preview shows your personal signature only. Google Workspace adds its standard company footer separately. Keep the extra logo off to avoid duplication. Enter your personal phone, not the company number.</p></div>
    </div>}
  </>;
}
