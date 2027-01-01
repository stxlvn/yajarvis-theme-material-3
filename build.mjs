// node build.mjs → theme.json и theme.css в корне (тёмная, их читает каталог панели)
// и dist/: jarvis-theme.zip (тёмная) и material-3-light.zip (светлая) для релиза.
import fs from "node:fs"; import zlib from "node:zlib";
const read=f=>fs.readFileSync(new URL(f,import.meta.url),"utf8");
const pal=JSON.parse(read("src/palette.json")), icons=JSON.parse(read("src/icons.json")), src=read("src/theme.css")+read("src/theme-extra.css")+read("src/player.css");
// Вес двух id: правила темы сильнее правил панели без !important, а между собой спорят по обычным законам.
const UP=":not(#m#m)";
const split=(s,by)=>{const out=[];let d=0,q="",cur="";for(const c of s){if(q){if(c===q)q=""}else if(c==='"'||c==="'")q=c;else if("([".includes(c))d++;else if(")]".includes(c))d--;if(!d&&!q&&c===by){out.push(cur);cur=""}else cur+=c}out.push(cur);return out.map(x=>x.trim()).filter(Boolean)};
function rules(css){const out=[];let i=0;while(i<css.length){const b=css.indexOf("{",i);if(b<0)break;let d=1,j=b+1;for(;d&&j<css.length;j++){if(css[j]==="{")d++;else if(css[j]==="}")d--}if(d)throw new Error("Нет закрывающей скобки: "+css.slice(i,i+80));out.push([css.slice(i,b).trim(),css.slice(b+1,j-1).trim()]);i=j}return out}
const emit=css=>rules(css).map(([head,body])=>/^@(media|supports|container)/.test(head)?`${head}{${emit(body)}}`:head.startsWith("@")?`${head}{${body.replace(/\s+/g," ")}}`
  :`${split(head,",").map(s=>s.startsWith("&")?"html"+UP+s.slice(1):UP+" "+s).join(",")}{${split(body,";").map(x=>x.replace(/\s+/g," ").replace(/^([\w-]+)\s*:\s*/,"$1:")).join(";")}}`).join("\n");
const {name,author,icons:set}=icons;
function crc(b){let c=~0;for(const x of b){c^=x;for(let k=0;k<8;k++)c=c>>>1^(c&1?0xedb88320:0)}return ~c>>>0}
function zip(files){const parts=[],dir=[];let at=0;for(const [n,t] of files){const nb=Buffer.from(n),raw=Buffer.from(t),data=zlib.deflateRawSync(raw,{level:9}),h=Buffer.alloc(30);
  h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt16LE(8,8);h.writeUInt32LE(0x5c9f0000,10);h.writeUInt32LE(crc(raw),14);h.writeUInt32LE(data.length,18);h.writeUInt32LE(raw.length,22);h.writeUInt16LE(nb.length,26);
  const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);h.copy(c,6,4,30);c.writeUInt32LE(at,42);dir.push(c,nb);parts.push(h,nb,data);at+=30+nb.length+data.length}
  const d=Buffer.concat(dir),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50);e.writeUInt16LE(files.length,8);e.writeUInt16LE(files.length,10);e.writeUInt32LE(d.length,12);e.writeUInt32LE(at,16);return Buffer.concat([...parts,d,e])}
// Свои SVG в CSS темы запрещены, поэтому стрелку списка, волну и значок громкости рисуем маленькими PNG: f(x,y) — закрашена ли точка.
function png(w,h,k,hex,f){const W=w*k,H=h*k,rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),raw=Buffer.alloc((W*4+1)*H),q=[.125,.375,.625,.875];for(let y=0;y<H;y++)for(let x=0;x<W;x++){let a=0;for(const sy of q)for(const sx of q)if(f((x+sx)/k,(y+sy)/k))a++;const o=y*(W*4+1)+1+x*4;raw[o]=rgb[0];raw[o+1]=rgb[1];raw[o+2]=rgb[2];raw[o+3]=Math.round(a*255/16)}
  const ch=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),o=Buffer.alloc(8+d.length+4);o.writeUInt32BE(d.length);b.copy(o,4);o.writeUInt32BE(crc(b),8+d.length);return o},ih=Buffer.alloc(13);ih.writeUInt32BE(W,0);ih.writeUInt32BE(H,4);ih[8]=8;ih[9]=6;
  return "url(data:image/png;base64,"+Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch("IHDR",ih),ch("IDAT",zlib.deflateSync(raw,{level:9})),ch("IEND",Buffer.alloc(0))]).toString("base64")+")"}
