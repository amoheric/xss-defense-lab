import {beforeAll,afterAll,describe,it,expect} from "vitest";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {openMessages} from "../../dist/server/storage/messages.js";
import {listenLab} from "../../dist/server/listen.js";
const dir=mkdtempSync(join(tmpdir(),"xss-lab-"));
const dbPath=join(dir,"messages.sqlite");
let store:ReturnType<typeof openMessages>, server:Awaited<ReturnType<typeof listenLab>>;
beforeAll(async()=>{store=openMessages(dbPath);server=await listenLab(store,0);});
afterAll(async()=>{if(server)await server.close();if(store)store.close();rmSync(dir,{recursive:true,force:true});});
const get=(path:string)=>fetch(server.origin+path);
const post=(text:string)=>fetch(server.origin+"/api/messages",{method:"POST",headers:{Origin:server.origin,"Content-Type":"application/json"},body:JSON.stringify({text})});
describe("G4 loopback workflows",()=>{
  it("serves all six module pages and home with CSP",async()=>{
    for(const path of ["/","/lab/search","/lab/messages","/lab/gallery","/lab/timer","/lab/navigation","/lab/resources"]){
      const r=await get(path);expect(r.status,path).toBe(200);expect(r.headers.get("content-type")).toContain("text/html");expect(r.headers.get("content-security-policy")).toContain("script-src 'self'");expect(await r.text()).toContain("XSS Defense Lab");
    }
  });
  it("T-001-01 renders expected catalog results",async()=>{
    const r=await get("/lab/search?q=book");const text=await r.text();expect(text).toContain('data-record-id="P01"');expect(text).toContain('data-record-id="P04"');expect(text).not.toContain('data-record-id="P02"');
  });
  it("T-001-03 escapes text and returns fixed error for malformed input",async()=>{
    const r=await get("/lab/search?q="+encodeURIComponent("<em>sample</em> &"));const html=await r.text();expect(html).toContain("&lt;em&gt;sample&lt;/em&gt; &amp;");expect(html).not.toContain("<em>sample</em>");expect((await get("/lab/search?q=%FF")).status).toBe(400);
  });
  it("T-002-01 stores and retrieves exact synthetic text across DB connections",async()=>{
    const text="Sample & note";const p=await post(text);expect(p.status).toBe(201);const row=await p.json();expect(row.text).toBe(text);
    const r=await get("/api/messages");expect((await r.json()).messages).toContainEqual(row);
    const other=openMessages(dbPath);try{expect(other.list()).toContainEqual(row);}finally{other.close();}
  });
  it("T-002-04 rejects missing origin and invalid text without writing",async()=>{
    const count=store.list().length;expect((await fetch(server.origin+"/api/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:"sample"})})).status).toBe(403);expect((await post(" ")).status).toBe(400);expect(store.list()).toHaveLength(count);
  });
  it("T-003-01 serves each original local generated image",async()=>{
    for(const id of ["atlas","orbit","horizon"]){ const r=await get("/assets/gallery/"+id+".png");expect(r.status).toBe(200);expect(r.headers.get("content-type")).toContain("image/png");const bytes=new Uint8Array(await r.arrayBuffer());expect(Array.from(bytes.slice(0,8))).toEqual([137,80,78,71,13,10,26,10]);}
  });
  it("T-004-01/03 emits validated typed duration; invalid input fails closed",async()=>{
    expect(await (await get("/lab/timer")).text()).toContain('data-seconds="3"');expect(await (await get("/lab/timer?seconds=60")).text()).toContain('data-seconds="60"');expect((await get("/lab/timer?seconds=0")).status).toBe(400);
  });
  it("T-005-01 renders only fixed navigation destinations",async()=>{
    const html=await (await get("/lab/navigation?next=review")).text();expect(html).toContain('href="/lab/navigation/review"');expect((await get("/lab/navigation/review")).status).toBe(200);expect((await get("/lab/navigation?next=unknown")).status).toBe(400);
  });
  it("T-006-01 serves locally packaged module entry points",async()=>{
    for(const target of ["/client/resources.js","/client/gadgets/clock.js","/client/gadgets/status.js"]){const r=await get(target);expect(r.status).toBe(200);expect(r.headers.get("content-type")).toContain("javascript");}
  });
});
