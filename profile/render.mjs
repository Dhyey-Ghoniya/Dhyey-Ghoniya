import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(await readFile(path.join(root, 'profile/config.json'), 'utf8'));
let data;
try { data = JSON.parse(await readFile(path.join(root, 'profile/data/github.json'), 'utf8')); } catch { data = null; }
const cardsDir = path.join(root, 'profile/cards');
await mkdir(cardsDir, { recursive: true });
const C = { light: { bg:'#FBF3EC', border:'#EAD3CC', text:'#1E0B0C', muted:'#7A5E5A', shades:['#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'] }, dark: { bg:'#140A0B', border:'#2E1A1C', text:'#FBF3EC', muted:'#A98F8B', shades:['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E'] } };
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt = n => Number(n||0).toLocaleString('en-US');
const stat = data?.totals ?? {commits:124,pullRequests:18,issues:9,stars:42,repos:12,contributions:936,currentStreak:4,longestStreak:21,longestStart:'2025-03-04',longestEnd:'2025-03-24'};
const sample = !data;
const languages = data?.languages?.length ? data.languages.slice(0,5) : [{name:'JavaScript',size:68},{name:'CSS',size:14},{name:'HTML',size:10},{name:'C++',size:8}];
const totalLang = languages.reduce((s,l)=>s+l.size,0)||1;
const langCells = Array.from({length:100},(_,i)=>i < 100 ? i : 0);
const days = data?.calendar;
const cellValues = days?.length ? days.map(d=>d.contributionCount) : Array.from({length:364},(_,i)=>((i*17+i%9*13)%13<4?0:((i*7)%7)));
const maxDay = Math.max(1,...cellValues);
const tileNames = ['JavaScript','React','Vite','Tailwind CSS','React Router','Node.js','Express.js','MongoDB','Mongoose','JWT','Axios','Docker','GitHub Actions','Framer Motion','GSAP','Arduino C++'];
const logoSlug = {'JavaScript':'javascript','React':'react','Vite':'vite','Tailwind CSS':'tailwindcss','React Router':'reactrouter','Node.js':'nodedotjs','Express.js':'express','MongoDB':'mongodb','Mongoose':'mongoose','JWT':'jsonwebtokens','Axios':'axios','Docker':'docker','GitHub Actions':'githubactions','Framer Motion':'framer','GSAP':'greensock','Arduino C++':'arduino'};
function iconPath(slug) { const ident='si'+slug.split(/[^a-z0-9]/i).map(s=>s? s[0].toUpperCase()+s.slice(1):'').join(''); return icons[ident]?.path; }
const fontSource = await readFile(path.join(root, 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'));
const fontCache = new Map();
async function fontData(text) {
  const chars = [...new Set(text)].join('');
  if (!fontCache.has(chars)) fontCache.set(chars, (async()=> (await subsetFont(fontSource, chars, {targetFormat:'woff2'})).toString('base64'))());
  return fontCache.get(chars);
}
function animation(css) { return `<style>@font-face{font-family:JB;src:url(data:font/woff2;base64,${css.font}) format('woff2')}text{font-family:JB,'Courier New',monospace}.card{fill:${css.c.bg};stroke:${css.c.border}}.txt{fill:${css.c.text}}.muted{fill:${css.c.muted}}@keyframes ripple{0%,55%{opacity:1}58%{opacity:0}68%{opacity:0}80%,100%{opacity:1}}.sq{opacity:1;animation:ripple 12s steps(1,end) infinite;animation-delay:var(--d,0s)}@media(prefers-reduced-motion:reduce){.sq{animation:none!important;opacity:1!important}}</style>`; }
function svgWrap(w,h,content,font,c,extra='') { return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${animation({font,c})}${extra}<rect class="card" x="1" y="1" width="${w-2}" height="${h-2}" rx="16"/>${content}</svg>`; }
function revealRect(x,y,size,i,c,rx=2) { return `<rect class="sq" style="--d:${(i%150)*.018}s" x="${x}" y="${y}" width="${size}" height="${size}" rx="${rx}" fill="${c}"/>`; }
function text(x,y,str,size,c,extra='') { return `<text x="${x}" y="${y}" font-size="${size}" fill="${c}" ${extra}>${esc(str)}</text>`; }
async function faceCells(c,font) {
 const {data:raw,info}=await sharp(path.join(root,cfg.photo)).resize(40,40,{fit:'cover',position:'attention'}).removeAlpha().raw().toBuffer({resolveWithObject:true});
 let out='';
 for(let y=0;y<40;y++) for(let x=0;x<40;x++) {const k=(y*40+x)*3, lum=(raw[k]*.299+raw[k+1]*.587+raw[k+2]*.114)/255; const ix=lum>.83?0:lum>.68?1:lum>.50?2:lum>.32?3:4; const bg=lum>.91; out+=revealRect(40+x*7.1,62+y*7.1,5.8, y*40+x, bg?c.bg:c.shades[ix],1.4);}
 return out;
}
function pixelName(name,x,y,c) { const glyph={D:['11110','10001','10001','10001','10001','10001','11110'],h:['10000','10000','10110','11001','10001','10001','10001'],e:['00000','01110','10001','11111','10000','10001','01110'],y:['10001','10001','01010','00100','00100','00100','01000']}; let a='',col=0; for(const ch of name){const g=glyph[ch]||glyph[ch.toLowerCase()]||['11111','10001','00010','00100','00100','00000','00100']; for(let r=0;r<7;r++)for(let q=0;q<5;q++)if(g[r][q]==='1')a+=revealRect(x+(col+q)*15,y+r*15,11,(col+q)*7+r,c.shades[3],2);col+=6;} return a; }
function makeHeader(c,face){let body=`<text x="40" y="37" class="muted" font-size="14">@${esc(cfg.username)} / PROFILE</text><rect x="36" y="58" width="294" height="294" rx="12" fill="${c.bg}" stroke="${c.border}"/>${face}<rect x="355" y="60" width="1" height="300" fill="${c.border}"/>${pixelName(cfg.name,390,92,c)}<text x="390" y="240" class="txt" font-size="19">${esc(cfg.role)}</text><text x="390" y="277" class="muted" font-size="18">${esc(cfg.location)}  ·  BUILDING IN PUBLIC</text><text x="390" y="338" class="muted" font-size="13">SQUARES, SYSTEMS, SMALL ITERATIONS</text>`; return svgWrap(1280,420,body,headerFont,c); }
const headerFont=await fontData(cfg.name+cfg.role+cfg.location+'@ PROFILE BUILDING IN PUBLIC SQUARES SYSTEMS SMALL ITERATIONS');
const faceLight=await faceCells(C.light,C.light), faceDark=await faceCells(C.dark,C.dark);
const output={};
async function save(name,light,dark){const a=path.join(cardsDir,`${name}-light.svg`),b=path.join(cardsDir,`${name}-dark.svg`);await writeFile(a,light);await writeFile(b,dark);output[name]={light:`profile/cards/${name}-light.svg`,dark:`profile/cards/${name}-dark.svg`};}
await save('header',makeHeader(C.light,faceLight),makeHeader(C.dark,faceDark));

const aboutContent=(c,font)=>{let out=text(30,39,'git log --graph',16,c.text);cfg.about.forEach((msg,i)=>{const y=88+i*57, hash=Array.from(msg).reduce((a,ch)=>((a*31+ch.charCodeAt(0))>>>0),7).toString(16).slice(-7);out+=revealRect(50,y-18,9,i,c.shades[3],1)+`<path d="M54 ${y-8}v28" stroke="${c.shades[2]}" stroke-width="2"/>`+text(78,y,`${hash}  ${msg}${i===0?' (HEAD -> main)':''}`,14,c.text)+text(78,y+22,`${cfg.aboutDates?.[i]??'Date not provided'}  ·  ${i===0?'main':'origin/main'}`,11,c.muted);});return svgWrap(1280,300,out,aboutFont,c);};
const aboutText='git log --graph HEAD -> main '+cfg.about.join(' ')+' '+(cfg.aboutDates??[]).join(' ')+' main origin';const aboutFont=await fontData(aboutText);
await save('about',aboutContent(C.light,aboutFont),aboutContent(C.dark,aboutFont));

const stackFont=await fontData('TECH STACK '+tileNames.join(' '));
function stackContent(c){let out=text(30,38,'TECH STACK',15,c.text),i=0;tileNames.forEach((name,n)=>{let x=28+(n%8)*153,y=62+Math.floor(n/8)*116,pathD=iconPath(logoSlug[name]);out+=`<rect x="${x}" y="${y}" width="140" height="98" rx="10" fill="${c.bg}" stroke="${c.border}"/>`+(pathD?`<path d="${pathD}" transform="translate(${x+57} ${y+14}) scale(1.2)" fill="${c.shades[3]}"/>`:`<path d="M${x+62} ${y+22}h16v16h-16zM${x+66} ${y+26}l8 8m0-8l-8 8" fill="none" stroke="${c.shades[3]}" stroke-width="2"/>`)+text(x+70,y+76,name,10,c.text,'text-anchor="middle"')+revealRect(x+3,y+3,8,i++,c.shades[3],2);});return svgWrap(1280,304,out,stackFont,c);}
await save('stack',stackContent(C.light),stackContent(C.dark));

const statFont=await fontData('STATS COMMITS PULL REQUESTS ISSUES STARS REPOS '+Object.values(stat).join('0123456789'));
function statsContent(c){const labels=[['commits',stat.commits],['pull requests',stat.pullRequests],['issues',stat.issues],['stars',stat.stars],['repos',stat.repos]],out0=text(26,34,'GITHUB STATS',14,c.text)+(sample?text(490,34,'SAMPLE DATA',10,c.muted):'');let out=out0;labels.forEach(([label,value],i)=>{let x=36+i*112, base=242, bars=Math.max(2,Math.round(Math.log10(Number(value)+1)*3));out+=text(x,base-bars*24-14,fmt(value),17,c.text)+text(x,276,label.toUpperCase(),9,c.muted);for(let b=0;b<bars;b++)out+=revealRect(x,base-20-b*24,42,((i*9+b)*3),c.shades[Math.min(4,Math.floor(b/Math.max(1,bars/5)))],4);});return svgWrap(630,300,out,statFont,c);}
await save('stats',statsContent(C.light),statsContent(C.dark));

const langFont=await fontData('LANGUAGES '+languages.map(l=>l.name).join(' ')+'0123456789%');
function languageContent(c){let shares=languages.map(l=>({name:l.name,share:l.size/totalLang})),counts=shares.map(x=>Math.floor(x.share*100));let left=100-counts.reduce((a,b)=>a+b,0);for(let i=0;i<left;i++)counts[i%counts.length]++;let out=text(25,35,'LANGUAGES',14,c.text)+(sample?text(500,35,'SAMPLE DATA',10,c.muted):'');let idx=0;for(let y=0;y<10;y++)for(let x=0;x<10;x++){let li=0,t=idx;while(li<counts.length-1&&t>=counts[li]){t-=counts[li];li++;}out+=revealRect(26+x*20,52+y*20,14,idx++,c.shades[Math.min(4,li+1)],2);}shares.forEach((l,i)=>{const x=262+(i%2)*170,y=83+Math.floor(i/2)*51;out+=`<rect x="${x}" y="${y-12}" width="10" height="10" rx="2" fill="${c.shades[Math.min(4,i+1)]}"/>`+text(x+17,y,l.name,10,c.text)+text(x+17,y+16,`${Math.round(l.share*100)}%`,10,c.muted);});return svgWrap(630,300,out,langFont,c);}
await save('languages',languageContent(C.light),languageContent(C.dark));

const streakFont=await fontData('CONTRIBUTIONS CURRENT STREAK LONGEST STREAK CONTRIBUTION CALENDAR 0123456789 dates');
function streakContent(c){let out=text(25,35,'CONTRIBUTION CALENDAR',14,c.text)+(sample?text(1090,35,'SAMPLE DATA',10,c.muted):'');let index=0, cols=52;for(let x=0;x<cols;x++)for(let y=0;y<7;y++){const n=index++,v=cellValues[n]||0, shade=v===0?c.shades[0]:c.shades[Math.min(4,Math.ceil(v/maxDay*4))];out+=revealRect(28+x*19,54+y*19,13,n,shade,2);}const streak=sample?21:longest(data.calendar);for(let n=0;n<Math.min(streak,28);n++){const pos=Math.max(0,cellValues.length-streak+n),x=Math.floor(pos/7),y=pos%7;out+=`<rect x="${28+x*19}" y="${54+y*19}" width="13" height="13" rx="2" fill="none" stroke="${c.text}" stroke-width="1.5"/>`;}out+=text(1035,108,fmt(stat.contributions),24,c.text)+text(1035,128,'TOTAL CONTRIBUTIONS',9,c.muted)+text(1035,174,fmt(data?.streaks?.current??(sample?4:0)),20,c.text)+text(1035,192,'CURRENT STREAK',9,c.muted)+text(1035,236,fmt(streak),20,c.text)+text(1035,255,'LONGEST STREAK',9,c.muted)+text(1035,284,`${data?.streaks?.longestStart??'Mar 04'} — ${data?.streaks?.longestEnd??'Mar 24'}`,9,c.muted);return svgWrap(1280,310,out,streakFont,c);}
function longest(a){let best=0,run=0;for(const d of a){run=d.contributionCount?run+1:0;best=Math.max(best,run);}return best;}
await save('streak',streakContent(C.light),streakContent(C.dark));

const projectFont=await fontData('PROJECTS '+cfg.projects.map(p=>p.name+p.title+p.description+p.language+p.tags.join(' ')).join(' ')+' SAMPLE DATA');
function projectHeader(c){return svgWrap(1280,90,text(30,39,'FEATURED PROJECTS',16,c.text)+text(30,65,'A few things I have shipped, one square at a time.',12,c.muted),projectFont,c);}
function projectCard(c,p,i){const wrapped=[];let line='';for(const word of p.description.split(/\s+/)){if((line+' '+word).trim().length>88&&line){wrapped.push(line);line=word;}else line=(line+' '+word).trim();}if(line)wrapped.push(line);let out=text(20,35,p.name,14,c.text)+wrapped.map((s,j)=>text(20,65+j*17,s,9,c.muted)).join('')+`<circle cx="28" cy="133" r="5" fill="${c.shades[3]}"/>`+text(41,137,p.language,10,c.text);p.tags.forEach((tag,j)=>{const xx=20+j*118;out+=`<rect x="${xx}" y="155" width="108" height="27" rx="7" fill="${c.bg}" stroke="${c.border}"/>`+text(xx+54,173,tag,9,c.text,'text-anchor="middle"');});out+=text(20,236,'OPEN REPOSITORY  ↗',10,c.shades[3]);return svgWrap(630,290,`<rect x="1" y="1" width="628" height="288" rx="15" fill="${c.bg}" stroke="${c.border}"/>${out}`,projectFont,c);}
await save('projects-heading',projectHeader(C.light),projectHeader(C.dark));
for(let i=0;i<cfg.projects.length;i++)await save(`project-${i+1}`,projectCard(C.light,cfg.projects[i],i),projectCard(C.dark,cfg.projects[i],i));

const linkFont=await fontData('LINKS '+cfg.links.map(l=>l.label).join(' '));
function linkCard(c,l,i){let x=20,y=18,slug=l.icon==='email'?null:l.icon,d=slug&&iconPath(slug),out=`<rect x="1" y="1" width="288" height="68" rx="12" fill="${c.bg}" stroke="${c.border}"/>`+(d?`<path d="${d}" transform="translate(24 25) scale(.8)" fill="${c.shades[3]}"/>`:`<path d="M22 24h22v16H22zM22 24l11 9 11-9" fill="none" stroke="${c.shades[3]}" stroke-width="2"/>`)+text(65,44,l.label,14,c.text)+revealRect(3,3,8,i,c.shades[3],2);return svgWrap(290,70,out,linkFont,c);}
for(let i=0;i<cfg.links.length;i++)await save(`link-${i+1}`,linkCard(C.light,cfg.links[i],i),linkCard(C.dark,cfg.links[i],i));

const footFont=await fontData('git push origin main Everything up-to-date');
function footer(c){let out=text(28,43,'$ git push origin main',15,c.text);for(let i=0;i<30;i++)out+=revealRect(28+i*27,62,18,i,c.shades[Math.min(4,Math.floor(i/7)+1)],3);out+=text(880,76,'Everything up-to-date',13,c.muted);return svgWrap(1280,100,out,footFont,c);}
await save('footer',footer(C.light),footer(C.dark));

const images=(name,alt,width)=>`<picture><source media="(prefers-color-scheme: dark)" srcset="${output[name].dark}"><img src="${output[name].light}" alt="${esc(alt)}" width="${width}" style="max-width:100%;height:auto"></picture>`;
const projectLinks=cfg.projects.map((p,i)=>`<a href="${p.url}">${images(`project-${i+1}`,`${p.name}: ${p.description}`,630)}</a>`).join('\n');
const links=cfg.links.map((l,i)=>`<a href="${l.url}">${images(`link-${i+1}`,`${l.label} link`,290)}</a>`).join('\n');
const readme=`${images('header',`${cfg.name} — ${cfg.role} in ${cfg.location}`,1280)}\n\n${images('about','Recent profile activity shown as a Git commit graph',1280)}\n\n${images('stack','Technology stack logos and names in square tiles',1280)}\n\n<table><tr><td width="49%">${images('stats','GitHub commits, pull requests, issues, stars, and repositories',630)}</td><td width="49%">${images('languages','Programming language share grid and legend',630)}</td></tr></table>\n\n${images('streak','GitHub contribution calendar and streak totals',1280)}\n\n${images('projects-heading','Featured projects',1280)}\n\n<table><tr><td width="49%">${projectLinks.split('\n')[0]}</td><td width="49%">${projectLinks.split('\n')[1]}</td></tr><tr><td width="49%">${projectLinks.split('\n')[2]}</td><td width="49%"></td></tr></table>\n\n<table><tr>${links.split('\n').map(s=>`<td width="23%">${s}</td>`).join('')}</tr></table>\n\n${images('footer','git push origin main — Everything up-to-date',1280)}\n\nEmail: [dhyeyghoniya28@gmail.com](mailto:dhyeyghoniya28@gmail.com) · [24cs024@charusat.edu.in](mailto:24cs024@charusat.edu.in)\n`;
await writeFile(path.join(root,'README.md'),readme);
console.log(`Rendered ${Object.keys(output).length} card pairs to profile/cards and README.md${sample?' using labeled sample stats':''}.`);
