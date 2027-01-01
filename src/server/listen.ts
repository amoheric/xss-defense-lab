import { createServer } from "node:http";
import { createApp } from "./app.js";
import type { MessageStore } from "./storage/messages.js";
export async function listenLab(store:MessageStore,port=3000,profile:"default"|"primary"="default"){
  let origin="";
  const app=createApp(store,()=>origin,profile);
  const server=createServer(app);
  await new Promise<void>((resolve,reject)=>{
    server.once("error",reject);
    server.listen(port,"127.0.0.1",()=>{server.off("error",reject);resolve();});
  });
  const address=server.address();
  if(!address||typeof address==="string"){server.close();throw new Error("Unexpected server address");}
  origin="http://127.0.0.1:"+address.port;
  return {origin,close:()=>new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()))};
}
