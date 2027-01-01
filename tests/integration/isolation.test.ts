import {describe,it,expect,beforeEach,afterEach} from "vitest";
import {request} from "node:http";
import {readFileSync,readdirSync} from "node:fs";
import {openMessages} from "../../dist/server/storage/messages.js";
import {listenLab} from "../../dist/server/listen.js";
let store:ReturnType<typeof openMessages>,server:Awaited<ReturnType<typeof listenLab>>;
beforeEach(async()=>{store=openMessages(":memory:");server=await listenLab(store,0);});
afterEach(async()=>{await server.close();store.close();});
const get=(path:string)=>fetch(server.origin+path);
const post=(body:string,headers:Record<string,string>)=>fetch(server.origin+"/api/messages",{method:"POST",body,headers});
describe("Cross-cutting lab isolation",()=>{
  it("T-LAB-01A bound loopback and rejects wrong Host",async()=>{
    const url=new URL(server.origin);expect(url.hostname).toBe("127.0.0.1");expect(Number(url.port)).toBeGreaterThan(0);
    const status=await new Promise<number>((resolve,reject)=>{
      const req=request(url,{headers:{Host:"unapproved.invalid"}},res=>{res.resume();resolve(res.statusCode??0);});req.on("error",reject);req.end();
    });expect(status).toBe(403);
    expect(readFileSync("src/server/listen.ts","utf8")).toContain('server.listen(port,"127.0.0.1"');
  });
  it("T-LAB-01B exact origin and media type, no rejected writes",async()=>{
    const body=JSON.stringify({text:"synthetic"});
    expect((await post(body,{"Content-Type":"application/json"})).status).toBe(403);
    expect((await post(body,{Origin:"https://example.invalid","Content-Type":"application/json"})).status).toBe(403);
    expect((await post(body,{Origin:server.origin,"Content-Type":"text/plain"})).status).toBe(415);
    expect(store.list()).toEqual([]);
    expect((await post(body,{Origin:server.origin,"Content-Type":"application/json"})).status).toBe(201);
  });
  it("T-LAB-01C body/query/record limits preserve state",async()=>{
    const headers={Origin:server.origin,"Content-Type":"application/json"};
    expect((await post(JSON.stringify({text:"x".repeat(8193)}),headers)).status).toBe(413);
    expect((await get("/lab/search?q="+"x".repeat(121))).status).toBe(400);
    expect(store.list()).toEqual([]);
    for(let i=0;i<100;i++)store.add({text:"synthetic "+i});
    expect((await post(JSON.stringify({text:"overflow"}),headers)).status).toBe(409);
    expect(store.list()).toHaveLength(100);
  });
  it("T-LAB-01D served paths and generic errors",async()=>{
    for(const path of ["/data/lab.sqlite","/src/server/app.ts","/evidence/g4-run.json","/tests/browser/functional.spec.ts","/package.json","/assets/.env","/lab/search?profile=primary"]){
      const response=await get(path);expect([400,404]).toContain(response.status);expect(await response.text()).toMatch(/^(Page not found\.|Invalid request\.)$/);
    }
    const malformed=await post("{invalid",{Origin:server.origin,"Content-Type":"application/json"});expect(malformed.status).toBe(400);expect(await malformed.json()).toEqual({error:"Invalid request."});
    const root=readdirSync("dist").sort();expect(root).toEqual(["public","server","views"]);
    expect(readdirSync("dist/public").sort()).toEqual(["assets","client"]);
    // Review exact local source boundaries as a complement to dynamic checks.
    const timer=readFileSync("src/client/timer.ts","utf8");expect(timer).not.toMatch(/\beval\s*\(|new\s+Function\s*\(/);
    const resources=readFileSync("src/client/resources.ts","utf8");expect(resources.match(/import\([^)]*\)/g)).toEqual(['import("./gadgets/clock.js")','import("./gadgets/status.js")']);
    const response=await get("/");expect(response.headers.get("x-content-type-options")).toBe("nosniff");expect(response.headers.get("x-frame-options")).toBe("DENY");expect(response.headers.get("referrer-policy")).toBe("no-referrer");expect(response.headers.has("content-security-policy")).toBe(true);
  });
});
