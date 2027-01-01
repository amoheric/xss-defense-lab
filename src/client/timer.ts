import {get} from "./shared.js";
const box=get("timer",HTMLDivElement),display=get("remaining",HTMLOutputElement),button=get("start-timer",HTMLButtonElement),status=get("timer-status",HTMLParagraphElement);
const raw=box.dataset.seconds??"";
if(!/^(?:[1-9]|[1-5][0-9]|60)$/.test(raw)){button.disabled=true;status.textContent="Invalid duration.";}
else{
  const seconds=Number(raw);let active=false;
  button.addEventListener("click",()=>{
    if(active)return;active=true;button.disabled=true;display.value=String(seconds);status.textContent="Running.";
    let remaining=seconds;
    const handle=window.setInterval(()=>{
      remaining--;display.value=String(Math.max(0,remaining));
      if(remaining<=0){clearInterval(handle);active=false;button.disabled=false;status.textContent="Countdown complete.";}
    },1000);
  });
}
