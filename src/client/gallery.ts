import {get,fragment} from "./shared.js";
const image=get("gallery-image",HTMLImageElement),status=get("gallery-status",HTMLParagraphElement);
const images=new Map([
  ["atlas",{src:"/assets/gallery/atlas.png",label:"Atlas"}],
  ["orbit",{src:"/assets/gallery/orbit.png",label:"Orbit"}],
  ["horizon",{src:"/assets/gallery/horizon.png",label:"Horizon"}],
]);
function display(){
  const id=fragment("atlas"),item=id===null?undefined:images.get(id);
  document.querySelectorAll(".choice").forEach(a=>a.removeAttribute("aria-current"));
  if(!item){image.hidden=true;image.removeAttribute("src");image.alt="";status.textContent="Unknown image selection.";return;}
  image.src=item.src;image.alt=item.label;image.hidden=false;status.textContent=item.label;
  for(const a of document.querySelectorAll<HTMLAnchorElement>(".choice"))if(a.hash==="#"+id)a.setAttribute("aria-current","true");
}
window.addEventListener("hashchange",display);display();
