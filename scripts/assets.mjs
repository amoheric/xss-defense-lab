import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
const root=new URL("../",import.meta.url);
cpSync(new URL("views",root),new URL("dist/views",root),{recursive:true});
cpSync(new URL("public",root),new URL("dist/public",root),{recursive:true});
const out=new URL("dist/public/assets/gallery/",root);
mkdirSync(out,{recursive:true});
function crc32(buffer){let crc=0xffffffff;for(const v of buffer){crc^=v;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return(crc^0xffffffff)>>>0;}
function chunk(type,data){const t=Buffer.from(type);const len=Buffer.alloc(4);len.writeUInt32BE(data.length);const crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([len,t,data,crc]);}
function image(name,palette,variant){
  const w=640,h=320,raw=Buffer.alloc((w*3+1)*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const xx=x/w,yy=y/h;const r=Math.hypot((xx-.5)*1.8,yy-.5);
    let f=Math.max(0,Math.min(1,.25+xx*.28+yy*.2));
    const grid=(x%32<1||y%32<1);
    const ring=variant===0?Math.abs(r-.28)<.008||Math.abs(r-.4)<.005:variant===1?Math.abs(r-.22)<.012||Math.abs(r-.33)<.009:Math.abs(yy-(.57+.095*Math.sin(xx*11)))<.007||Math.abs(yy-(.70+.085*Math.sin(xx*9)))<.007;
    if(ring)f=.93;else if(grid)f=Math.min(1,f+.08);
    const i=y*(w*3+1)+1+x*3;
    for(let c=0;c<3;c++)raw[i+c]=Math.round(palette[0][c]*(1-f)+palette[1][c]*f);
  }
  const head=Buffer.alloc(13);head.writeUInt32BE(w);head.writeUInt32BE(h,4);head[8]=8;head[9]=2;
  writeFileSync(new URL(name+".png",out),Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",head),chunk("IDAT",deflateSync(raw)),chunk("IEND",Buffer.alloc(0))]));
}
image("atlas",[[7,22,42],[58,220,172]],0);
image("orbit",[[15,17,48],[134,154,249]],1);
image("horizon",[[14,23,32],[240,147,70]],2);
