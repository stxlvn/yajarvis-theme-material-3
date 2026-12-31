// Берёт рисунки Material Symbols Rounded (Google, Apache 2.0) и кладёт их в src/icons.json.
// «имя» — контур и заливка, «имя!» — один рисунок, «имя+» — только заливка.
import fs from "node:fs";
const map=JSON.parse(fs.readFileSync("src/icons-map.json","utf8"));
const all=new Set(fs.readFileSync(process.argv[2],"utf8").split(/\r?\n/));
const pick=(...n)=>n.find(x=>all.has(x));
const want={}; const ask=new Set();
for(const [icon,raw] of Object.entries(map)){ const n=raw.replace(/[!+]$/,"");
  const line=pick(n+"-outline-rounded",n+"-outline",n+"-rounded",n), fill=pick(n+"-rounded",n);
  if(!fill){console.log("нет",icon,n);continue}
  want[icon]=/\+$/.test(raw)?[fill]:/!$/.test(raw)?[pick(n+"-rounded",n)]:line===fill?[fill]:[line,fill]; want[icon].forEach(x=>ask.add(x)); }
const got={}; const list=[...ask];
for(let i=0;i<list.length;i+=60){ const r=await(await fetch("https://api.iconify.design/material-symbols.json?icons="+list.slice(i,i+60).join(","))).json();
  const get=n=>r.icons[n]?.body??(r.aliases?.[n]?get(r.aliases[n].parent):undefined); for(const n of list.slice(i,i+60)) got[n]=get(n); }
const icons={};
for(const [icon,n] of Object.entries(want)){ const d=n.map(x=>{const b=got[x]; if(!b){console.log("пусто",icon,x);return ""} return b.replaceAll(' fill="currentColor"',"")});
  icons[icon]=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">${d[0]}${d[1]?d[1].replace("<path","<path opacity=\"0\""):""}</svg>`; if((d.join("").match(/<path/g)||[]).length!==n.length) console.log("фигур не столько",icon,d); }
fs.writeFileSync("src/icons.json",JSON.stringify({name:"Material Symbols Rounded",author:"Google",icons},null,1)); console.log(Object.keys(icons).length,"иконок",fs.statSync("src/icons.json").size,"байт");
