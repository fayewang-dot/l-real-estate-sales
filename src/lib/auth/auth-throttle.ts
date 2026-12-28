// A single Railway replica handles these requests. Bound memory and rate-limit public authentication.
const counters = new Map<string,{count:number; until:number}>();
export function takeAuthAttempt(key:string, max:number, windowMs:number):boolean {
  const now=Date.now();
  if (counters.size>=4096) {
    for (const [k,v] of counters) if(v.until<=now) counters.delete(k);
    if(counters.size>=4096 && !counters.has(key)) return false;
  }
  const current=counters.get(key);
  if(!current || current.until<=now) { counters.set(key,{count:1,until:now+windowMs}); return true; }
  if(current.count>=max) return false;
  current.count++; return true;
}
