import {get,fragment} from "./shared.js";
const target=get("resource-output",HTMLDivElement),status=get("resource-status",HTMLParagraphElement);
const manifest=new Map([
  ["clock",()=>import("./gadgets/clock.js")],
  ["status",()=>import("./gadgets/status.js")],
]);
let generation=0;
async function select(){
  const active=++generation,id=fragment("clock"),load=id===null?undefined:manifest.get(id);
  target.replaceChildren();
  if(!load){status.textContent="Unknown resource selection.";return;}
  status.textContent="Loading selected module…";
  try{const module=await load();if(active!==generation)return;module.activate(target);status.textContent="Approved local module activated.";}
  catch{if(active===generation)status.textContent="Unable to load module.";}
}
function request(id:"clock"|"status"){if(location.hash==="#"+id)void select();else location.hash=id;}
get("clock-select",HTMLButtonElement).addEventListener("click",()=>request("clock"));
get("status-select",HTMLButtonElement).addEventListener("click",()=>request("status"));
window.addEventListener("hashchange",()=>void select());void select();
