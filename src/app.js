'use strict';
const $=id=>document.getElementById(id);
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const money=value=>'¥'+value.toLocaleString('en-US');
const modal=$('pop'), canvas=$('flight');
const art={}, keys=new Set();
const scores={on:true,best:0,found:[]};
try {
  const data=JSON.parse(localStorage.getItem('cat-raid-1'));
  if(data && Array.isArray(data.found)) {
    scores.found=data.found.filter(id=>Number.isInteger(id)&&id>=0&&id<=5);
    scores.best=Number(data.best)||0;
    scores.on=!!data.on;
  }
} catch {}
function save(){
  try {localStorage.setItem('cat-raid-1',JSON.stringify(scores))} catch {}
  $('best').textContent=money(scores.best);
}
const endings=[
  ['人才库钉子户','简历进了人才库，我还在门口。','在初面或二面耗尽爱心'],
  ['职场全熟人','HR 问我几成熟，我说刚被烤焦。','在终面被鲨总击落'],
  ['带薪晒太阳','一周只上周三，方便连休六天。','终面后，给自己多放几天假'],
  ['薪资刺客','我报了两遍期望薪资，他给加一起了。','终面后，把工资谈翻倍'],
  ['老板试用期','老板，试用期三个月。你得好好表现。','终面后，反过来面试老板'],
  ['猫生大满贯','老板说公司离不开我，我就把公司带走了。','单局达成 15 连击，再面试老板']
];
const names='hero boss clock drone printer city splash portrait logo end0 end1 end2 end3 end4 end5'.split(' ');
const pending={};
function loadImage(name) {
  const img = new Image();
  art[name]=img;
  img.src=window.embedded?.[name] || 'assets/'+name+'.webp';
  return img.decode().then(()=>true,()=>false);
}
for(const name of names) pending[name]=loadImage(name);
const picture=new Illustrator(canvas,art);
let game,mode='home',drag=null,report,prev=0,remainder=0,finishTimer,loopId;
let loading=false;
save();
function updateSound(){
  for(const b of document.querySelectorAll('.sound')){
    b.innerHTML=icon(scores.on?'volume':'mute');
    b.setAttribute('aria-label',scores.on?'关闭声音':'打开声音');
    b.setAttribute('aria-pressed',String(scores.on));
  }
}
if(!scores.on) snd.set(false);
updateSound();
function fullscreenUI(){
  const full=!!document.fullscreenElement;
  $('fullscreen').innerHTML=icon(full?'exitfull':'full');
  $('fullscreen').setAttribute('aria-label',full?'退出全屏':'进入全屏');
  $('fullscreen').hidden=!document.fullscreenEnabled;
}
fullscreenUI();
document.addEventListener('fullscreenchange',fullscreenUI);
$('fullscreen').onclick=async()=>{
  try { if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen() }
  catch { $('fullscreen').hidden=true }
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button,a');
  if(!b)return;
  if(b.classList.contains('sound')){
    scores.on=!scores.on;
    snd.set(scores.on);
    updateSound();
    save();
  }
  snd.unlock();
  snd.fx('click');
},true);

