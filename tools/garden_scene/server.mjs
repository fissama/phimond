import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));
const root=resolve(here,'../..');
const assetRoots=['garden-a','garden-b','garden-c','garden-d'].map(x=>join(root,'art/src/hd2d',x));
const port=Number(process.env.GARDEN_PREVIEW_PORT||4187);
const manifests=await Promise.all(assetRoots.map(async x=>JSON.parse(await readFile(join(x,'manifest.json'),'utf8'))));
const lookup=new Map();
for(let i=0;i<manifests.length;i++) for(const a of manifests[i].assets) lookup.set(a.id,join(assetRoots[i],a.file));
// Alias used by the preview UI; resolve to the reviewed v2 atlas in the manifest.
lookup.set('fx-seat-candidate',join(assetRoots[2],'fx-seat/final.png'));
lookup.set('fx-seat-collar-SL-v3',join(assetRoots[2],'fx-seat/candidate-collar-SL-v3.png'));
const files={'/':join(here,'index.html'),'/index.html':join(here,'index.html'),'/before':join(root,'.ai/design/gpt-redo/ref/garden-preview-v1.html'),'/garden_scene.config.json':join(here,'garden_scene.config.json')};
http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/garden-config.js'){
      const config=await readFile(join(here,'garden_scene.config.json'),'utf8');
      res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});
      const obj=JSON.parse(config);
      obj.seeds=manifests[2].assets.find(x=>x.id==='seeds');
      obj.fxSeat=manifests[2].assets.find(x=>x.id==='fx-seat');
      obj.fxSeatCandidate=manifests[2].assets.find(x=>x.id==='fx-seat-collar-SL-v3');
      obj.fxBig=manifests[2].assets.find(x=>x.id==='fx-big');
      obj.fxBigAnim=JSON.parse(await readFile(join(assetRoots[2],'fx-big/anim.json'),'utf8'));
      obj.assets=Object.fromEntries(manifests[0].assets.map(a=>[a.id,{px:a.px,pivot:a.pivot,status:a.status,approved:a.approved}]));
      res.end('window.GARDEN_G2='+JSON.stringify(obj)+';');return;
    }
    const match=url.pathname.match(/^\/a\/([a-z0-9-]+)\.png$/);
    const path=match?lookup.get(match[1]):files[url.pathname];
    if(!path){res.writeHead(404);res.end('Not found');return;}
    const data=await readFile(path);res.writeHead(200,{'Content-Type':match?'image/png':url.pathname.endsWith('.json')?'application/json':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(data);
  } catch(error){res.writeHead(500);res.end('Preview failed');console.error(error);}
}).listen(port,'127.0.0.1',()=>console.log(`Garden preview http://127.0.0.1:${port}/`));
