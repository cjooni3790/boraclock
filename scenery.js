'use strict';

function rainGlass(root,bead){
  const ctx=layer(root,404,132);
  const fixed=layer(root,404,132);
  const random=randomStream(386);
  const drops=Array.from({length:180},()=>[random()*404,random(),random(),random()]);
  const draw=(c,x,y,r)=>c.drawImage(bead,x-1.1*r,y-1.4*r,2.2*r,2.8*r);
  for(const [x,y,size] of drops.slice(107))draw(fixed,x,y*132,.5+size*size*1.85);
  return t=>{
    ctx.clearRect(0,0,404,132);
    ctx.beginPath();
    for(let i=0;i<85;i++){
      const [x,offset,size,speed]=drops[i];
      const y=(offset*155+t*(105+138*speed))%155-12;
      const length=4+size*9;
      ctx.moveTo(x,y);ctx.lineTo(x-.19*length,y+length);
    }
    ctx.strokeStyle='#d0e4ff46';ctx.lineWidth=.48;ctx.stroke();
    for(let i=85;i<107;i++){
      const [base,offset,size,speed]=drops[i];
      const age=(offset+t*(.064+.1*speed))%1;
      const y=168*(age-.035*Math.sin(age*8*Math.PI))-10;
      const x=base+Math.sin(y*.1+base*18)*.9;
      line(ctx,x,y,x+.8,y-6-16*speed,1.2,'#d0e4ff37');
      draw(ctx,x,y,1+size*size*1.85);
    }
  };
}

function snowField(root){
  const ctx=layer(root,352,136);
  const random=randomStream(147);
  const flakes=Array.from({length:182},()=>[random(),random(),random()**2,2+random()*7,random()*Math.PI*2]);
  function glow(color){
    const c=buffer(48,48);
    const brush=c.createRadialGradient(24,24,0,24,24,24);
    brush.addColorStop(0,color);brush.addColorStop(1,'transparent');
    c.fillStyle=brush;c.fillRect(0,0,48,48);return c.canvas;
  }
  const smoke=glow('#fffcf733'),soft=glow('#ffffffee');
  return t=>{
    ctx.clearRect(0,0,352,136);
    for(let i=0;i<15;i++){
      const age=(i/15+t*.23)%1,r=2+9*age;
      const x=283.36+age*(16+5*Math.sin(t*1.5-age*5)),y=35.77-age*46;
      ctx.drawImage(smoke,x-r,y-r*1.24,2*r,2.48*r);
    }
    for(const [u,v,d,s,p] of flakes){
      const speed=10+41*d, r=.34+.94*d;
      const x=(u*364+t*speed*.16+s*Math.sin(t*(.7+d)+p)+7*Math.sin(t*.41)+364)%364-6;
      const y=(v*146+t*speed)%146-5;
      if(d>.84)ctx.drawImage(soft,x-2.45*r,y-2.55*r,4.9*r,5.1*r);
      else dot(ctx,x,y,r,d>.24?'#fff':'#def0ff9f');
    }
  };
}

// WinterWindow.Wipe in native panel coordinates. Sweep all intermediate
// contact points so the mitten leaves a continuous trail after a late frame.
function wipePose(t){
  const pass=Math.min(3,Math.max(0,t-.52)),s=Math.sin(Math.PI*pass);
  let x=176-133*Math.cos(Math.PI*pass),y=123-34*pass-6*s*s;
  if(t<.52){const u=(1-t/.52)**2;x+=25*u;y+=75*u;}
  if(t>3.52){const u=((t-3.52)/.48)**2;x+=107*u;y+=80*u;}
  return [x,y,(6*s+9*(x/352-.5))*Math.PI/180];
}

