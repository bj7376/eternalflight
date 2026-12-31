/* Eternal Flight: the tickets on the floor.
   A visitor who has booked can take the ticket home, and then nothing comes here, or leave it for the vulture to play with.
   What is kept for each ticket that was left: its number in line, the time, the station that was chosen, and how the hand moved while signing
   (48 speeds and one figure for trembling). The drawing on the ticket is made from that. No name, no answers, no address, no picture of the signature.
   The table is still called feathers: before 31 December 2026 the same record was shown as a feather on the bird. */
import {DurableObject} from 'cloudflare:workers';
const SEATS=72,BARS=48;
const json=(o,status=200,h={})=>new Response(JSON.stringify(o),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...h}});

export class Bird extends DurableObject{
  constructor(ctx,env){super(ctx,env);this.sql=ctx.storage.sql;this.seen=new Map();
    this.sql.exec('CREATE TABLE IF NOT EXISTS feathers(n INTEGER PRIMARY KEY AUTOINCREMENT,t INTEGER NOT NULL,s INTEGER NOT NULL,r TEXT NOT NULL,j INTEGER NOT NULL,d INTEGER NOT NULL)');this.by=null}
  total(){return this.sql.exec('SELECT COALESCE(MAX(n),0) AS n FROM feathers').one().n}
  /** How many people chose each station. Counted once, then kept up to date in memory. */
  stations(){if(!this.by){this.by=[0,0,0,0,0,0];for(const x of this.sql.exec('SELECT s,COUNT(*) AS c FROM feathers GROUP BY s'))this.by[x.s]=x.c}return this.by}
  /** The feathers the bird is wearing now, oldest first. */
  bird(){return{seats:SEATS,total:this.total(),by:this.stations(),feathers:this.sql.exec('SELECT n,t,s,r,j,d FROM feathers ORDER BY n DESC LIMIT ?',SEATS).toArray().reverse()}}
  /** One feather, also after it has fallen. */
  feather(n){const f=this.sql.exec('SELECT n,t,s,r,j,d FROM feathers WHERE n=?',n).toArray()[0];if(!f)return null;
    const next=this.sql.exec('SELECT t FROM feathers WHERE n=?',n+SEATS).toArray()[0];return{...f,fell:next?next.t:null,total:this.total()}}
  /** A new feather. The address is only counted in memory, to stop floods, and is never written down. */
  give(o,from){const now=Date.now(),hour=36e5,L=(this.seen.get(from)||[]).filter(t=>now-t<hour);if(L.length>=30)return{busy:true};L.push(now);this.seen.set(from,L);if(this.seen.size>5000)this.seen.clear();
    this.stations();this.sql.exec('INSERT INTO feathers(t,s,r,j,d) VALUES(?,?,?,?,?)',now,o.s,o.r,o.j,o.d);this.by[o.s]++;const n=this.total();
    const gone=n>SEATS?this.sql.exec('SELECT n,t,s,r,j,d FROM feathers WHERE n=?',n-SEATS).toArray()[0]||null:null;
    return{feather:{n,t:now,...o},gone,total:n,seats:SEATS}}
}

/* a hand that moved: not empty, not flat */
function read(b){const int=(v,a,z)=>Number.isInteger(v)&&v>=a&&v<=z;
  if(!b||typeof b!=='object'||typeof b.r!=='string'||b.r.length!==BARS||!/^[0-9a-z]+$/.test(b.r)||new Set(b.r).size<3)return null;
  return int(b.s,0,5)&&int(b.j,0,100)&&int(b.d,150,600000)?{s:b.s,r:b.r,j:b.j,d:b.d}:null}

export default{async fetch(req,env){
  const u=new URL(req.url);if(!u.pathname.startsWith('/api/'))return env.ASSETS.fetch(req);
  const bird=env.BIRD.get(env.BIRD.idFromName('one'));
  try{
    if(u.pathname==='/api/bird'&&req.method==='GET')return json(await bird.bird(),200,{'cache-control':'public, max-age=5'});
    const m=u.pathname.match(/^\/api\/feather\/(\d{1,7})$/);
    if(m&&req.method==='GET'){const f=await bird.feather(+m[1]);return f?json(f):json({error:'none'},404)}
    if(u.pathname==='/api/give'&&req.method==='POST'){
      const from=req.headers.get('origin');if(from&&new URL(from).host!==u.host)return json({error:'origin'},403);
      const text=await req.text();if(text.length>600)return json({error:'size'},413);let b=null;try{b=read(JSON.parse(text))}catch(e){}
      if(!b)return json({error:'shape'},400);
      const out=await bird.give(b,req.headers.get('cf-connecting-ip')||'?');return out.busy?json({error:'busy'},429):json(out,201)}
    return json({error:'none'},404)
  }catch(e){console.error(e);return json({error:'server'},500)}
}};
