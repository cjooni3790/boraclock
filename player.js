'use strict';
const clockText=date=>[date.getHours(),date.getMinutes(),date.getSeconds()]
  .map(n=>String(n).padStart(2,'0')).join('');

// One outstanding timeout per visible preview. Never spin a 60 Hz RAF loop
// waiting for a slow scene or for the next digit change.
function clockPlayer(surface,button,strings,previousPause,draw) {
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,paused=previousPause??motion.matches,disposed=false;
  let timer,elapsed=0,last=0,due=0,snapshot=new Date();
  const allowed=()=>visible&&!document.hidden&&!paused&&
    (!document.querySelector('dialog[open]')||surface.closest('dialog[open]'));
  function frame(){
    clearTimeout(timer);
    if(disposed)return;
    const active=allowed(), stamp=performance.now();
    if(active&&last)elapsed+=(stamp-last)/1000;
    last=active?stamp:0;
    if(!paused)snapshot=new Date();
    const fast=surface.matches(':hover')||!!surface.closest('dialog');
    const rate=draw(elapsed,snapshot,fast,paused);
    if(!active)return;
    if(rate===0)due=stamp+1000-snapshot.getMilliseconds();
    else {
      const interval=1000/rate;
      due=Math.max(stamp+interval*.5,Math.min(stamp+interval*1.5,due+interval));
    }
    timer=setTimeout(frame,Math.max(1,due-performance.now()));
  }
  function sync(){
    clearTimeout(timer);last=0;due=performance.now();
    if(allowed())frame();
  }
  function setPaused(value){
    paused=value;
    button.setAttribute('aria-pressed',String(value));
    button.setAttribute('aria-label',value?strings.play:strings.pause);
    button.title=value?strings.play:strings.pause;
    sync();
  }
  const changed=e=>setPaused(e.matches);
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
  observer.observe(surface);
  button.onclick=()=>setPaused(!paused);
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('previewVisibility',sync);
  motion.addEventListener('change',changed);
  setPaused(paused);
  frame();
  return {refresh:frame,get paused(){return paused;},dispose(){
    disposed=true;clearTimeout(timer);observer.disconnect();button.onclick=null;
    motion.removeEventListener('change',changed);
    document.removeEventListener('visibilitychange',sync);
    document.removeEventListener('previewVisibility',sync);
  }};
}

function buffer(width,height,scale=1) {
  const canvas=document.createElement('canvas');
  canvas.width=width*scale;canvas.height=height*scale;
  const ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);
  return ctx;
}
function layer(root,width,height,scale=2) {
  const ctx=buffer(width,height,scale);
  root.append(ctx.canvas);
  return ctx;
}
function randomStream(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
function rounded(ctx,x,y,w,h,r,fill){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);
  if(fill){ctx.fillStyle=fill;ctx.fill();}
}
function gradient(ctx,y,h,colors){
  const brush=ctx.createLinearGradient(0,y,0,y+h);
  colors.forEach((color,i)=>brush.addColorStop(i/(colors.length-1),color));
  return brush;
}
function line(ctx,x,y,x2,y2,w,color){
  ctx.strokeStyle=color;ctx.lineWidth=w;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
}
function dot(ctx,x,y,r,color){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
}
function sceneAssets(name,tone){
  switch(name){
    case 'winter':return ['winter','crystals','droplets','bank','mitten'];
    case 'rain':return ['rain','bead'];
    case 'tank':return ['garden-'+tone,'fish0','fish1','fish2'];
    case 'island':return ['sky-'+tone,'land-'+tone];
    case 'classic':return ['small'];
    case 'analog':return ['dial'];
    case 'flip':return ['digits'];
    case 'water':return ['digits','cover'];
    default:return [];
  }
}
function mountClock(surface,pauseButton,options,strings,paused) {
  const {name,tone}=options;
  let player,disposed=false,observer;
  // Don't decode an atlas just because a thumbnail scrolled near the viewport.
  async function load(){
    observer.disconnect();
    const assets={};
    try{
      await Promise.all(sceneAssets(name,tone).map(async id=>{
        const img=new Image();
        img.src='assets/live/'+id+'.png';
        await img.decode();
        assets[id]=img;
      }));
      if(disposed)return;
      const root=document.createElement('span');
      root.className='clock-art '+name;
      const draw=makeClock(root,assets,options);
      surface.replaceChildren(root);
      player=clockPlayer(surface,pauseButton,strings,paused,draw);
      pauseButton.disabled=false;
    }catch(error){
      if(!disposed)console.error('Clock preview',error);
    }
  }
  pauseButton.disabled=true;
  observer=new IntersectionObserver(entries=>{
    if(!disposed&&entries.some(entry=>entry.isIntersecting))load();
  },{rootMargin:'180px'});
  observer.observe(surface);
  return {get paused(){return player?.paused??paused;},dispose(){
    disposed=true;observer.disconnect();player?.dispose();
  }};
}
