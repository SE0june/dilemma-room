// Makes an update for the apps people already have.
//   node make.mjs <game folder> <version> [update folder]
// <game folder> is the new "game" folder (index.html, js, fonts, audio, monsters).
// Writes latest.json and, in f/, every file that at least one installer does not have yet. Commit both, and the apps
// pick it up the next time they are opened. app-<version>.json lists what each installer contains: never delete those
// or anything in f/. Set SHELL_LEVEL only when the game needs a newer app; older apps then show a download button.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import{fileURLToPath}from'node:url';
const[,,game,version,out=path.dirname(fileURLToPath(import.meta.url))]=process.argv;if(!fs.existsSync(path.join(game||'','index.html'))||!/^\d+\.\d+\.\d+$/.test(version||'')){console.error('node make.mjs <game folder> <version>');process.exit(1);}
const read=f=>JSON.parse(fs.readFileSync(path.join(out,f),'utf8')),files={},num=v=>v.split('.').reduce((n,x)=>n*1e5+ +x,0);
const walk=p=>{for(const e of fs.readdirSync(path.join(game,p),{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1)){const k=p?p+'/'+e.name:e.name;if(e.isDirectory())walk(k);else{const b=fs.readFileSync(path.join(game,k));files[k]=[crypto.createHash('sha256').update(b).digest('hex'),b.length];}}};walk('');
if(fs.existsSync(path.join(out,'latest.json'))&&num(read('latest.json').version)>=num(version)){console.error('The version must be newer than '+read('latest.json').version);process.exit(1);}
const apps=fs.readdirSync(out).filter(f=>/^app-.+\.json$/.test(f)).map(f=>new Set(Object.values(read(f).files).map(v=>v[0]))),shell=+(process.env.SHELL_LEVEL||1);if(!apps.length){console.error('app-<version>.json is missing');process.exit(1);}
let n=0,size=0;fs.mkdirSync(path.join(out,'f'),{recursive:true});for(const[k,[h,s]]of Object.entries(files)){if(apps.every(a=>a.has(h)))continue;const f=path.join(out,'f',h);if(fs.existsSync(f))continue;fs.copyFileSync(path.join(game,k),f);n++;size+=s;console.log('new',k,s);}
fs.writeFileSync(path.join(out,'latest.json'),`{"v":1,"version":"${version}","shell":${shell},"files":{\n`+Object.entries(files).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}}\n');
console.log(version,Object.keys(files).length,'files,',n,'to upload,',(size/1e6).toFixed(1)+' MB');
