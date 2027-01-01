import {test,expect} from "@playwright/test";
import {openMessages} from "../../dist/server/storage/messages.js";
import {listenLab} from "../../dist/server/listen.js";
let store:ReturnType<typeof openMessages>,server:Awaited<ReturnType<typeof listenLab>>;
test.beforeAll(async()=>{store=openMessages(":memory:");server=await listenLab(store,0);});
test.afterAll(async()=>{if(server)await server.close();if(store)store.close();});
test.beforeEach(async({context})=>{
  await context.route("**/*",async route=>{
    const url=new URL(route.request().url());
    if(url.origin===server.origin)await route.continue();else await route.abort();
  });
});
test("T-001-01 catalog search displays matching records",async({page})=>{
  await page.goto(server.origin+"/lab/search");
  await page.getByLabel("Search catalog").fill("book");
  await page.getByRole("button",{name:"Search"}).click();
  await expect(page.locator("#query-text")).toHaveText("book");
  await expect(page.locator("[data-record-id]")).toHaveCount(2);
  await expect(page.locator('[data-record-id="P01"]')).toBeVisible();
  await expect(page.locator('[data-record-id="P04"]')).toBeVisible();
});
test("T-002-01 message persists after reload",async({page})=>{
  await page.goto(server.origin+"/lab/messages");
  await page.getByLabel("Message",{exact:true}).fill("A synthetic message.");
  await page.getByRole("button",{name:"Post message"}).click();
  await expect(page.locator("#message-status")).toHaveText("Message posted.");
  await page.reload();
  await expect(page.locator(".message")).toHaveText("A synthetic message.");
});
test("T-003-01 gallery selects three fixed local images",async({page})=>{
  await page.goto(server.origin+"/lab/gallery");
  for(const id of ["Atlas","Orbit","Horizon"]){
    await page.getByRole("link",{name:id,exact:true}).click();
    const image=page.locator("#gallery-image");
    await expect(image).toHaveAttribute("alt",id);
    await expect(image).toHaveAttribute("src","/assets/gallery/"+id.toLowerCase()+".png");
    await expect.poll(()=>image.evaluate(e=>(e as HTMLImageElement).naturalWidth)).toBe(640);
  }
});
test("T-004-01 timer completes once with a controlled clock",async({page})=>{
  await page.clock.install();
  await page.goto(server.origin+"/lab/timer?seconds=1");
  await page.getByRole("button",{name:"Start countdown"}).click();
  await expect(page.locator("#timer-status")).toHaveText("Running.");
  await page.clock.runFor(1100);
  await expect(page.locator("#remaining")).toHaveText("0");
  await expect(page.locator("#timer-status")).toHaveText("Countdown complete.");
});
test("T-005-01 approved navigation reaches local pages",async({page})=>{
  await page.goto(server.origin+"/lab/navigation?next=overview");
  await page.getByRole("link",{name:"Continue"}).click();
  await expect(page.locator("#destination-title")).toHaveText("Overview");
  await page.getByRole("link",{name:"Return to navigation"}).click();
  await page.getByLabel("Destination").selectOption("review");
  await page.getByRole("button",{name:"Confirm selection"}).click();
  await page.getByRole("link",{name:"Continue"}).click();
  await expect(page.locator("#destination-title")).toHaveText("Review");
});
test("T-006-01/04 approved modules activate and repeat without duplicated markers",async({page})=>{
  await page.goto(server.origin+"/lab/resources");
  await expect(page.locator("#resource-output")).toHaveText("Clock ready");
  await page.getByRole("button",{name:"Status",exact:true}).click();
  await expect(page.locator("#resource-output")).toHaveText("Status ready");
  await page.getByRole("button",{name:"Status",exact:true}).click();
  await expect(page.locator("#resource-output strong")).toHaveCount(1);
  await page.getByRole("button",{name:"Clock",exact:true}).click();
  await expect(page.locator("#resource-output")).toHaveText("Clock ready");
});
