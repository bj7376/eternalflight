/* Eternal Flight: who is remembered.
   At the end of the booking a visitor chooses. Forget me: one is added to a count, and nothing else comes here.
   Remember me: what is kept is a number in line, the time, the station that was chosen, how the hand moved while signing (48 speeds and one figure
   for trembling), and a random key that only this visitor's browser has, so that they can ask to be forgotten later.
   No name, no answers, no address, no picture of the signature.
   The table is still called feathers: before 31 December 2026 the same record was shown as a feather on the bird. */
import {DurableObject} from 'cloudflare:workers';
const SEATS=72,BARS=48;
const json=(o,status=200,h={})=>new Response(JSON.stringify(o),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...h}});

export class Bird extends DurableObject{
  constructor(ctx,env){super(ctx,env);this.sql=ctx.storage.sql;this.seen=new Map();
    this.sql.exec('CREATE TABLE IF NOT EXISTS feathers(n INTEGER PRIMARY KEY AUTOINCREMENT,t INTEGER NOT NULL,s INTEGER NOT NULL,r TEXT NOT NULL,j INTEGER NOT NULL,d INTEGER NOT NULL)');
    /* tickets from before there were keys have an empty one */try{this.sql.exec('SELECT k FROM feathers LIMIT 1').toArray()}catch(e){this.sql.exec("ALTER TABLE feathers ADD COLUMN k TEXT NOT NULL DEFAULT ''")}
    this.sql.exec('CREATE TABLE IF NOT EXISTS forgotten(id INTEGER PRIMARY KEY CHECK(id=1),c INTEGER NOT NULL)');this.sql.exec('INSERT OR IGNORE INTO forgotten(id,c) VALUES(1,0)')}
  /** Those who are remembered now. */
  total(){return this.sql.exec('SELECT COUNT(*) AS c FROM feathers').one().c}
  gone(){return this.sql.exec('SELECT c FROM forgotten WHERE id=1').one().c}
  bird(){return{seats:SEATS,total:this.total(),forgotten:this.gone(),feathers:this.sql.exec('SELECT n,t,s,r,j,d FROM feathers ORDER BY n DESC LIMIT ?',SEATS).toArray().reverse()}}
  /** How many people were remembered after this one: their tickets lie on top. */
  above(n){return{here:this.sql.exec('SELECT COUNT(*) AS c FROM feathers WHERE n=?',n).one().c>0,above:this.sql.exec('SELECT COUNT(*) AS c FROM feathers WHERE n>?',n).one().c}}
  /** The address is only counted in memory, to stop floods, and is never written down. */
  busy(from){const now=Date.now(),hour=36e5,L=(this.seen.get(from)||[]).filter(t=>now-t<hour);if(L.length>=30)return true;L.push(now);if(this.seen.size>5000)this.seen.clear();this.seen.set(from,L);return false}
  remember(o,from){if(this.busy(from))return{busy:true};const now=Date.now(),k=crypto.randomUUID();
    this.sql.exec('INSERT INTO feathers(t,s,r,j,d,k) VALUES(?,?,?,?,?,?)',now,o.s,o.r,o.j,o.d,k);const n=this.sql.exec('SELECT MAX(n) AS n FROM feathers').one().n;
    return{feather:{n,t:now,s:o.s,r:o.r,j:o.j,d:o.d},key:k,total:this.total(),forgotten:this.gone()}}
  /** Without a ticket: only the count. With one: the record is deleted first, and it has to be your own. */
  forget(o,from){if(this.busy(from))return{busy:true};
    if(o&&o.n){const f=this.sql.exec('SELECT k FROM feathers WHERE n=?',o.n).toArray()[0];if(!f)return{total:this.total(),forgotten:this.gone()};if(!f.k||f.k!==o.k)return{denied:true};this.sql.exec('DELETE FROM feathers WHERE n=?',o.n)}
    this.sql.exec('UPDATE forgotten SET c=c+1 WHERE id=1');return{total:this.total(),forgotten:this.gone()}}
}

/* a hand that moved: not empty, not flat */
const int=(v,a,z)=>Number.isInteger(v)&&v>=a&&v<=z;
function read(b){
  if(!b||typeof b!=='object'||typeof b.r!=='string'||b.r.length!==BARS||!/^[0-9a-z]+$/.test(b.r)||new Set(b.r).size<3)return null;
  return int(b.s,0,5)&&int(b.j,0,100)&&int(b.d,150,600000)?{s:b.s,r:b.r,j:b.j,d:b.d}:null}
function readKey(b){if(!b||typeof b!=='object')return null;if(b.n===undefined)return{};return int(b.n,1,9999999)&&typeof b.k==='string'&&/^[0-9a-f-]{36}$/.test(b.k)?{n:b.n,k:b.k}:null}

/* The film. Players, Safari above all, ask for a piece of it at a time and refuse the whole. */
async function film(req,env){
  const r=await env.ASSETS.fetch(req),m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range')||''),h=new Headers(r.headers);h.set('accept-ranges','bytes');
  if(r.status!==200||req.method!=='GET'||!m||(!m[1]&&!m[2]))return new Response(r.body,{status:r.status,headers:h});
  const b=await r.arrayBuffer(),n=b.byteLength,a=m[1]?+m[1]:Math.max(0,n-m[2]),z=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;h.delete('content-length');
  if(a>z)return new Response(null,{status:416,headers:{'content-range':`bytes */${n}`}});
  h.set('content-range',`bytes ${a}-${z}/${n}`);return new Response(b.slice(a,z+1),{status:206,headers:h})}

export default{async fetch(req,env){
  const u=new URL(req.url);if(u.pathname.startsWith('/film/'))return film(req,env);if(!u.pathname.startsWith('/api/'))return env.ASSETS.fetch(req);
  const bird=env.BIRD.get(env.BIRD.idFromName('one'));
  try{
    if(u.pathname==='/api/bird'&&req.method==='GET')return json(await bird.bird(),200,{'cache-control':'public, max-age=5'});
    const m=u.pathname.match(/^\/api\/above\/(\d{1,7})$/);if(m&&req.method==='GET')return json(await bird.above(+m[1]));
    const act={'/api/remember':[read,'remember'],'/api/forget':[readKey,'forget']}[u.pathname];
    if(act&&req.method==='POST'){
      const from=req.headers.get('origin');if(from&&new URL(from).host!==u.host)return json({error:'origin'},403);
      const text=await req.text();if(text.length>600)return json({error:'size'},413);let b=null;try{b=act[0](JSON.parse(text||'{}'))}catch(e){}
      if(!b)return json({error:'shape'},400);
      const out=await bird[act[1]](b,req.headers.get('cf-connecting-ip')||'?');return out.busy?json({error:'busy'},429):out.denied?json({error:'key'},403):json(out,201)}
    return json({error:'none'},404)
  }catch(e){console.error(e);return json({error:'server'},500)}
}};
