import {get} from "./shared.js";
const form=get("message-form",HTMLFormElement),input=get("message",HTMLTextAreaElement);
const list=get("messages",HTMLDivElement),status=get("message-status",HTMLParagraphElement);
function isRecord(x:unknown):x is {id:number;text:string}{
  if(typeof x!=="object"||!x)return false;
  const r=x as {id?:unknown;text?:unknown};
  return typeof r.id==="number"&&Number.isSafeInteger(r.id)&&r.id>0&&typeof r.text==="string"&&r.text.length<=1000&&!!r.text.trim()&&!r.text.includes("\0")&&!/[\uD800-\uDFFF]/u.test(r.text);
}
async function load(){
  const res=await fetch("/api/messages",{headers:{Accept:"application/json"}});
  if(!res.ok)throw new Error("Load failed");
  const body:unknown=await res.json();
  if(typeof body!=="object"||!body||!Array.isArray((body as {messages?:unknown}).messages))throw new Error("Invalid response");
  const items=(body as {messages:unknown[]}).messages;
  if(!items.every(isRecord))throw new Error("Invalid record");
  const nodes=items.map(item=>{const article=document.createElement("article");article.className="message";article.dataset.id=String(item.id);article.textContent=item.text;return article;});
  list.replaceChildren(...nodes);
}
let busy=false;
form.addEventListener("submit",async event=>{
  event.preventDefault();if(busy)return;busy=true;
  try{
    const res=await fetch("/api/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:input.value})});
    if(!res.ok){status.textContent=res.status===409?"Message board is full.":"Message rejected.";return;}
    input.value="";await load();status.textContent="Message posted.";
  }catch{status.textContent="Unable to update messages.";}finally{busy=false;}
});
load().catch(()=>{status.textContent="Unable to load messages.";});
