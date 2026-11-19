import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { mkdir, access, copyFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here=dirname(fileURLToPath(import.meta.url)); const root=resolve(here,'../..');
const require=createRequire(resolve(root,'apps/client/package.json'));const {chromium}=require('playwright');
const port=Number(process.env.GARDEN_PREVIEW_PORT||4187);let child;
try {
  try {await fetch(`http://127.0.0.1:${port}/`)} catch {child=spawn(process.execPath,[resolve(here,'server.mjs')],{env:{...process.env,GARDEN_PREVIEW_PORT:String(port)},stdio:'ignore'});for(let n=0;n<50;n++){await new Promise(r=>setTimeout(r,100));try{await fetch(`http://127.0.0.1:${port}/`);break}catch{}}}
  const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';let executablePath;try{await access(chrome);executablePath=chrome}catch{}
  const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});
  try {
    const out=resolve(root,'docs/garden/screens-g2');await mkdir(out,{recursive:true});
    try { await access(resolve(out,'before-phaseC0.png')); }
    catch { try { await copyFile(resolve(out,'g2-random.png'),resolve(out,'before-phaseC0.png')); } catch {} }
    const page=await browser.newPage({viewport:{width:1920,height:1190},deviceScaleFactor:1});
    await page.goto(`http://127.0.0.1:${port}/`,{waitUntil:'networkidle'});
    await page.evaluate(()=>{
      document.body.style.margin='0';document.body.style.padding='0';
      const wrap=document.querySelector('.wrap');wrap.style.maxWidth='none';wrap.style.width='1920px';wrap.style.margin='0';
      const box=document.querySelector('#sceneBox');box.style.maxWidth='none';box.style.width='1920px';box.style.overflow='visible';
      const z=document.querySelector('#zoom');z.value='1';z.dispatchEvent(new Event('change'));
    });
    const saveScene=async name=>{
      const diagnostics=await page.locator('#scene').evaluate(canvas=>{
        const rgb=canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,canvas.width,canvas.height).data;
        const flatRun=fromRight=>{let count=0;for(let n=0;n<canvas.width;n++){const x=fromRight?canvas.width-1-n:n;let flat=true;const i=x*4,first=[rgb[i],rgb[i+1],rgb[i+2]];for(let y=1;y<canvas.height;y++){const j=(y*canvas.width+x)*4;if(rgb[j]!==first[0]||rgb[j+1]!==first[1]||rgb[j+2]!==first[2]){flat=false;break;}}if(!flat)break;count++;}return count;};
        const layout=window.GARDEN_G2.layout,stats=window.gardenSceneStats();
        return {width:canvas.width,height:canvas.height,flat_left:flatRun(false),flat_right:flatRun(true),slot_counts:stats.slot_counts,
          expected_width:layout.scene_width,expected_height:layout.scene_height,pot_count:layout.pot_count,
          last_cell_right:stats.last_cell_right,right_pillar_x:stats.right_pillar_x};
      });
      if(diagnostics.width!==diagnostics.expected_width||diagnostics.height!==diagnostics.expected_height)throw new Error(`${name}: canvas ${diagnostics.width}x${diagnostics.height}, expected ${diagnostics.expected_width}x${diagnostics.expected_height}`);
      if(diagnostics.flat_left>16||diagnostics.flat_right>16)throw new Error(`${name}: flat edge band left/right ${diagnostics.flat_left}/${diagnostics.flat_right}px exceeds 16px`);
      if(diagnostics.slot_counts.some(n=>n!==diagnostics.pot_count)||diagnostics.last_cell_right>diagnostics.width||diagnostics.right_pillar_x<0)throw new Error(`${name}: layout does not fit all configured pots and right pillar: ${JSON.stringify(diagnostics)}`);
      const dataUrl=await page.locator('#scene').evaluate(canvas=>canvas.toDataURL('image/png'));
      await writeFile(resolve(out,name),Buffer.from(dataUrl.slice(dataUrl.indexOf(',')+1),'base64'));
      return diagnostics;
    };
    const sceneDiagnostics={};
    for(const mode of ['random','lv1-12','lv100']){
      await page.evaluate(mode=>window.gardenSetScenario(mode),mode);await page.waitForTimeout(900);
      sceneDiagnostics[mode]=await saveScene(`g2-${mode}.png`);
    }
    // Focused 1x check for an empty Căn Mộc pot; clear animation is allowed to finish.
    await page.evaluate(()=>window.gardenSetScenario('lv1-12'));await page.waitForTimeout(250);
    const sceneBoxForClick=await page.locator('#scene').boundingBox();
    await page.mouse.click(sceneBoxForClick.x+224,sceneBoxForClick.y+250);
    await page.locator('#selPot').selectOption('pot-g3a-can-moc');
    await page.locator('#aClear').click();await page.waitForTimeout(750);
    const emptyData=await page.locator('#scene').evaluate(canvas=>canvas.toDataURL('image/png'));
    await writeFile(resolve(out,'g2-empty-can-moc-review.png'),Buffer.from(emptyData.slice(emptyData.indexOf(',')+1),'base64'));
    await copyFile(resolve(out,'g2-random.png'),resolve(out,'after-phaseC0.png'));
    const crop=await browser.newPage({viewport:{width:1920,height:1190},deviceScaleFactor:4});
    await crop.goto(`http://127.0.0.1:${port}/`,{waitUntil:'networkidle'});
    await crop.evaluate(()=>{
      document.body.style.margin='0';document.body.style.padding='0';
      const wrap=document.querySelector('.wrap');wrap.style.maxWidth='none';wrap.style.width='1920px';wrap.style.margin='0';
      const box=document.querySelector('#sceneBox');box.style.maxWidth='none';box.style.width='1920px';box.style.overflow='visible';
      const z=document.querySelector('#zoom');z.value='1';z.dispatchEvent(new Event('change'));window.gardenSetScenario('random');window.scrollTo(0,document.querySelector('#scene').getBoundingClientRect().top+window.scrollY);
    });
    await crop.waitForTimeout(900);
    const sceneBox=await crop.locator('#scene').boundingBox();
    await crop.screenshot({path:resolve(out,'g2-crop-ledge-pot-lantern-4x.png'),clip:{x:sceneBox.x,y:sceneBox.y,width:640,height:400},scale:'device'});
    await page.locator('#tab-depth').click();await page.waitForTimeout(1200);
    const depthDiagnostics={};
    const depthOwnedBrownDiagnostics={};
    for(const zone of ['shallow','deep','abyss']){
      await page.locator('#depthZone').selectOption(zone);await page.waitForTimeout(500);
      const d=await page.locator('#depthScene').evaluate(canvas=>({width:canvas.width,height:canvas.height,ready:canvas.width===1920&&canvas.height>0}));
      if(!d.ready)throw new Error(`depth-${zone}: canvas not rendered (${d.width}x${d.height})`);
      const brownCheck=await page.evaluate(()=>window.gardenDepthOwnedBrownCheck());
      depthOwnedBrownDiagnostics[zone]=brownCheck;
      if(!brownCheck.pass||brownCheck.brown_pixels_outside_pot_bbox_6px!==0)throw new Error(`depth-${zone}: owned brown pixels extend outside pot bbox +6px: ${JSON.stringify(brownCheck)}`);
      const data=await page.locator('#depthScene').evaluate(canvas=>canvas.toDataURL('image/png'));
      await writeFile(resolve(out,`depth-${zone}.png`),Buffer.from(data.slice(data.indexOf(',')+1),'base64'));
      depthDiagnostics[zone]=d;
    }
    await writeFile(resolve(out,'depth-scene-diagnostics.json'),JSON.stringify({phase:'C post-review',brown_pixels_outside_pot_bbox_6px:depthOwnedBrownDiagnostics},null,2)+'\n');
    await page.locator('#showEntrance').click();await page.waitForTimeout(1500);
    const depthAssets=await page.evaluate(()=>window.gardenDepthStatus());
    const missingDepthAssets=depthAssets.filter(x=>!x.width);
    if(missingDepthAssets.length)throw new Error(`depth assets failed to load: ${JSON.stringify(missingDepthAssets)}`);
    const entranceData=await page.locator('#depthScene').evaluate(canvas=>canvas.toDataURL('image/png'));
    await writeFile(resolve(out,'depth-entrance.png'),Buffer.from(entranceData.slice(entranceData.indexOf(',')+1),'base64'));
    await page.locator('#playRoots').click();await page.waitForTimeout(250);
    const rootsData=await page.locator('#depthScene').evaluate(canvas=>canvas.toDataURL('image/png'));
    await writeFile(resolve(out,'depth-transition-roots.png'),Buffer.from(rootsData.slice(rootsData.indexOf(',')+1),'base64'));
    await browser.close();
    const ref=resolve(root,'.ai/design/gpt-redo/ref/garden-preview-v1-issues.png');
    await copyFile(ref,resolve(out,'before-garden-preview-v1-issues.png'));
    const py=`from PIL import Image,ImageDraw\na=Image.open(r'${resolve(out,'before-phaseC0.png')}').convert('RGB')\nb=Image.open(r'${resolve(out,'after-phaseC0.png')}').convert('RGB')\nw,h=960,595\na.thumbnail((w,h),Image.Resampling.LANCZOS); b.thumbnail((w,h),Image.Resampling.LANCZOS)\nout=Image.new('RGB',(w*2,h+34),(24,20,16)); out.paste(a,((w-a.width)//2,34));out.paste(b,(w+(w-b.width)//2,34))\nd=ImageDraw.Draw(out); d.text((12,10),'Before · G2 phase C0',fill='white');d.text((w+12,10),'After · G2 phase C0',fill='white')\nout.save(r'${resolve(out,'before-after-phaseC0.png')}')`;
    const result=spawnSync('python3',['-c',py],{cwd:root,encoding:'utf8'});if(result.status!==0)throw new Error(result.stderr||'comparison rendering failed');
    console.log(JSON.stringify({screenshots:['before-phaseC0.png','after-phaseC0.png','g2-lv1-12.png','g2-lv100.png','g2-empty-can-moc-review.png','g2-crop-ledge-pot-lantern-4x.png','depth-shallow.png','depth-deep.png','depth-abyss.png','depth-entrance.png','depth-transition-roots.png','depth-scene-diagnostics.json','before-after-phaseC0.png'],sceneDiagnostics,depthDiagnostics,depthOwnedBrownDiagnostics,depthAssets},null,2));
  } finally {await browser.close().catch(()=>{})}
} finally {if(child)child.kill()}
