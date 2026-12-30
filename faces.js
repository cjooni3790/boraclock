'use strict';

// Bake glyphs once per size. Scrolling the changed slots does not re-rasterize
// the font or its shadow, and unchanged clock faces sleep between seconds.
function readout(ctx,x,y,size,compact=false,shadow=true) {
  const cache=new Map();
  function stamp(char,s,color) {
    const key=char+color+s;
    if(cache.has(key))return cache.get(key);
    const w=Math.ceil(.8*s),h=Math.ceil(1.3*s),c=buffer(w,h,3);
    c.textAlign='center'; c.fillStyle=color;
    c.font='600 '+s+'px "Segoe UI",sans-serif';
    const metrics=c.measureText(char);
    if(shadow){c.shadowColor='#001222a8';c.shadowBlur=s*.15;c.shadowOffsetY=s*.09;}
    c.fillText(char,w/2,h/2+(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2);
    cache.set(key,c.canvas);
    return c.canvas;
  }
  const slots=[];
  let left=x;
  for(let i=0;i<6;i++){
    if(i===2||i===4){
      if(!compact||i===2)slots.push({x:left+.12*size,i:-1,color:i===2?'#c6d8e8':'#56bada'});
      left+=size*(compact && i===4 ? .16 : .24);
    }
    const s=compact&&i>=4?size*.59:size;
    slots.push({i,x:left+.28*s,y:y+(size-s)*.35,s,color:i<4?'#f4f8ff':shadow?'#a1efff':'#65cefc'});
    left+=.56*s;
  }
  let last,previous,settled=false;
  return (date,still=false)=>{
    const next=clockText(date);
    if(last!==next){
      previous=still?next:last||next;
      last=next;settled=false;
    }else if(settled)return false;
    const p=still||previous===last?1:Math.min(1,date.getMilliseconds()/350);
    const ease=(1-Math.cos(p*Math.PI))/2;
    ctx.clearRect(x-size*.2,y-size*.7,left-x+size*.4,size*1.4);
    for(const slot of slots){
      if(slot.i===-1){
        for(const sign of [-1,1])dot(ctx,slot.x,y+sign*size*.18,size*.052,slot.color);
        continue;
      }
      const {i,x:cx,y:cy,s,color}=slot;
      const glyph=(d,offset)=>{
        const bitmap=stamp(d,s,color);
        ctx.drawImage(bitmap,cx-bitmap.width/6,cy-bitmap.height/6+offset,bitmap.width/3,bitmap.height/3);
      };
      if(p<1&&previous[i]!==next[i]){
        ctx.save();ctx.beginPath();ctx.rect(cx-.34*s,cy-.47*s,.68*s,.94*s);ctx.clip();
        glyph(previous[i],ease*s);
        glyph(next[i],(ease-1)*s);
        ctx.restore();
      }else glyph(next[i],0);
    }
    settled=p===1;
    return !settled;
  };
}

function handsAt(ctx,date,cx,cy,r,style) {
  const sec=date.getSeconds()+date.getMilliseconds()/1000;
  const minute=date.getMinutes()+sec/60, hour=date.getHours()%12+minute/60;
  const gold='#ffd164',blue='#50d3ff';
  ctx.save();ctx.translate(cx,cy);ctx.scale(r/42,r/42);ctx.lineCap='round';
  function needle(t,length,width,color){
    const a=t*Math.PI/30;
    line(ctx,0,0,Math.sin(a)*length,-Math.cos(a)*length,width,color);
  }
  if(style==='dot'){
    const a=sec*Math.PI/30-Math.PI/2;
    ctx.beginPath();ctx.arc(0,0,37.8,-Math.PI/2,a);ctx.strokeStyle=gold;ctx.lineWidth=.44;ctx.stroke();
    dot(ctx,37.8*Math.cos(a),37.8*Math.sin(a),1.15,gold);
    dot(ctx,37.8*Math.cos(a),37.8*Math.sin(a),.8,'white');
  }else{
    const island=style==='island',large=style==='analog';
    if(island){
      needle(hour*5,18,3.65,'#05162ba5');needle(minute,26.5,2.5,'#05162ba5');
    }
    needle(hour*5,large?20:18,island?2.75:4,'white');
    needle(minute,large?29:27,island?1.7:2.5,'#f5fbff');
    needle(sec,large?34:32,island || large ? .65 : 1.4,island?gold:blue);
    dot(ctx,0,0,large?2.25:3.2,island?gold:blue);
    dot(ctx,0,0,1,'#142d49');
  }
  ctx.restore();
}

function simpleClock(root,assets,{name,locale}){
  const round=name==='analog',classic=name==='classic';
  if(round){
    const dial=layer(root,84,84,5);
    dial.drawImage(assets.dial,0,0,84,84);
    const hands=layer(root,84,84,5);
    return (t,date,fast)=>{
      hands.clearRect(0,0,84,84);handsAt(hands,date,42,42,42,'analog');
      return fast?30:15;
    };
  }
  const h=classic?108:92;
  root.style.background='linear-gradient(110deg,#23405d,#17253c)';
  const ctx=layer(root,288,h,3);
  if(!classic){
    const digits=readout(ctx,17,46,65,false,false);
    return (t,date,fast,still)=>digits(date,still)?(fast?30:20):0;
  }
  const format=new Intl.DateTimeFormat(locale,{month:'short',day:'numeric',weekday:'short'});
  const digits=readout(ctx,111,37,41,true,false);
  let day;
  return (t,date,fast,still)=>{
    if(day!==date.toDateString()){
      day=date.toDateString();
      ctx.clearRect(103,67,182,39);
      ctx.font='15px "Segoe UI",sans-serif';ctx.fillStyle='#c7daec';
      ctx.fillText(format.format(date),111,87,140);
      for(let i=0;i<3;i++)dot(ctx,258+i*5,83,1.3,'#b8cce1');
    }
    ctx.clearRect(10,11,86,86);
    ctx.drawImage(assets.small,11,12,84,84);
    handsAt(ctx,date,53,54,42,'classic');
    return digits(date,still)||fast?24:12;
  };
}

function waterLevel(ctx,index,date,t,drain){
  const group=Math.floor(index/2),sec=date.getSeconds()+date.getMilliseconds()/1000;
  let minute=date.getMinutes()/60,fill=sec/60;
  if(drain&&sec<.78){
    const u=sec/.78,rest=1-u*u*(3-2*u);
    fill+=(1-fill)*rest;minute+=(((date.getMinutes()+59)%60)/60-minute)*rest;
  }
  const level=[minute,fill,1-fill][group],surface=37-74*level;
  const amp=Math.min(1,Math.min(level,1-level)*18)*(1.8+(drain?2.7*Math.sin(Math.PI*sec):0));
  const a=t*2.35+group*1.8,b=t*3.1+group*2.3;
  const top=['#20a7de','#12bfb7','#478be2'][group],bottom=['#104499','#01516f','#303e98'][group];
  const crest=['#76ecff','#75fff2','#addeff'][group];
  ctx.save();rounded(ctx,-24,-37,48,74,7,gradient(ctx,-37,74,['#071b32','#174761']));ctx.clip();
  for(const back of [true,false]){
    ctx.beginPath();
    for(let x=-24;x<=24;x+=3){
      const u=x+index%2*52;
      const y=surface+amp*(back?Math.sin(.096*u-a)+.32*Math.cos(.17*u+b)-.76:Math.sin(.105*u+a)+.27*Math.cos(.19*u-b));
      ctx.lineTo(x,y);
    }
    ctx.lineTo(24,39);ctx.lineTo(-24,39);
    ctx.fillStyle=back?'#3fc9ff80':gradient(ctx,surface,75,[top,bottom]);ctx.fill();
    if(!back){ctx.strokeStyle=crest;ctx.lineWidth=1;ctx.stroke();}
  }
  for(let i=0;i<7;i++){
    const y=38-(t*(8+i)+i*32+index*4)%76;
    if(y>surface+3)dot(ctx,18*Math.sin(i*321+index*10+.9*t),y,.45+i*.09,'#deffff87');
  }
  ctx.restore();
}

function flipFace(root,assets,water){
  const base=layer(root,352,94,3);
  rounded(base,.5,.5,351,93,15,gradient(base,0,94,water?['#1c4359','#041628']:['#24262a','#101114']));
  base.lineWidth=1;base.strokeStyle=water?'#88cedd':'#616268';base.stroke();
  const ctx=layer(root,352,94,3);
  const cx=i=>34+Math.floor(i/2)*116+(i%2)*52;
  for(let i=0;i<6;i++)rounded(base,cx(i)-24.8,9.2,49.6,77,7,'#05070a');
  const panel=gradient(ctx,-37,74,['#484a4e','#323337','#222326','#38393c']);
  let last,old,drain=false;
  return (t,date,fast,still)=>{
    const now=clockText(date);
    if(now!==last){
      old=still?now:last||now;last=now;
      drain=old.endsWith('59')&&now.endsWith('00');
    }
    const p=still||old===now?1:Math.min(1,date.getMilliseconds()/395);
    ctx.clearRect(0,0,352,94);
    for(const x of [118,234]){
      const color=water?(x===118?'#76ecff':'#75fff2'):'#f8f5eb';
      for(const y of [37,57])dot(ctx,x,y,2.4,color);
      if(water&&(x===234||drain)){
        const u=Math.min(1,date.getMilliseconds()/690);
        dot(ctx,x,37+20*u*u,2*Math.sin(Math.PI*u),color);
      }
    }
    for(let i=0;i<6;i++){
      ctx.save();ctx.translate(cx(i),47);
      if(water)waterLevel(ctx,i,date,t,drain);
      else rounded(ctx,-24,-37,48,74,7,panel);
      const row=water?2:i>=4?1:0;
      function half(value,lower){
        ctx.drawImage(assets.digits,Number(value)*144,222*row+lower*111,144,111,-24,lower*37-37,48,37);
      }
      const turning=p<1&&old[i]!==now[i];
      half(now[i],0);half(turning?old[i]:now[i],1);
      if(turning){
        const angle=Math.PI*p,side=Number(p>=.5);
        ctx.save();
        ctx.scale(1+.065*Math.sin(angle),Math.abs(Math.cos(angle)));
        const y=side?0:-37;
        rounded(ctx,-24,y,48,37,side?[0,0,7,7]:[7,7,0,0],water?'#165580ba':panel);
        half(side?now[i]:old[i],side);
        ctx.fillStyle='rgba(0,0,0,'+(.4*Math.sin(angle))+')';
        ctx.fill();ctx.restore();
      }
      if(water)ctx.drawImage(assets.cover,-25,-38,50,76);
      else line(ctx,-24,0,24,0,1.5,'#08090a');
      for(const x of [-22,22])rounded(ctx,x-1.3,-3.6,2.6,7.2,.9,gradient(ctx,-4,8,['#aaa','#3e4247']));
      ctx.restore();
    }
    return p<1?(fast?30:24):water?(fast?24:12):0;
  };
}

function makeClock(root,assets,options){
  switch(options.name){
    case 'flip':case 'water':return flipFace(root,assets,options.name==='water');
    case 'classic':case 'analog':case 'digital':return simpleClock(root,assets,options);
    case 'island':return islandClock(root,assets,options);
    case 'tank':return aquariumClock(root,assets,options);
    default:return windowClock(root,assets,options);
  }
}
