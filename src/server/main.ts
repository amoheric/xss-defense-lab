import { openMessages } from "./storage/messages.js";
import { listenLab } from "./listen.js";
const store=openMessages();
try {
  const server=await listenLab(store);
  console.log("XSS Defense Lab: "+server.origin);
  let closing=false;
  async function stop(){
    if(closing)return;
    closing=true;
    try{await server.close();}finally{store.close();}
  }
  process.once("SIGINT",()=>void stop());
  process.once("SIGTERM",()=>void stop());
} catch {store.close();console.error("Unable to start local lab.");process.exitCode=1;}
