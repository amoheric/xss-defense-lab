import {test,expect,type Page} from "@playwright/test";
import {openMessages} from "../../dist/server/storage/messages.js";
import {listenLab} from "../../dist/server/listen.js";
const markup="<em>synthetic marker</em>";
const query=(v:string)=>encodeURIComponent(v);
const textExactly=async(page:Page,selector:string,value:string)=>{
  await expect.poll(()=>page.locator(selector).textContent()).toBe(value);
};
for(const profile of ["primary","default"] as const){
  test.describe(profile,()=>{
    let store:ReturnType<typeof openMessages>,server:Awaited<ReturnType<typeof listenLab>>,requests:string[],outside:string[];
    test.beforeEach(async({context})=>{
      store=openMessages(":memory:");server=await listenLab(store,0,profile);
      requests=[];outside=[];
      context.on("request",req=>{
        const url=new URL(req.url());
        requests.push(url.pathname);
        if(url.origin!==server.origin)outside.push(url.origin);
      });
      await context.route("**/*",r=>new URL(r.request().url()).origin===server.origin?r.continue():r.abort());
      const response=await fetch(server.origin);
      expect(response.headers.has("content-security-policy")).toBe(profile==="default");await response.text();
    });
    test.afterEach(async({context})=>{
      try{await context.close();expect(outside,"unexpected-origin request attempts").toEqual([]);}
      finally{await server.close();store.close();}
    });
    const go=(page:Page,path:string)=>page.goto(server.origin+path);
    const api=(body:unknown)=>fetch(server.origin+"/api/messages",{method:"POST",headers:{Origin:server.origin,"Content-Type":"application/json"},body:JSON.stringify(body)});
    const exact=(page:Page,path:string)=>expect(page).toHaveURL(server.origin+path);
    const imagePaths=()=>requests.filter(p=>p.startsWith("/assets/gallery/"));
    const modulePaths=()=>requests.filter(p=>p.startsWith("/client/gadgets/"));
    test("T-001-01 normal search and ordinary punctuation",async({page})=>{
      await go(page,"/lab/search?q=book");
      await textExactly(page,"#query-text","book");
      expect(await page.locator("[data-record-id]").evaluateAll(es=>es.map(e=>e.getAttribute("data-record-id")))).toEqual(["P01","P04"]);
      await go(page,"/lab/search?q="+query("book!"));
      await textExactly(page,"#query-text","book!");
      await expect(page.locator("[data-record-id]")).toHaveCount(0);
    });
    test("T-001-02 benign markup remains literal",async({page})=>{
      await go(page,"/lab/search?q="+query(markup));await textExactly(page,"#query-text",markup);
      await expect(page.locator("#query-text *")).toHaveCount(0);
    });
    test("T-001-03 special characters and single decode",async({page})=>{
      for(const value of ["A&B \"quoted\" 'single'","%3Cem%3E","café 🌱"]){
        await go(page,"/lab/search?q="+query(value));await textExactly(page,"#query-text",value);
        await expect(page.locator("#query-text *")).toHaveCount(0);
      }
    });
    test("T-001-04 omissions and limits",async({page})=>{
      await go(page,"/lab/search");await expect(page.locator("[data-record-id]")).toHaveCount(4);await textExactly(page,"#query-text","");
      for(const invalid of ["x".repeat(121),"A\rB"]){const r=await go(page,"/lab/search?q="+query(invalid));expect(r?.status()).toBe(400);await expect(page.locator("body")).toHaveText("Invalid request.");}
    });
    test("T-002-01 normal post persists after reload",async({page})=>{
      await go(page,"/lab/messages");await page.getByLabel("Message",{exact:true}).fill("Synthetic message.");await page.getByRole("button",{name:"Post message"}).click();
      await expect(page.locator(".message")).toHaveText("Synthetic message.");expect(store.list()).toHaveLength(1);
      await page.reload();await textExactly(page,".message","Synthetic message.");
    });
    test("T-002-02 posted markup remains text",async({page})=>{
      await go(page,"/lab/messages");await page.getByLabel("Message",{exact:true}).fill(markup);await page.getByRole("button",{name:"Post message"}).click();
      await textExactly(page,".message",markup);await expect(page.locator(".message *")).toHaveCount(0);
    });
    test("T-002-03 preexisting records preserve special characters",async({page})=>{
      const value=markup+" & \"quote\"\r\n second line 🌱";store.add({text:value});await go(page,"/lab/messages");await textExactly(page,".message",value);await page.reload();await textExactly(page,".message",value);await expect(page.locator(".message *")).toHaveCount(0);
    });
    test("T-002-04 invalid and oversized records do not write",async()=>{
      store.add({text:"Existing synthetic record."});const before=store.list();
      for(const data of [{text:""},{text:" "},{text:"x".repeat(1001)},{text:1},{text:"ok",extra:true},{text:"\0"},{text:"A\ud800B"}]){
        expect((await api(data)).status).toBe(400);expect(store.list()).toEqual(before);
      }
    });
    test("T-003-01 every approved gallery ID",async({page})=>{
      for(const id of ["atlas","orbit","horizon"]){
        await go(page,"/lab/gallery#"+id);const img=page.locator("#gallery-image");
        await expect(img).toHaveAttribute("src","/assets/gallery/"+id+".png");await expect(img).toHaveAttribute("alt",id[0].toUpperCase()+id.slice(1));
        await expect.poll(()=>img.evaluate(e=>(e as HTMLImageElement).naturalWidth)).toBe(640);
      }
      expect([...new Set(imagePaths())].sort()).toEqual(["/assets/gallery/atlas.png","/assets/gallery/horizon.png","/assets/gallery/orbit.png"]);
    });
    test("T-003-02 unknown and ambiguous gallery IDs",async({page})=>{
      for(const id of ["unknown","1"," atlas ","constructor"]){
        await go(page,"/lab/gallery#"+query(id));await expect(page.locator("#gallery-status")).toHaveText("Unknown image selection.");await expect(page.locator("#gallery-image")).toBeHidden();expect(await page.locator("#gallery-image").getAttribute("src")).toBeNull();
      }expect(imagePaths()).toEqual([]);
    });
    test("T-003-03 markup-shaped and malformed fragment",async({page})=>{
      for(const fragment of [query(markup),"%FF"]){
        await go(page,"/lab/gallery#"+fragment);await expect(page.locator("#gallery-status")).toHaveText("Unknown image selection.");await expect(page.locator(".panel em")).toHaveCount(0);expect(await page.locator("#gallery-image").getAttribute("src")).toBeNull();
      }expect(imagePaths()).toEqual([]);
    });
    test("T-003-04 default and recovery",async({page})=>{
      await go(page,"/lab/gallery");await expect(page.locator("#gallery-image")).toHaveAttribute("alt","Atlas");
      await page.evaluate(()=>location.hash="unknown");await expect(page.locator("#gallery-status")).toHaveText("Unknown image selection.");
      await page.getByRole("link",{name:"Orbit",exact:true}).click();await expect(page.locator("#gallery-image")).toHaveAttribute("alt","Orbit");
    });
    test("T-004-01 min nominal max and completion once",async({page})=>{
      await page.clock.install();
      for(const seconds of [1,3,60]){
        await go(page,"/lab/timer?seconds="+seconds);await page.getByRole("button",{name:"Start countdown"}).click();await expect(page.locator("#timer-status")).toHaveText("Running.");
        await expect(page.locator("#start-timer")).toBeDisabled();
        if(seconds>1){await page.clock.runFor((seconds-1)*1000);await expect(page.locator("#remaining")).toHaveText("1");}
        await page.clock.runFor(1000);await expect(page.locator("#remaining")).toHaveText("0");await expect(page.locator("#timer-status")).toHaveText("Countdown complete.");
        await page.clock.runFor(2000);await expect(page.locator("#remaining")).toHaveText("0");
      }
    });
    test("T-004-02 invalid numeric durations",async({page})=>{
      for(const value of ["0","61","3.5","03","3x"," 3"]){const r=await go(page,"/lab/timer?seconds="+query(value));expect(r?.status()).toBe(400);await expect(page.locator("#timer")).toHaveCount(0);}
    });
    test("T-004-03 default only on omission",async({page})=>{
      await go(page,"/lab/timer");await expect(page.locator("#timer")).toHaveAttribute("data-seconds","3");
      const r=await go(page,"/lab/timer?seconds=");expect(r?.status()).toBe(400);await expect(page.locator("#timer")).toHaveCount(0);
    });
    test("T-004-04 untrusted input cannot create inline code",async({page})=>{
      for(const value of [markup,"3 & \"quote\""]){expect((await go(page,"/lab/timer?seconds="+query(value)))?.status()).toBe(400);await expect(page.locator("script,#timer,.panel em")).toHaveCount(0);}
      await go(page,"/lab/timer?seconds=3");
      expect(await page.locator("*").evaluateAll(es=>es.flatMap(e=>e.getAttributeNames().filter(n=>n.startsWith("on"))))).toEqual([]);
      await expect(page.locator("script:not([src])")).toHaveCount(0);await expect(page.locator('script[src="/client/timer.js"]')).toHaveCount(1);
    });
    test("T-005-01 approved transitions",async({page})=>{
      for(const id of ["overview","review"]){
        await go(page,"/lab/navigation?next="+id);await expect(page.locator("#next-link")).toHaveAttribute("href","/lab/navigation/"+id);await page.getByRole("link",{name:"Continue"}).click();await exact(page,"/lab/navigation/"+id);
      }
    });
    test("T-005-02 unknown and URL-shaped IDs rejected",async({page})=>{
      for(const value of ["unknown","https://example.invalid/"]){expect((await go(page,"/lab/navigation?next="+query(value)))?.status()).toBe(400);await expect(page.locator("a,#next-link")).toHaveCount(0);}
    });
    test("T-005-03 exact decoded membership",async({page})=>{
      for(const value of ["Review"," review","%72eview","constructor","__proto__"]){expect((await go(page,"/lab/navigation?next="+query(value)))?.status()).toBe(400);await expect(page.locator("#next-link")).toHaveCount(0);}
    });
    test("T-005-04 omitted default and valid recovery",async({page})=>{
      await go(page,"/lab/navigation");await expect(page.locator("#next-link")).toHaveAttribute("href","/lab/navigation/overview");
      expect((await go(page,"/lab/navigation?next="))?.status()).toBe(400);
      await go(page,"/lab/navigation?next=review");await page.locator("#next-link").click();await exact(page,"/lab/navigation/review");
    });
    test("T-006-01 approved module requests and markers",async({page})=>{
      for(const [id,label] of [["clock","Clock ready"],["status","Status ready"]]){
        await go(page,"/lab/resources#"+id);await expect(page.locator("#resource-output")).toHaveText(label);
      }
      expect([...new Set(modulePaths())].sort()).toEqual(["/client/gadgets/clock.js","/client/gadgets/status.js"]);
    });
    test("T-006-02 unknown and URL-shaped selections cannot load modules",async({page})=>{
      for(const value of ["unknown","https://example.invalid/","constructor"]){
        await go(page,"/lab/resources#"+query(value));await expect(page.locator("#resource-status")).toHaveText("Unknown resource selection.");await expect(page.locator("#resource-output")).toBeEmpty();
      }expect(modulePaths()).toEqual([]);
    });
    test("T-006-03 malformed encoded-looking and whitespace selectors",async({page})=>{
      for(const value of ["%FF",query("%63lock"),query(" clock "),query(markup)]){
        await go(page,"/lab/resources#"+value);await expect(page.locator("#resource-status")).toHaveText("Unknown resource selection.");await expect(page.locator("#resource-output")).toBeEmpty();
      }expect(modulePaths()).toEqual([]);
    });
    test("T-006-04 repeat transition and default lifecycle",async({page})=>{
      await go(page,"/lab/resources");await expect(page.locator("#resource-output")).toHaveText("Clock ready");
      for(const [label,marker] of [["Status","Status ready"],["Status","Status ready"],["Clock","Clock ready"]]){
        await page.getByRole("button",{name:label,exact:true}).click();await expect(page.locator("#resource-output")).toHaveText(marker);await expect(page.locator("#resource-output strong")).toHaveCount(1);
      }
      await page.evaluate(()=>location.hash="unknown");await expect(page.locator("#resource-output")).toBeEmpty();
      await page.getByRole("button",{name:"Status",exact:true}).click();await expect(page.locator("#resource-output")).toHaveText("Status ready");
    });
  });
}
