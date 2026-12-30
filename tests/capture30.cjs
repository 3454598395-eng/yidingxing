'use strict';
// Optional raw run recording for journey30.cjs. Capture only this tab, never the desktop.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
module.exports=async(p,dir,part)=>{
 const tmp=fs.mkdtempSync(path.join(dir,'clip-')),frames=[];
 const cd=await p.context().newCDPSession(p);
 cd.on('Page.screencastFrame',f=>{
   cd.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});
   const name=String(frames.length).padStart(6,'0')+'.jpg';
   fs.writeFileSync(path.join(tmp,name),Buffer.from(f.data,'base64'));frames.push({name,t:f.metadata.timestamp});
 });
 await cd.send('Page.startScreencast',{format:'jpeg',quality:91,everyNthFrame:1});
 return async()=>{
   await p.waitForTimeout(800);await cd.send('Page.stopScreencast');await p.waitForTimeout(120);await cd.detach();
   if(frames.length<15)throw Error('未录到操作序列');
   const row=f=>"file '"+f.name+"'\noption framerate 1000\n";
   fs.writeFileSync(path.join(tmp,'input.txt'),frames.map((f,i)=>row(f)+'duration '+(i+1<frames.length?Math.max(.001,frames[i+1].t-f.t).toFixed(4):.9)+'\n').join('')+row(frames.at(-1)));
   execFileSync('ffmpeg',['-loglevel','error','-y','-f','concat','-safe','0','-i','input.txt','-vf','fps=30,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','17','-movflags','+faststart',path.join(dir,part+'.mp4')],{cwd:tmp});
   console.log('recorded',part,frames.length,'frames from Chrome');
   fs.rmSync(tmp,{recursive:true,force:true});
 };
};
