import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import ejs from "ejs";
import { fileURLToPath } from "node:url";
import { findCatalog } from "./modules/catalog.js";
import { destination, duration, queryValue, RequestError, searchText } from "./security/validation.js";
import type { MessageStore } from "./storage/messages.js";
export const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'";
const pages = [
  { id:"001", slug:"search", name:"Catalog search", context:"HTML text", description:"Reflect search text without interpreting it as markup."},
  { id:"002", slug:"messages", name:"Message board", context:"Stored content", description:"Persist plain text and render it as data."},
  { id:"003", slug:"gallery", name:"Image gallery", context:"URL fragment", description:"Resolve a fragment to a fixed local image."},
  { id:"004", slug:"timer", name:"Countdown timer", context:"JavaScript context", description:"Pass a bounded integer to trusted code."},
  { id:"005", slug:"navigation", name:"Onboarding navigation", context:"URL navigation", description:"Resolve a route identifier to a trusted destination."},
  { id:"006", slug:"resources", name:"Resource selector", context:"Executable resource", description:"Activate only preapproved local modules."}
] as const;
type Page = "home" | typeof pages[number]["slug"] | "overview" | "review";
type View = { query?: string; results?: ReturnType<typeof findCatalog>; seconds?: number; target?: ReturnType<typeof destination> };
const errorLabels: Record<number,string> = {400:"Invalid request.",403:"Request not allowed.",404:"Page not found.",409:"Message board is full.",413:"Request is too large.",415:"Only JSON is accepted.",500:"Internal error."};
export function createApp(store:MessageStore, origin:()=>string, profile:"default"|"primary" = "default") {
  const app=express();
  app.disable("x-powered-by");
  app.set("trust proxy",false);
  const publicPath=fileURLToPath(new URL("../public/",import.meta.url));
  const view=fileURLToPath(new URL("../views/page.ejs",import.meta.url));
  app.use((req,res,next)=>{
    res.set({"X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","Cache-Control":"no-store"});
    if (profile==="default") res.set("Content-Security-Policy",CSP);
    if (req.headers.host !== new URL(origin()).host) return next(new RequestError(403));
    next();
  });
  const show=(page:Page, data:(url:string)=>View= url=>{queryValue(url);return {}; }):RequestHandler =>
    async (req,res) => {
      const values=data(req.originalUrl);
      const html=await ejs.renderFile(view,{page,pages,query:"",results:[],seconds:3,target:null,...values});
      res.type("html").send(html);
    };
  app.use("/assets",express.static(publicPath+"/assets",{index:false,redirect:false,dotfiles:"deny",fallthrough:true}));
  app.use("/client",express.static(publicPath+"/client",{index:false,redirect:false,dotfiles:"deny",fallthrough:true}));
  app.get("/",show("home"));
  app.get("/lab/search",show("search",url=>{const query=searchText(queryValue(url,"q"));return {query,results:findCatalog(query)};}));
  app.get("/lab/messages",show("messages"));
  app.get("/lab/gallery",show("gallery"));
  app.get("/lab/timer",show("timer",url=>({seconds:duration(queryValue(url,"seconds"))})));
  app.get("/lab/navigation",show("navigation",url=>({target:destination(queryValue(url,"next"))})));
  app.get("/lab/navigation/overview",show("overview"));
  app.get("/lab/navigation/review",show("review"));
  app.get("/lab/resources",show("resources"));
  app.get("/api/messages",(req,res)=>{queryValue(req.originalUrl);res.json({messages:store.list()});});
  app.post("/api/messages",(req,_res,next)=>{
    queryValue(req.originalUrl);
    if(req.headers.origin!==origin()) throw new RequestError(403);
    if(!req.is("application/json")) throw new RequestError(415);
    next();
  },express.json({limit:8192,strict:true}),(req,res)=>{res.status(201).json(store.add(req.body));});
  app.use((_req,_res,next)=>next(new RequestError(404)));
  const errorHandler:ErrorRequestHandler=(error,req,res,next)=>{
    if(res.headersSent){next(error);return;}
    const raw=error instanceof RequestError?error.status:error?.type==="entity.too.large"?413:error?.type==="entity.parse.failed"||error?.type==="request.aborted"?400:error?.status===415?415:500;
    const status=Object.hasOwn(errorLabels,raw)?raw:500;
    if(req.path==="/api/messages")res.status(status).json({error:errorLabels[status]});
    else res.status(status).type("text").send(errorLabels[status]);
  };
  app.use(errorHandler);
  return app;
}