const arrow=hex=>png(24,24,2,hex,(x,y)=>y>=10&&y<=15&&Math.abs(x-12)<=15-y);
// Волна M3: длина 40, размах 3, толщина 4.
const wave=png(40,10,3,"#000000",(x,y)=>{const p=2*Math.PI/40,s=3*p*Math.cos(x*p);return Math.abs(y-5-3*Math.sin(x*p))/Math.hypot(1,s)<=2});
const volume=png(24,24,3,"#000000",(x,y)=>x>=5&&x<=14&&(x<=9?y>=9&&y<=15:Math.abs(y-12)<=3+(x-9))||x>=16&&Math.hypot(x-14,y-12)<=4.5);
const SHOTS=scheme=>["home","player","settings","voices","phone"].map(n=>`https://raw.githubusercontent.com/stxlvn/yajarvis-theme-material-3/main/screenshots/${scheme}-${n}.png`);
export const out={};
for(const scheme of ["dark","light"]){const c=pal[scheme],title=scheme==="dark"?"Material 3, тёмная":"Material 3, светлая",id="material-3-"+scheme;
  const vars={"--bg0":c.surface,"--bg":c["surface-container-low"],"--card":c["surface-container"],"--side-bg":c.surface,"--chat-bg":c["surface-container"],"--soft":c["surface-container"],"--raise":c["surface-container-high"],"--raise2":c["surface-container-highest"],
    "--fg":c["on-surface"],"--fg2":c["on-surface-variant"],"--fg3":c["on-surface-variant"],"--ink2":c["on-surface"],"--line":c["outline-variant"],"--line2":c["outline-variant"],"--line3":c.outline,"--soft-line":c["outline-variant"],
    "--acc":c.primary,"--on-acc":c["on-primary"],"--acc-ink":c.primary,"--acc-soft":c["secondary-container"],"--ok":c.ok,"--ok-soft":c["ok-container"],"--warn":c.warn,"--bad":c.error,"--bad-soft":c["error-container"],"--bg-glow":"rgb(0 0 0 / 0)","--radius":"12px"};
  // Цвета, которые есть в палитре панели, берём из неё: сменили акцент в редакторе — тема идёт за ним.
  const link={primary:"--acc","on-primary":"--on-acc",surface:"--bg0","surface-container-low":"--bg","surface-container":"--card","surface-container-high":"--raise","surface-container-highest":"--raise2","on-surface":"--fg","on-surface-variant":"--fg2","outline-variant":"--line",outline:"--line3",error:"--bad","error-container":"--bad-soft","secondary-container":"--acc-soft",ok:"--ok","ok-container":"--ok-soft",warn:"--warn"};
  const roles=Object.entries(c).filter(([k])=>src.includes(`var(--md-${k})`)).map(([k,v])=>`--md-${k}:${link[k]?`var(${link[k]})`:v}`).join(";");
  const css=(`&{${roles};--md-arrow:${arrow(c["on-surface-variant"])};--md-wave:${wave};--md-volume:${volume}}\n`+src).replace(/\/\*[\s\S]*?\*\//g,"");
  const body=emit(css.replace(/\/\*[\s\S]*?\*\//g,"")).replace(/@(dark|light)-only\b/g,"");
  // Предел панели — 64 КБ, поэтому имена короче, а повторы наведения и толщины шрифта вынесены в переменные.
  const tint=(on,base)=>`color-mix(in srgb,var(--md-${on}) 8%,${base})`, HOV={hs:tint("on-surface","transparent"),hv:tint("on-surface-variant","transparent"),h2:tint("on-secondary-container","var(--md-secondary-container)")};
  const tight=x=>Object.entries(HOV).reduce((t,[k,v])=>t.replaceAll(v,`var(--${k})`),x).replace("--HOV:0",Object.entries(HOV).map(([k,v])=>`--${k}:${v}`).join(";"));
  const roleName={primary:"pri",secondary:"sec",tertiary:"ter",surface:"srf"};
  const short=x=>tight(x).replace(/--md-([a-z-]*?)container/g,"--md-$1c").replaceAll("--md-on-surface-variant","--md-on-sv").replaceAll("--md-outline-variant","--md-line")
    .replace(/--md-(on-|inverse-on-|inverse-)?(primary|secondary|tertiary|surface)/g,(m,a="",b)=>"--md-"+a+roleName[b]).replaceAll("-c-highest","-c4").replaceAll("-c-high","-c3").replace(/--md-([a-z0-9-]+)/g,(m,a)=>"--m"+a.replaceAll("-",""))
    .replace(/font-variation-settings:"wght" (\d+)/g,"--w:$1").replaceAll("letter-spacing:","--l:").replace("--WGHT:0",'font-weight:var(--w);font-variation-settings:"wght" var(--w);letter-spacing:var(--l,normal)').replace(/\[class\*="([\w-]+)"\]/g,"[class*=$1]").replaceAll("transparent","#0000");
  const head=`/* ${title}. Собрано из src/: github.com/stxlvn/yajarvis-theme-material-3. Цвета: pri, sec, ter, srf — primary, secondary, tertiary, surface; c — container. Токены material-web и значки Material Symbols: Google, Apache 2.0. */\n`;
  const theme={id,name:title,author:"stxlvn",scheme,vars,backdrop_blur:0,bg_opacity:0.28,font:"Roboto",screenshots:SHOTS(scheme),style:{controls_radius:20,border:0,shadow:"none",buttons:"flat",background:"plain"}};
  const full=head+short(body); if(Buffer.byteLength(full)>65536) throw new Error("CSS больше 64 КБ: "+Buffer.byteLength(full)); if(full.includes("\\")) throw new Error("В CSS есть обратная черта");
  const files=[["theme.json",JSON.stringify(theme,null,2)],["theme.css",full],["icons.json",JSON.stringify({name,author,icons:set})]];
  const file=new URL(scheme==="dark"?"dist/jarvis-theme.zip":"dist/material-3-light.zip",import.meta.url);fs.mkdirSync(new URL("dist/",import.meta.url),{recursive:true});fs.writeFileSync(file,zip(files));
  if(scheme==="dark") for(const [n,t] of files.slice(0,2)) fs.writeFileSync(new URL(n,import.meta.url),t.trimEnd()+"\n");
  out[scheme]={theme,css:full}; console.log(id,"css",Buffer.byteLength(full),"zip",fs.statSync(file).size);
}