function closePop(){
  if(modal.open)modal.close();
  modal.innerHTML='';
}
function dismiss(){
  if(mode==='pause')resume();
  else if(mode==='poster')result();
  else if(mode==='result'||mode==='help'||mode==='album'||mode==='error')home();
}
function pop(key,heading,contents,closable=true){
  drag=null;keys.clear();
  mode=key;
  closePop();
  modal.innerHTML='<div class="sheet"><h2 id="dialogTitle">'+heading+'</h2>'+contents+'</div>'+
    (closable?'<button class="close round" aria-label="关闭">'+icon('close')+'</button>':'');
  if(closable)modal.querySelector('.close').onclick=dismiss;
  modal.showModal();
  modal.querySelector('.sheet').scrollTop=0;
}
modal.oncancel=e=>{e.preventDefault();dismiss()};
modal.onclick=e=>{if(e.target===modal)dismiss()};
function flat(id,text,primary=false){
  return '<button id="'+id+'" class="flat '+(primary?'primary':'')+'">'+text+'</button>';
}
function home(){
  clearTimeout(finishTimer);
  cancelAnimationFrame(loopId);
  mode='home';
  closePop();
  game=null;keys.clear();drag=null;
  $('menu').hidden=false;
  $('battle').hidden=true;
  snd.mode('menu');
  $('best').textContent=money(scores.best);
}
$('help').onclick=()=>{
  const touch=picture.touch;
  pop('help','海投指南',
    '<div class="tip"><img src="'+art.hero.src+'" alt=""><div>自动发射简历<small>'+
    (touch?'单指拖动纸飞机，':'移动鼠标或按方向键，')+'对准怪物。连击越多，月薪越高。</small></div></div>'+
    '<div class="tip"><span class="stamp thumb"><b>996</b></span><div>红的闪开，绿的接住<small>避开怪物、红色弹幕和加班光柱。吃绿色「内推」给大招充能。</small></div></div>'+
    '<div class="tip"><span class="bolt thumb"><b>MAX</b></span><div>怒气满，'+(touch?'松手':'点击')+'开大<small>击中敌人或受伤都会攒怒气。满格后'+(touch?'松手或轻点':'点击或按空格')+'，无敌扫射，弹幕变金币！</small></div></div>'+
    '<div class="tip"><img src="'+art.boss.src+'" alt=""><div>打赢终面，反选老板<small>初面结束选一次天赋，闯过二面，打败鲨总就能开条件。</small></div></div>'+
    flat('go','开始海投',true));
  $('go').onclick=start;
};
$('collection').onclick=()=>{
  pop('album','结局图鉴','<div class="badge">已解锁 <strong>'+scores.found.length+' / 6</strong></div>'+
    endings.map(([title,quote,hint],id)=>{
      const ok=scores.found.includes(id);
      return '<div class="ending '+(ok?'':'locked')+'"><img src="'+art['end'+id].src+'" alt=""><div>'+
        (ok?title:'未解锁')+'<small>'+(ok?quote:hint)+'</small></div></div>';
    }).join('')+flat('go','开始海投',true));
  $('go').onclick=start;
};

