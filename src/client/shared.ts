export function get<T extends HTMLElement>(id:string, ctor:{new():T}):T {
  const e=document.getElementById(id);
  if(!(e instanceof ctor)) throw new Error("Missing UI element");
  return e;
}
export function fragment(defaultId:string):string|null {
  try {return decodeURIComponent(location.hash.slice(1))||defaultId;} catch {return null;}
}