function frostGlass(root,assets,step){
  const w=352,h=136;
  const ice=layer(root,w,h),glove=layer(root,w,h);
  const scratch=buffer(w,h,2),mask=buffer(w,h),pixels=mask.createImageData(w,h);
  const initial=[0,91.45,93.7][step];
  const growth=new Float32Array(w*h);
  const random=randomStream(119);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const noise=4*Math.sin(.13*x+.11*y)+2*Math.sin(.47*x-.22*y)+4*random();
    growth[y*w+x]=Math.min(73,25+1.25*Math.min(x,w-x,y,h-y)+noise);
  }
  let previous=-1;
  return t=>{
    const phase=(initial+t)%94,wiping=phase>=90;
    if(!wiping&&phase>=previous&&phase-previous<.32)return false;
    if(!wiping||previous<90||phase<previous){
      scratch.clearRect(0,0,w,h);
      scratch.drawImage(assets.crystals,0,0,w,h);
      if(!wiping){
        for(let i=0;i<growth.length;i++)pixels.data[i*4+3]=255*(phase-growth[i])/16;
        mask.putImageData(pixels,0,0);
        scratch.globalCompositeOperation='destination-in';
        scratch.drawImage(mask.canvas,0,0);
      }
      scratch.globalCompositeOperation='destination-over';
      scratch.drawImage(assets.bank,0,15*(1-Math.sqrt(Math.min(1,phase/90))),w,h);
      scratch.globalCompositeOperation='source-over';
    }
    glove.clearRect(0,0,w,h);
    if(wiping){
      scratch.globalCompositeOperation='destination-out';
      for(let k=previous>=90&&previous<=phase?previous:90;k<=phase+.01;k+=.01){
        const [x,y,a]=wipePose(Math.min(k,phase)-90);
        scratch.save();scratch.translate(x,y);scratch.rotate(a);
        rounded(scratch,-50,-35,100,70,14,'black');scratch.restore();
      }
      scratch.globalCompositeOperation='source-over';
      const [x,y,a]=wipePose(phase-90);
      glove.save();glove.translate(x,y);glove.rotate(a);
      glove.drawImage(assets.mitten,-55,-38,110,165);glove.restore();
    }
    ice.clearRect(0,0,w,h);
    ice.globalAlpha=phase>93?phase-93:Math.max(0,1-phase/12);
    if(ice.globalAlpha)ice.drawImage(assets.droplets,0,0,w,h);
    ice.globalAlpha=1;ice.drawImage(scratch.canvas,0,0,w,h);
    previous=phase;
    return wiping;
  };
}

function windowClock(root,assets,{name,light,frost}){
  const winter=name==='winter',w=winter?352:404,h=winter?136:132;
  const back=layer(root,w,h);
  if(name!=='beach'){
    const src=assets[name],band=src.height/3;
    back.drawImage(src,0,light*band+1,src.width,band-2,0,0,w,h);
  }else{
    root.style.backgroundImage='url("assets/beach.png")';
    root.style.backgroundSize='100% 303%';
    root.style.backgroundPosition='center '+[.26,50,99.74][light]+'%';
  }
  back.save();back.translate(w*(winter ? .34 : .31),h*(winter ? .5 : .45));back.scale(w*.415,h*.51);
  const shade=back.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'#0417309e');shade.addColorStop(.66,'#051b3484');shade.addColorStop(1,'#051b3400');
  back.fillStyle=shade;back.fillRect(-2,-2,4,4);back.restore();
  let weather;
  if(winter)weather=snowField(root);
  else if(name==='rain')weather=rainGlass(root,assets.bead);
  else{
    const strip=layer(root,404,76);
    strip.canvas.className='surf';weather=beachWater(strip.canvas);
  }
  const digits=readout(layer(root,w,h,3),winter?21:22,winter?68:59,winter?48:50);
  const ice=winter?frostGlass(root,assets,frost):null;
  return (t,date,fast,still)=>{
    weather(t,light);
    const roll=digits(date,still);
    if(ice?.(t))return 24;
    return fast?24:roll?18:name==='rain'?18:12;
  };
}

function islandClock(root,assets,{tone,hands,light}){
  const ctx=layer(root,400,400,1.5);
  const digits=hands?null:readout(layer(root,400,400,2),95,104,62,true);
  const random=randomStream(932);
  // Rasterize reflections once, then shift the same five bands as Island.cs.
  const bands=Array.from({length:5},(_,band)=>{
    const c=buffer(400,120,1.5);
    for(let i=0;i<38;i++){
      const x=random()*400,y=random()*119;
      line(c,x,y,x+2+random()*22,y,.4+random()*1.3,i%3?'#94dcef50':'#162f5661');
    }
    for(let i=0;i<10;i++){
      const y=i*10+band*1.9,x=102+(random()*2-1)*(10+i*3),w=2+12*random();
      line(c,x-w,y,x+w,y,1.6,light===2?'#fff3cc99':'#ffe2aab3');
      const tower=245+(random()*2-1)*(6+i*3);
      line(c,tower,y+30,tower+4+random()*11,y+30,1.6,light?'#ffbc6aad':'#b5f9ff7d');
    }
    return c.canvas;
  });
  const glass=buffer(400,400,1.5);
  glass.save();
  glass.beginPath();glass.arc(200,200,184,0,2*Math.PI);glass.clip();
  glass.drawImage(assets['land-'+tone],0,0,400,400);
  const rim=glass.createRadialGradient(200,200,100,200,200,184);
  rim.addColorStop(0,'#020f2500');rim.addColorStop(1,'#020f2570');
  glass.fillStyle=rim;glass.fillRect(0,0,400,400);
  glass.fillStyle=hands?'#001c3240':gradient(glass,0,180,['#031b3030','#0319329a','#03193277','#05183400']);
  glass.fillRect(0,0,400,hands?400:180);
  glass.translate(200,200);glass.lineCap='round';
  for(let i=0;i<60;i++){
    const major=i%5===0;
    line(glass,0,-174,0,-174+(major?(hands?13:6):(hands?4:2)),major?(hands?4.4:2.8):1.45,major?'#ffffffef':'#e0fcff97');
    glass.rotate(Math.PI/30);
  }
  glass.restore();
  ctx.drawImage(assets['sky-'+tone],0,0,400,400);
  ctx.beginPath();ctx.arc(200,200,184,0,Math.PI*2);ctx.clip();
  return (t,date,fast,still)=>{
    ctx.drawImage(assets['sky-'+tone],0,0,400,400);
    bands.forEach((band,i)=>ctx.drawImage(band,(5+i)*Math.sin(t*1.2+i),271,400,120));
    if(light){
      ctx.save();ctx.translate(250,176);ctx.scale(Math.cos(Math.PI*t/5),1);
      const beam=ctx.createLinearGradient(0,0,237,0);
      beam.addColorStop(0,'#fff6b9b2');beam.addColorStop(1,'#fff6b900');
      ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(255,-54);ctx.lineTo(255,36);ctx.fill();ctx.restore();
    }else{
      for(let i=0;i<3;i++){
        const x=100+i*22-53*Math.cos(Math.PI*(t/11+.74)),y=150-(i%2)*10+5*Math.sin(.4*t);
        const a=4-3*Math.cos(Math.PI*(t/.52+.7*i));
        ctx.strokeStyle='#213852';ctx.lineWidth=1.65;
        ctx.beginPath();ctx.moveTo(x-8,y-a);ctx.quadraticCurveTo(x,y-a/2,x,y);
        ctx.quadraticCurveTo(x,y-a/2,x+8,y-a);ctx.stroke();
      }
    }
    ctx.drawImage(glass.canvas,0,0,400,400);
    handsAt(ctx,date,200,200,200,hands?'island':'dot');
    const rolling=digits?.(date,still);
    return fast?24:rolling?18:12;
  };
}