function event(name,value){
  if (name==='sound')snd.fx(value);
  else if(name==='pick')pick();
  else if(name==='boss')snd.mode('boss');
  else if(name==='finish'){
    mode='wait';drag=null;keys.clear();
    picture.title=null;
    $('hold').hidden=true;
    snd.mode('end');
    snd.fx(value?'win':'lose');
    if(!value)picture.event('burst',game.p);
    finishTimer=setTimeout(()=>{
      if(value)offer();
      else conclude(game.boss?1:0);
    },1050);
  } else picture.event(name,value);
}
async function start(){
  if(loading)return;
  snd.unlock();
  loading=true;
  const core=['hero','boss','clock','drone','printer','city'];
  const button=$('go')||$('again')||$('start');
  const label=button.innerHTML;
  const timer=setTimeout(()=>button.textContent='准备起飞…',120);
  const ready=await Promise.all(core.map(n=>pending[n]));
  clearTimeout(timer);button.innerHTML=label;loading=false;
  if(ready.includes(false)){
    core.forEach((name,i)=>{if(!ready[i])pending[name]=loadImage(name)});
    pop('error','起飞信号弱','<p>有素材还没加载好，请再试一次。</p>'+flat('go','重新加载',true));
    $('go').onclick=start;
    return;
  }
  clearTimeout(finishTimer);
  closePop();
  $('menu').hidden=true;
  $('battle').hidden=$('hold').hidden=false;
  picture.resize();
  picture.reset();
  game=new Raid(picture.w,picture.h,event);
  game.announce('初面 · 简历海投','开局一张纸，月薪全靠打');
  report=null;
  snd.mode('play');
  snd.fx('launch');
  run();
}
$('start').onclick=start;
function run(){
  mode='play';
  keys.clear();drag=null;
  prev=performance.now();remainder=0;
  cancelAnimationFrame(loopId);
  loopId=requestAnimationFrame(frame);
}
function frame(time) {
  const dt=Math.max(0,Math.min(.075,(time-prev)*.001));
  prev=time;
  if(mode==='play'){
    const dx=+keys.has('ArrowRight')-keys.has('ArrowLeft');
    const dy=+keys.has('ArrowDown')-keys.has('ArrowUp');
    if(dx||dy)game.aim(game.p.tx+dx*dt*545,game.p.ty+dy*dt*545);
    remainder+=dt;
    while(remainder>=1/120 && mode==='play'){
      game.step(1/120);
      remainder-=1/120;
    }
  }
  if (game)picture.draw(game,dt);
  if(mode==='play'||mode==='wait')loopId=requestAnimationFrame(frame);
}
function pause(){
  if(mode!=='play')return;
  snd.mode('pause');
  pop('pause','暂停海投','<div class="pay">当前身价 <strong>'+money(game.salary)+'</strong></div>'+
    flat('continue',icon('play')+'继续游戏',true)+flat('retry',icon('repeat')+'重新开始')+
    '<div class="actions"><button class="sound"></button><button id="back">'+icon('home')+'返回首页</button></div>');
  updateSound();
  $('continue').onclick=resume;
  $('back').onclick=home;
  $('retry').onclick=start;
}
function resume(){
  if(mode!=='pause')return;
  closePop();
  snd.mode(game.boss?'boss':'play');
  run();
}
$('hold').onclick=pause;
function options(rows,action) {
  return '<div class="choices">'+rows.map(([artwork,heading,detail],i)=>
    '<button data-'+action+'="'+i+'">'+artwork+'<span>'+heading+'<small>'+detail+'</small></span></button>'
  ).join('')+'</div>';
}
function pick(){
  snd.mode('pause');
  snd.fx('power');
  pop('pick','面试天赋，三选一','<span class="badge">初面通过 · 当前身价 <strong>'+money(game.salary)+'</strong></span>'+
    options([
      ['×3','一猫多投','简历变成三路散射，覆盖更广'],
      ['+♥','带薪摸鱼','回满 5 颗心，受伤后无敌更久 · 新手推荐'],
      ['¥','狮子大开口','之后每笔涨薪多拿 50%']
    ].map(([tag,a,b])=>['<span class="tag"><b>'+tag+'</b></span>',a,b]),'pick'),false);
  modal.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
    closePop();snd.mode('play');
    game.choose(+b.dataset.pick);run();
  });
}
function offer(){
  const high=game.best>=15;
  pop('offer','轮到你开条件！','<p class="blurb">鲨总「都好商量。能先把简历停了吗？」</p>'+
    options([
      [2,'一周只上周三','月薪照拿，连休六天'],
      [3,'工资条再印一份','谈到双倍月薪，拿走 '+money(game.salary*2)],
      [high?5:4,'我要面试老板',high?'达成 15 连击，触发隐藏结局！':'把录用章拿过来，我来盖']
    ].map(([id,a,b])=>['<img src="'+art['end'+id].src+'" alt="">',a,b]),'offer'),false);
  modal.querySelectorAll('[data-offer]').forEach(b=>b.onclick=()=>conclude([2,3,high?5:4][+b.dataset.offer]));
}
function conclude(id){
  const win=id>=2,salary=game.salary*(id===3?2:1);
  report={id,win,title:endings[id][0],quote:endings[id][1],salary,shot:game.shot,kills:game.kills,combo:game.best,
    images:art,record:win&&salary>scores.best,new:!scores.found.includes(id)};
  if(report.record)scores.best=salary;
  if(report.new)scores.found.push(id);
  save();snd.fx('stamp');
  result();
}
function result(){
  const r=report;
  const note=r.win?(r.record?'刷新最高月薪！':'终面通过！'):'被「'+game.reason+'」击落';
  pop('result',r.title,
    '<img class="award" src="'+art['end'+r.id].src+'" alt=""><div class="badge">'+note+(r.new?' <strong>新结局</strong>':'')+'</div>'+
    '<p class="quote">'+r.quote+'</p><div class="pay">'+(r.win?'到手月薪':'当前身价')+'<strong>'+money(r.salary)+'</strong></div>'+
    '<div class="stats"><span>投递简历<b>'+r.shot+'</b></span><span>击退怪物<b>'+r.kills+'</b></span><span>最高连击<b>'+r.combo+'</b></span></div>'+
    flat('again',icon('repeat')+'再投一次',true)+
    '<div class="actions"><button id="back" aria-label="返回首页">'+icon('home')+'</button><button id="share">'+icon('save')+'保存战报</button></div>',false);
  $('again').onclick=start;
  $('back').onclick=home;
  $('share').onclick=poster;
}
async function poster(){
  const r=report;
  const b=$('share');
  b.textContent='生成中…';
  try {
    const sources=['splash','logo','end'+r.id];
    const ok=await Promise.all(sources.map(name=>pending[name]));
    if(ok.includes(false))throw Error('image');
    const cv=await window.makePoster(r);
    if(mode!=='result'||report!==r)return;
    let src;
    try{src=cv.toDataURL('image/png')}catch{}
    pop('poster','我的求职战报',src?
      '<img id="poster" alt="本局求职战报"><a id="download" class="button" download="简历轰炸机-'+r.title+'.png">'+icon('save')+'保存图片</a>':
      '<div id="local"></div><p class="blurb">当前浏览器限制本地图片导出，可截图保存。</p>');
    if(src){$('poster').src=$('download').href=src}
    else {cv.id='poster';$('local').append(cv)}
  } catch {
    b.textContent='生成失败，点此重试';
    for(const name of ['splash','logo','end'+r.id])pending[name]=loadImage(name);
  }
}
addEventListener('resize',()=>{
  picture.resize();
  if(game) {
    game.resize(picture.w,picture.h);
    picture.draw(game,0);
  }
});
addEventListener('blur',()=>{keys.clear();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
canvas.onpointerdown=e=>{
  if(mode!=='play'||drag!==null)return;
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};
};
canvas.onpointermove=e=>{
  if(mode!=='play')return;
  const s=picture.s;
  if(e.pointerType==='mouse')game.aim(e.clientX/s-picture.gutter,e.clientY/s);
  else if(drag?.id===e.pointerId) {
    game.aim(game.p.tx+(e.clientX-drag.x)*1.32/s,game.p.ty+(e.clientY-drag.y)*1.18/s);
    drag.x=e.clientX;drag.y=e.clientY;
  }
};
canvas.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return;
  drag=null;
  if(mode==='play')game.unleash();
};
canvas.onpointercancel=()=>{drag=null};
canvas.oncontextmenu=e=>e.preventDefault();
addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const key=({KeyW:'ArrowUp',KeyA:'ArrowLeft',KeyS:'ArrowDown',KeyD:'ArrowRight'})[e.code]||e.code;
  if(mode==='play'){
    if(key.startsWith('Arrow')) {keys.add(key);e.preventDefault()}
    if(key==='Space'){e.preventDefault();if(!e.repeat)game.unleash()}
    if(key==='Escape'||key==='KeyP'){e.preventDefault();if(!e.repeat)pause()}
  }else if(mode==='pause' && key==='KeyP'&&!e.repeat)resume();
  else if(mode==='home'&&(key==='Enter'||key==='Space')&&document.activeElement===document.body){
    e.preventDefault();if(!e.repeat)start();
  }
});
addEventListener('keyup',e=>keys.delete(({KeyW:'ArrowUp',KeyA:'ArrowLeft',KeyS:'ArrowDown',KeyD:'ArrowRight'})[e.code]||e.code));
