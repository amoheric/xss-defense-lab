import {test,expect} from "@playwright/test";
import {openMessages} from "../../dist/server/storage/messages.js";
import {listenLab} from "../../dist/server/listen.js";
import {createServer} from "node:http";
import {CSP} from "../../dist/server/app.js";
test("T-LAB-01E test context guard blocks a second local origin",async({browser})=>{
  const store=openMessages(":memory:"),lab=await listenLab(store,0);
  let hits=0;const other=createServer((_req,res)=>{hits++;res.end("local test");});
  await new Promise<void>(r=>other.listen(0,"127.0.0.1",r));
  const addr=other.address();if(!addr||typeof addr==="string")throw new Error("No local address");
  const blocked="http://127.0.0.1:"+addr.port;
  const context=await browser.newContext({serviceWorkers:"block"});const attempts:string[]=[];
  context.on("request",r=>{if(new URL(r.url()).origin!==lab.origin)attempts.push(new URL(r.url()).origin);});
  await context.route("**/*",r=>new URL(r.request().url()).origin===lab.origin?r.continue():r.abort());
  try{
    const page=await context.newPage();await page.goto(lab.origin);await expect(page.goto(blocked)).rejects.toThrow();expect(attempts).toEqual([blocked]);expect(hits).toBe(0);
  }finally{await context.close();await new Promise<void>((r,j)=>other.close(e=>e?j(e):r()));await lab.close();store.close();}
});
test("T-LAB-02 CSP blocks fixed harmless inline marker independently",async({browser})=>{
  for(const profile of ["primary","default"] as const){
    const store=openMessages(":memory:"),lab=await listenLab(store,0,profile);
    const context=await browser.newContext({serviceWorkers:"block"});
    await context.route("**/*",r=>new URL(r.request().url()).origin===lab.origin?r.continue():r.abort());
    try{
      const base=await fetch(lab.origin);const header=base.headers.get("content-security-policy");await base.text();expect(header).toBe(profile==="default"?CSP:null);
      const page=await context.newPage();
      // Intercept an invented local test URL. No application route or untrusted input is involved.
      await page.route(lab.origin+"/__test-policy-probe",r=>r.fulfill({status:200,contentType:"text/html",headers:header?{"content-security-policy":header}:{},body:'<!doctype html><html><body><p id="marker">initial</p><script>document.getElementById("marker").textContent="fixed test marker";</script></body></html>'}));
      await page.addInitScript(()=>{document.addEventListener("securitypolicyviolation",e=>{document.documentElement.dataset.policyViolation=e.effectiveDirective;});});
      await page.goto(lab.origin+"/__test-policy-probe");
      if(profile==="primary"){await expect(page.locator("#marker")).toHaveText("fixed test marker");expect(await page.locator("html").getAttribute("data-policy-violation")).toBeNull();}
      else{await expect(page.locator("#marker")).toHaveText("initial");await expect(page.locator("html")).toHaveAttribute("data-policy-violation","script-src-elem");}
    }finally{await context.close();await lab.close();store.close();}
  }
});