function aquariumClock(root,assets,{tone,light}){
  const garden=layer(root,576,232,1.5);
  garden.drawImage(assets['garden-'+tone],0,0,576,232);
  const ctx=layer(root,576,232,1.5);
  const digits=readout(layer(root,288,116,3),18,58,64);
  const random=randomStream(527);
  const bubbles=Array.from({length:52},()=>[12+552*random(),240*random(),.35+random()*1.45,8+15*random()]);
  const school=[[2,53,122,3.56,.28],[2,57,160,-1.07,.24],[2,64,68,2.31,.26],
    [2,60,33,2.57,.26],[1,99,187,2.86,.18],[0,96,54,-.5,.21]];
  // ReefFish.Sample: the tangent of the elliptical path determines the yaw.
  // Each species has 11 views × 12 tail poses, rendered from the real mesh.
  return (t,date,fast,still)=>{
    ctx.clearRect(0,0,576,232);
    const refraction=12*Math.sin(.82*t)+6*Math.sin(1.4*t);
    const ray=ctx.createLinearGradient(0,0,0,160);
    ray.addColorStop(0,'#d4faff2e');ray.addColorStop(1,'#eaffff00');
    ctx.fillStyle=ray;
    for(let i=0;i<5;i++){
      const x=90+17*i+refraction;
      ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+107,166);ctx.lineTo(x+48+i*5,166);ctx.fill();
    }
    for(const [x,y,r,period] of bubbles){
      const px=x+3*Math.sin(t*.8+y),py=235-(y+238*t/period)%238;
      dot(ctx,px,py,r,'#d3f8ff36');dot(ctx,px-r*.25,py-r*.35,r*.4,'#d3f8ff9c');
    }
    for(const [species,length,lane,phase,speed] of school){
      const a=phase+t*speed,radius=277-length*.27;
      const x=288+radius*Math.sin(a),y=232-lane-8*Math.sin(t*.74+phase*3)-3*Math.sin(t*.38+phase);
      const yaw=Math.atan2(-42*Math.sin(a),radius*Math.cos(a)),dir=Math.cos(yaw)<0?-1:1;
      const beat=t*(species===2?16:10)+phase*7;
      const row=5+10*Math.asin(Math.sin(yaw)*dir)/Math.PI;
      const col=(Math.round(beat*6/Math.PI)%12+12)%12;
      const tile=Math.round(row),w=length*144/116,h=length*84/116;
      const span=u=>.17+.83*Math.cos((u-5)*Math.PI/10);
      ctx.save();ctx.translate(x,y);
      ctx.rotate(-dir*(.051*Math.cos(t*.74+phase*3)+.025*Math.sin(beat)));
      ctx.scale(dir*span(row)/span(tile),1);
      ctx.globalAlpha=(light===2 ? .76 : .94)+.06*Math.sin(a);
      ctx.drawImage(assets['fish'+species],col*144,tile*84,144,84,-w/2,-h/2,w,h);
      ctx.restore();
    }
    const roll=digits(date,still);
    return fast?24:roll?18:15;
  };
}
