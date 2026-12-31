/* Eternal Flight: who is remembered. The heap and the board show data from the server; your own ticket stays in this browser.
   With ?try in the address everything works, but nothing is sent and nothing is stored. */
const KEY='ef-ticket',cbs=[],tryout=new URLSearchParams(location.search).has('try');
let mine=null;try{mine=tryout?null:JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
if(mine&&(!mine.hand||!mine.on||!mine.no))mine=null;
export const store=window.efStore={data:null,failed:false,ticket:mine,tryout,
  on(f){cbs.push(f);f(store)},tell(){cbs.forEach(f=>{try{f(store)}catch(e){console.error(e)}})},
  async get(u,body){const r=await fetch(u,{signal:AbortSignal.timeout?AbortSignal.timeout(9000):undefined,...(body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})});if(!r.ok)throw Object.assign(new Error(u+' '+r.status),{status:r.status});return r.json()},
  async load(){try{const d=await store.get('/api/bird');if(!Array.isArray(d.feathers))throw new Error('shape');if(!(tryout&&store.data)){store.data=d;store.failed=false}}catch(e){store.failed=!store.data}store.tell()},
  keep(t){store.ticket=t;if(!tryout)try{t?localStorage.setItem(KEY,JSON.stringify(t)):localStorage.removeItem(KEY)}catch(e){}store.tell()},
  /** How deep your ticket lies on the heap. null: we cannot tell */
  async above(){const t=store.ticket,n=t&&(t.n||t.left);if(!n)return null;if(tryout)return{here:true,above:0};try{const r=await store.get('/api/above/'+n);store.depth=r;return r}catch(e){return null}},
  /** b: the station and how the hand moved, nothing else. Gives back the record and its key */
  async remember(b){const d=store.data||{total:0,forgotten:0,feathers:[]};
    const r=tryout?{feather:{n:1e6+d.total,t:Date.now(),...b},key:'',total:d.total+1,forgotten:d.forgotten||0}:await store.get('/api/remember',b);
    store.data={...d,total:r.total,forgotten:r.forgotten,feathers:[...d.feathers,r.feather].slice(-72)};return r},
  /** Without a ticket on the heap only a count goes up. With one, the record is deleted first. */
  async forget(t){const d=store.data||{total:0,forgotten:0,feathers:[]},own=t&&t.n;
    const r=tryout?{total:d.total-(own?1:0),forgotten:(d.forgotten||0)+1}:await store.get('/api/forget',own?{n:t.n,k:t.k}:{});
    store.data={...d,total:r.total,forgotten:r.forgotten,feathers:own?d.feathers.filter(f=>f.n!==t.n):d.feathers};return r}};
store.load();setInterval(()=>{if(!document.hidden&&!tryout&&document.documentElement.style.overflow!=='hidden')store.load()},60000);
