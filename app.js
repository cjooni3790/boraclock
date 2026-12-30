'use strict';
const $=s=>document.querySelector(s);
const languages={ko:'한국어',en:'English',ja:'日本語','zh-CN':'简体中文','zh-TW':'繁體中文'};
const region={ko:'ko-KR',en:'en-US',ja:'ja-JP','zh-CN':'zh-CN','zh-TW':'zh-TW'};
const styles=['winter','beach','rain','tank','island','classic','digital','analog','flip','water'];
const keys=['WinterWindow','Beach','RainWindow','PlantedTank','Island','Classic','DigitalClock','AnalogClock','Flip','Water'];
const tools=['Alarm','Timer','Watch','Sounds'];
const lights=['Day','Sunset','Night'];
const sections=['styles','tools','guide','faq'];
const glyphs={
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  window:'<path d="M3 5l8-1v7H3zm10-1.3L21 2.5V11h-8zM3 13h8v7l-8-1zm10 0h8v8.5l-8-1.2z" fill="currentColor" stroke="none"/>',
  globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/>',
  down:'<path d="m6 9 6 6 6-6"/>',menu:'<path d="M3 5h18M3 12h18M3 19h18"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',right:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
  book:'<path d="M12 5Q7 2 2 4v15q5-2 10 1 5-3 10-1V4Q17 2 12 5v15"/>',
  Day:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
  Sunset:'<path d="M2 17h20M6 21h12M6 14a6 6 0 1 1 12 0M12 2v2M3 6l2 2m16-2-2 2M1 13h2m18 0h2"/>',
  Night:'<path d="M20.8 14.2A9.2 9.2 0 0 1 9.8 3.1a9.2 9.2 0 1 0 11 11.1Z"/><path d="M17 3v5m-2.5-2.5h5"/>',
  pause:'<path stroke-width="3.2" d="M8.5 5v14m7-14v14"/>',play:'<path fill="currentColor" d="M6 4v16l14-8Z"/>',
  faces:'<rect x="2" y="3" width="20" height="16" rx="3"/><circle cx="9" cy="11" r="4"/><path d="M9 9v2l1 1m5-3h4m-4 4h3M8 22h8"/>',
  view:'<rect x="2" y="3" width="20" height="18" rx="4"/><circle cx="16" cy="9" r="2"/><path d="m3 17 5-6 7 8m-3-4 3-2 6 6"/>',
  pointer:'<path d="m6 6 15 6-6 2 4 5-3 2-4-5-2 6ZM2 2l1.5 1.5M9 1v2m-8 7h2"/>',
  Alarm:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M2 6l4-4m12 0 4 4M6 19l-2 3m14-3 2 3"/>',
  Timer:'<path d="M5 2h14M5 22h14M7 2v5l5 5-5 5v5m10 0v-5l-5-5 5-5V2M8 6h8m-7 13h6"/>',
  Watch:'<circle cx="12" cy="14" r="8"/><path d="M12 14l3-4m-6-8h6m-3 0v4m6 2 2-2"/>',
  Sounds:'<path d="M2 10v4m5-9v14m5-17v20m5-15v10m5-7v4"/>',
  zoom:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>',
  print:'<path d="M6 9V3h12v6M6 17H2V9h20v8h-4M6 14h12v7H6z"/>'
};
const icon=id=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[id]}</svg>`;
let saved;
try { saved=localStorage.getItem('bora.clock.lang'); } catch {}
let lang=[new URL(location.href).searchParams.get('lang'),saved,'ko'].find(k=>Object.hasOwn(languages,k));
let face=0, light=0, sky=0, tool=0, hands=false, frost=0, preview, galleryPlayer, t, ui;
const brand='<a href="#home" class="brand"><img width="40" height="40" src="assets/Clock.ico" alt="">Bora Clock</a>';
const group=(id,buttons,selected,label)=>`<div class="choices ${id}" role="group" aria-label="${label}">${buttons.map((b,i)=>`<button data-i="${i}" aria-pressed="${i===selected}">${b}</button>`).join('')}</div>`;
const lighting=(id,i)=>group(id,lights.map(l=>icon(l)+ui[l]),i,ui.Lighting);
const enlarge=(src,alt)=>`<button class="enlarge" aria-haspopup="dialog" aria-label="${t.zoom} · ${alt}"><img loading="lazy" src="${src}" alt="${alt}"><span>${icon('zoom')}</span></button>`;
function picture(i,thumb=false) {
  let name=styles[i];
  if(i===5)name=region[lang]+'-classic';
  if(i===4 && hands)name='hands';
  if(!i && light===2 && !thumb)return 'assets/winter-'+['clear','wipe','wiped'][frost]+'.png';
  return 'assets/'+name+(i<5?'-'+lights[light].toLowerCase():'')+'.png';
}
function drawGallery(){
  const offset=face<5?0:5;
  const paused=galleryPlayer?.paused;
  galleryPlayer?.dispose();
  const name=styles[face], label=ui[keys[face]]+(face<5?' · '+ui[lights[light]]:'');
  $('.gallery').innerHTML=`
    ${group('groups',[ui.Scenes,ui.Simple],offset/5,t.nav[0])}
    <div class="thumbnails">${keys.slice(offset,offset+5).map((key,n)=>`<button data-face="${offset+n}" aria-pressed="${face===n+offset}"><img loading="lazy" src="${picture(n+offset,true)}" alt="">${ui[key]}</button>`).join('')}</div>
    <div class="stage" data-tone="${face<5?light:3}">
      <div class="holder"><div class="live-view" data-name="${name}">
        <button class="live-expand" aria-haspopup="dialog" aria-label="${t.zoom} · ${label}">
          <span class="screen"><img src="${picture(face)}" alt="${label}"></span>
          <span class="zoom-mark">${icon('zoom')}</span>
        </button>
        <button class="pause" aria-label="${t.pause}">${icon('pause')}${icon('play')}</button>
      </div></div>
      <div class="description" aria-live="polite"><h3>${ui[keys[face]]}</h3><p>${t.caption[face]}</p>
      ${face<5?lighting('lighting',light):''}
      ${face===4?group('hands',[ui.Digital,ui.Analog],+hands,ui.Island):''}
      ${!face?group('frost',t.wipe,frost,ui.WinterWindow):''}
      </div>
    </div>`;
  galleryPlayer=mountClock($('.screen'),$('.live-view .pause'),{
    name,light,tone:lights[light].toLowerCase(),hands,frost,locale:region[lang]
  },t,paused);
}
function drawTools(){
  $('.toolbox').innerHTML=`<div class="topic-list">${tools.map((key,i)=>`<button data-tool="${i}" aria-pressed="${i===tool}">${icon(key)}<span><b>${ui[key]}</b>${t.toolText[i]}</span></button>`).join('')}</div>
    ${enlarge('assets/'+region[lang]+'-'+tools[tool]+'.png',ui[tools[tool]])}`;
  $('.topic-list').dataset.text=t.toolText[tool];
}
function render(){
  preview?.dispose();
  t=catalog[lang]; ui=t.ui;
  document.documentElement.lang=lang;
  document.title='Bora Clock · '+t.platform;
  $('meta[name=description]').content=t.intro.replace('\n',' ');
  $('meta[property="og:title"]').content=document.title;
  $('meta[property="og:description"]').content=$('meta[name=description]').content;
  const links=sections.map((v,i)=>`<a href="#${v}">${t.nav[i]}</a>`).join('');
  $('header').innerHTML=`<div class="wrap bar">${brand}<nav id="nav">${links}</nav>
    <div class="buttons"><label>${icon('globe')}${languages[lang]}${icon('down')}
      <select aria-label="${ui.Language}">${Object.entries(languages).map(([id,label])=>`<option value="${id}" ${id===lang?'selected':''}>${label}</option>`).join('')}</select>
    </label><button class="hamburger" aria-label="${t.menu}" aria-expanded="false" aria-controls="nav">${icon('menu')}</button></div></div>`;
  $('main').innerHTML=`
    <section id="home"><div class="wrap hero"><div class="copy">
      <div class="platform">${icon('window')}${t.platform}</div>
      <h1>${t.title[0]}<br><em>${t.title[1]}<svg viewBox="0 0 320 18" preserveAspectRatio="none" aria-hidden="true"><path d="M5 14 Q100 0 308 9 L315 14 Q150 10 6 18Z" fill="#ffc550"/></svg></em></h1>
      <p>${t.intro}</p>
      <div class="actions"><a class="cta" href="https://github.com/cjooni3790/boraclock/releases/download/v1.14.6/BoraClock-1.14.6-free-win-x64.zip" download>${icon('download')}${t.download}</a><a class="link" href="#styles">${t.cta}${icon('right')}</a></div>
      <div class="release">Windows x64 · v1.14.6 · ZIP 88 MB · <a href="https://github.com/cjooni3790/boraclock/releases/download/v1.14.6/BoraClock-1.14.6-free-win-x64.zip.sha256" download>SHA-256</a><br>${t.unpack}</div>
    </div>
    <div class="preview" aria-label="${t.demo}" role="group">
      <svg class="flight" viewBox="0 0 280 96" fill="none" aria-hidden="true">
        <path d="M4 83C47 28 100 100 143 59C173 28 115 21 130 54C145 88 201 46 219 33" stroke="#9684c6" stroke-width="2" stroke-linecap="round" stroke-dasharray="4 7"/>
        <path d="m217 28 51-21-16 46-12-13-11 7 1-12Z" fill="#a594f4" stroke="#7153c4" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="m218 28 50-21-38 28Z" fill="white"/><path d="m230 35 38-28-31 31-8 9Z" fill="#7252d2"/></svg>
      <div class="beach"><canvas width="808" height="152" aria-hidden="true"></canvas><time><span></span><span></span><span></span></time></div>
      <div class="control">${lighting('sky',sky)}<button class="pause" aria-label="${t.pause}">${icon('pause')}${icon('play')}</button></div>
    </div></div></section>
    <section class="strip"><div class="wrap benefits">${t.features.map(([title,description],i)=>`<a href="#${['styles','styles','tools','guide'][i]}"><span>${icon(['faces','view','Timer','pointer'][i])}</span><h3>${title}</h3><p>${description}</p></a>`).join('')}</div></section>
    <section id="styles" class="wrap block"><h2>${t.gallery}</h2><p>${t.galleryIntro}</p><div class="gallery"></div></section>
    <section id="tools"><div class="wrap block"><h2>${t.tools}</h2><p>${t.toolIntro}</p><div class="toolbox"></div></div></section>
    <section id="guide" class="wrap block">
      <div class="guide-head"><h2>${t.guide}</h2><button class="link print">${icon('print')}${t.print}</button></div>
      <div class="guide-content"><ol>${t.steps.map(([title,s])=>`<li><h3>${title}</h3><p>${s}</p></li>`).join('')}</ol>
      ${enlarge('assets/'+region[lang]+'-menu.png',t.menu)}</div>
    </section>
    <section id="faq" class="wrap block"><h2>${t.nav[3]}</h2>
      ${t.faq.map(([q,a])=>`<details><summary>${q}${icon('down')}</summary><p>${a}</p></details>`).join('')}
    </section>
    <dialog aria-label="${t.zoom}"><button class="close-preview" aria-label="${ui.Close}" autofocus>${icon('close')}</button><img alt=""></dialog>`;
  $('dialog').onclose=()=>{
    const live=$('dialog .live-view');
    if(live){
      $('.holder').append(live);
      $('.live-expand').focus({preventScroll:true});
    }
    $('dialog').classList.remove('expanded');
    document.dispatchEvent(new Event('previewVisibility'));
  };
  $('footer').innerHTML=`<div class="wrap">${brand}<div>${links}</div><small>Windows x64 · © 2026 Bora Clock</small></div>`;
  drawGallery();
  drawTools();
  preview=beachPreview($('.preview'),t,preview?.paused);
  preview.setLight(sky);
  $('select').onchange=event=>{
    lang=event.target.value;
    try{localStorage.setItem('bora.clock.lang',lang);}catch{}
    const url=new URL(location.href);
    url.searchParams.set('lang',lang);
    try{history.replaceState(null,'',url);}catch{}
    const current=['home',...sections].filter(id=>$('#'+id).getBoundingClientRect().top<140).at(-1);
    render();
    $('select').focus({preventScroll:true});
    if(current)$('#'+current).scrollIntoView();
  };
}
function menu(open) {
  $('#nav').classList.toggle('open',open);
  $('.hamburger').setAttribute('aria-expanded',String(open));
  $('.hamburger').innerHTML=icon(open?'close':'menu');
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && $('#nav.open')){menu(false);$('.hamburger').focus();}
});
document.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(button?.matches('.hamburger')){menu(!$('#nav.open'));return;}
  if($('#nav.open'))menu(false);
  const dialog=$('dialog');
  if(dialog.open && (e.target===dialog || button?.matches('.close-preview,.live-expand'))){dialog.close();return;}
  if(!button||button.matches('.pause'))return;
  if(button.matches('.print')){window.print();return;}
  if(button.matches('.live-expand')){
    dialog.classList.add('expanded');
    dialog.append(button.closest('.live-view'));
    dialog.showModal();
    document.dispatchEvent(new Event('previewVisibility'));
    return;
  }
  if(button.matches('.enlarge')){
    const image=button.querySelector('img');
    $('dialog img').src=image.src;
    $('dialog img').alt=image.alt;
    dialog.showModal();
    document.dispatchEvent(new Event('previewVisibility'));
    return;
  }
  const i=Number(button.dataset.i);
  if(button.closest('.sky')){
    sky=i;
    preview.setLight(i);
    for(const b of document.querySelectorAll('.sky button'))b.setAttribute('aria-pressed',String(b===button));
  }else if(button.hasAttribute('data-tool')){
    tool=Number(button.dataset.tool);
    drawTools();
    $('[data-tool="'+tool+'"]').focus({preventScroll:true});
  }else if(button.matches('[data-face],.gallery [data-i]')){
    let target;
    if(button.hasAttribute('data-face')){
      face=Number(button.dataset.face);
      target='[data-face="'+face+'"]';
    }else{
      const key=button.parentElement.classList[1];
      if(key==='groups')face=i*5;
      if(key==='lighting')light=i;
      if(key==='hands')hands=!!i;
      if(key==='frost')frost=i;
      target='.'+key+' [data-i="'+i+'"]';
    }
    drawGallery();
    $(target).focus({preventScroll:true});
  }
});
render();
if(sections.some(s=>location.hash==='#'+s))$(location.hash).scrollIntoView();
