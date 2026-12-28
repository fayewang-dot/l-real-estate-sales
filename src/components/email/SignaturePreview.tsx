/* eslint-disable @next/next/no-img-element -- static company brand image */
import { SIGNATURE_LOGO, signatureDisplayEmail, type EmailSignature } from "@/lib/signature/format";
export function SignaturePreview({signature}:{signature:EmailSignature}) {
  return <div className="mt-3 border-t border-slate-200 pt-3 text-sm leading-relaxed text-slate-800">
    <p>{signature.signOff}</p><p className="font-semibold">{signature.name}</p>
    {signature.phone && <p>{signature.phone}</p>}<p>{signatureDisplayEmail(signature.email)}</p>
    {signature.showLogo && <img src={SIGNATURE_LOGO} alt="L Real Estate logo" width={96} height={79} className="mt-2 h-auto w-24" />}
  </div>;
}
