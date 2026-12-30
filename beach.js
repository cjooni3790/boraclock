'use strict';
// The same 404 × 132 coordinate system, tide and shoreline as ShoreAndRain.cs.
// Only the water strip moves. The sky and the time are separate DOM layers.
function beachWater(canvas) {
  const ctx = canvas.getContext('2d');
  let seed = 386;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const spray = Array.from({length: 150}, () => [random()*404, random(), random(), random()]);
  return function paint(t,light) {
    const {sin, cos} = Math;
    const surge = .5 - .5*cos(1.31*t);
    const edge = x => 100 + 18*surge + 2.2*sin(x*.049+t*1.4) + 1.1*cos(x*.107-t*1.8)
      + .7*sin(x*.41+t) + .46*cos(x*.79-t*2.4);
    ctx.setTransform(2,0,0,2,0,-112);
    ctx.clearRect(0,56,404,76);
    const water = ctx.createLinearGradient(0,77,0,101+18*surge);
    water.addColorStop(0,'transparent');
    water.addColorStop(1,['#2fbac387','#b66c6687','#10446d87'][light]);
    ctx.beginPath();
    ctx.moveTo(0,edge(0));
    for(let x=2;x<=404;x+=2)ctx.lineTo(x,edge(x));
    ctx.strokeStyle='#edfCff39';
    ctx.lineWidth=4;
    ctx.stroke();
    ctx.strokeStyle='#f8feff96';
    ctx.lineWidth=1.25;
    ctx.stroke();
    ctx.lineTo(404,77);
    ctx.lineTo(0,77);
    ctx.fillStyle=water;
    ctx.fill();
    ctx.beginPath();
    for(const [origin,depth,speed,size] of spray) {
      const x=origin+2*sin(t+depth*8);
      const glow=.5+.5*sin(t*(1.7+2*speed)+origin);
      const y=edge(x)-7*depth*depth*(.6+surge);
      ctx.moveTo(x,y);
      ctx.ellipse(x,y,.65+2.8*glow,.25+.59*size,0,0,Math.PI*2);
      if(glow>.72) {
        const k=59+37*depth+sin(t+speed*25);
        ctx.moveTo(x,k);
        ctx.ellipse(x,k,7*(glow-.72),1.8*(glow-.72),0,0,Math.PI*2);
      }
    }
    ctx.fillStyle='rgba(248,254,255,.67)';
    ctx.fill();
  }
}

function beachPreview(root,strings,previousPause) {
  const paint=beachWater(root.querySelector('canvas'));
  const time=root.querySelector('time');
  let light=0;
  const player=clockPlayer(root.querySelector('.beach'),root.querySelector('.pause'),
    strings,previousPause,(t,now,fast)=>{
      const values=clockText(now).match(/../g);
      const stamp=values.join(':');
      if(time.dateTime!==stamp)time.dateTime=stamp;
      values.forEach((v,i)=>{if(time.children[i].textContent!==v)time.children[i].textContent=v;});
      paint(t,light);
      return fast?24:12;
    });
  player.setLight=i=>{light=i;root.dataset.light=i;player.refresh();};
  return player;
}
