const ink='#0b1134', sun='#ffda13', red='#ff383d';
class Illustrator {
  constructor(canvas,images) {
    this.cv=canvas;
    this.img=images;
    this.c=canvas.getContext('2d');
    this.gentle=matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.touch=matchMedia('(pointer:coarse)').matches;
    this.resize();
    this.reset();
  }
  reset() {
    this.bits=[];
    this.shake=this.time=this.dead=0;
    this.title=this.talk=null;
  }
  resize() {
    const w=innerWidth,h=innerHeight;
    this.ratio=Math.min(devicePixelRatio||1,2,2560/Math.max(w,h));
    this.cv.width=w*this.ratio;
    this.cv.height=h*this.ratio;
    this.s=Math.min(w/450,h/820);
    this.w=Math.min(656,w/this.s);
    this.h=h/this.s;
    this.gutter=(w/this.s-this.w)/2;
    this.inset = parseFloat(getComputedStyle(document.querySelector('#hold')).top)/this.s || 18;
  }

  event(name,data) {
    if (name==='shake') this.shake=Math.max(this.shake,data);
    if (name==='announce') this.title={...data,life:1.6};
    if (name==='talk') this.talk={text:data,life:1.55};
    if (name==='text') this.bits.push({...data,life:.86,max:.86,vy:-59,vx:0});
    if (name==='burst' || name==='impact') {
      const boom=name==='burst',boss=data.type==='boss';
      const x=data.x+(boom ? 0 : (Math.random()-.5)*data.r*1.3);
      const y=data.y+(boom ? 0 : data.r*.63);
      if(boom)this.bits.push({x,y,vx:0,vy:0,life:.36,max:.36,ring:boss?140:50});
      const count=boom ? (boss?110:17) : 3;
      for(let i=0;i<count;i++){
        const angle=i*2.4+Math.random(),speed=(boom?155:70)*(1+Math.random()*1.2)*(boss?1.6:1);
        const life=boom ? (boss?1.3:.48)*(.54+Math.random()*.72) : .16;
        this.bits.push({x,y,life,max:life,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
          color:[sun,'#ff5a09','#fff','#fff','#ff9f0d'][i%5],r:boom?6+Math.random()*7:3,star:i%4===0});
      }
    }
  }

  line(points,fill,edge=ink,width=2,close=true) {
    const c=this.c;c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    if(close)c.closePath();
    this.paint(fill,edge,width);
  }
  paint(fill,edge,width) {
    const c=this.c;
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge&&width){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
  }
  box(x,y,w,h,r,fill,edge=ink,width=3) {
    const c=this.c;c.beginPath();c.roundRect(x,y,w,h,r);
    this.paint(fill,edge,width);
  }
  circle(x,y,r,fill,edge=ink,width=2){
    const c=this.c;c.beginPath();c.arc(x,y,r,0,Math.PI*2);
    this.paint(fill,edge,width)
  }
  label(str,x,y,size,color='#fff',edge=ink,stroke=5,align='center') {
    const c=this.c;
    c.font='900 '+size+'px Pop,Heavy,sans-serif';
    c.textAlign=align;c.textBaseline='middle';
    if(edge){c.lineWidth=stroke;c.strokeStyle=edge;c.strokeText(str,x,y)}
    c.fillStyle=color;c.fillText(str,x,y);
  }
  sprite(key,x,y,w,a=0,zoom=1) {
    const c=this.c,I=this.img[key],h=w*I.height/I.width;
    c.save();c.translate(x,y);c.rotate(a);c.scale(zoom,zoom);
    c.drawImage(I,-w/2,-h/2,w,h);c.restore();
  }
  star(x,y,r,n,fill,edge=ink,ratio=.48) {
    let pts=[];
    for(let i=0;i<n*2;i++){
      const a=i*Math.PI/n-Math.PI/2,m=i%2===0 ? r : r*ratio;
      pts.push(x+Math.cos(a)*m,y+Math.sin(a)*m);
    }
    this.line(pts,fill,edge,r*.08);
  }
  coin(x,y,r) {
    this.circle(x,y+1.4,r,'#ff7600',ink,2);
    this.circle(x,y-1,r,'#ffda08',ink,1.5);
    this.circle(x,y-1,r*.77,'#ffb300','#fff37f',1.5);
    this.label('¥',x,y,r*1.32,'#fff69a','#e36a00',1.6);
  }
  backdrop(g) {
    const c=this.c,w=this.w,h=this.h,L=-this.gutter,full=w-2*L;
    if(g.boss || g.blast>0 || g.perk>=0){
      const col=c.createLinearGradient(0,0,0,h);
      if(g.blast>0){col.addColorStop(0,'#ff9c08a6');col.addColorStop(1,'#ff22113b')}
      else if(g.boss){col.addColorStop(0,'#511096bf');col.addColorStop(.58,'#3c0a854d');col.addColorStop(1,'#fe3c4f80')}
      else {col.addColorStop(0,'#004bf833');col.addColorStop(1,'#0a55e455')}
      c.fillStyle=col;c.fillRect(L,0,full,h);
    }
    if (this.gutter>16) {
      for(const x of [0,w]){
        c.save();c.setLineDash([22,17]);c.lineDashOffset=-this.time*110;
        this.line([x,0,x,h],null,'#ffffff86',2,false);c.restore();
      }
    }
    if (this.gentle)return;
    const fast=g.blast>0;
    for(let i=1; i<=(fast?72:38);i++){
      const k=((i*1.739)%1-.5);
      const x=w/2+k*full*1.1;
      const y=((this.time*(fast?1300:360)*(1+i%4*.32)+i*241.1)%(h+220))-160;
      const len=(24+(i%6)*14)*(fast?1.9:1);
      this.line([x,y,x+len*k*.28,y+len,x+2+i%3,y+len*.52],fast?'#fffeaadd':'#ffffff58',null);
    }
  }
  laser(b) {
    const c=this.c,w=b.width,x=b.x;
    c.save();c.translate(x,0);
    if(b.wait>0){
      c.fillStyle='rgba(244,30,56,'+(.12+.1*Math.sin(b.wait*21))+')';
      c.fillRect(-w/2,0,w,this.h);
      for(const s of [-1,1]) {
        c.setLineDash([14,8]);c.lineDashOffset=this.time*135;
        this.line([s*w/2,0,s*w/2,this.h],null,red,3,false);
      }
      c.setLineDash([]);
      this.label('!',0,this.h*.52,54,red,'white',6);
      this.label(b.label,0,this.h*.52+34,19,red,'white',5);
    } else {
      c.globalAlpha=Math.min(1,b.life*8);
      c.fillStyle='#fa153e';c.fillRect(-w/2,0,w,this.h);
      c.fillStyle='#ff9211';c.fillRect(-w*.4,0,w*.8,this.h);
      c.fillStyle='#fffdb4';c.fillRect(-w*.31,0,w*.62,this.h);
      for(let i=0;i<9;i++)this.star(Math.sin(i*6.3+this.time*50)*w*.4,(i*229+this.time*450)%this.h,24,4,'#fff',null,.14);
    }
    c.restore();
  }
  paper(b) {
    const c=this.c;c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vx,-b.vy));
    const golden=b.boost;
    if(golden)c.scale(1.35,1.35);
    this.line([-6,5,0,37,6,5],golden?'#fffab9':'#e9f9ffad',null);
    this.line([0,-16,-9,10,0,6,9,10],golden?'#fff880':'#fff',golden?'#95321a':'#003680',2.1);
    this.line([0,-13,0,6,7,9],golden?'#ff9900':'#69bdff',null);
    c.restore();
  }
  enemy(f,g) {
    const c=this.c,boss=f===g.boss;
    const w={boss:214,drone:81,clock:60,printer:74}[f.type];
    c.save();c.translate(f.x,f.y);
    const spin=Math.sin(f.age*(boss?3.1:5)+f.phase);
    if (!boss)c.globalAlpha=Math.min(1,Math.max(0,(f.y-56)/60));
    if (boss){
      if(f.hp<=0){
        c.globalAlpha=Math.max(0,1-this.dead*1.6);c.rotate(this.dead*6);c.scale(1+this.dead,1+this.dead);
      }
      if (f.hp<f.max*.48) this.star(0,0,117+spin*6,18,'#ff33358a','#ffdd27',.67);
    }
    this.sprite(f.type,0,0,w,spin*(boss?.042:.13),1+(f.flash>0?.045:0));
    if(f.flash>.035){
      this.star(Math.sin(f.age*39)*f.r*.5,f.r*.62,boss?28:18,6,'#fff5ae','#ff7b05',.45);
    }
    if (!boss && (f.hp<f.max || f.type==='printer')){
      this.box(-20,-f.r-11,40,6,4,ink,ink,2);
      this.box(-20,-f.r-11,Math.max(1,40*f.hp/f.max),6,3,red,null);
    }
    if (boss && this.talk?.life>0 && g.state==='play'){
      const x=Math.max(-f.x+105,Math.min(this.w-f.x-105,0));
      this.box(x-99,-108,198,36,14,'#fff',ink);
      this.line([x-11,-73,x-7,-63,x+9,-73],'#fff',ink,3,false);
      this.label(this.talk.text,x,-88,16,ink,null);
    }
    c.restore();
  }
  player(g) {
    const c=this.c,p=g.p;
    c.save();c.translate(p.x,p.y+Math.sin(this.time*5)*2);c.rotate(p.roll);
    const blast=g.blast>0;
    if (g.state==='lost'){
      c.rotate(this.dead*8);c.scale(Math.max(.01,1-this.dead),Math.max(.01,1-this.dead));
    }
    if(g.invincible>0||blast){
      const a=blast?sun:'#42ebff';
      this.circle(0,0,52+Math.sin(this.time*14)*3,a+'52',a,4);
      this.circle(0,0,49,'#ffffff29','#fff',2);
    }
    for(const x of [-20,20]){
      const d=8*Math.sin(this.time*34+x),h=(blast?107:62)+d;
      this.line([x-10,25,x, h+10,x+9,25],'#ff6400','#fb3c00',1);
      this.line([x-6,25,x,h,x+6,25],'#fff605',null);
      this.line([x-4,25,x,h*.78,x+4,25],'#fff',null);
    }
    if (g.invincible>0 && Math.sin(this.time*25)>.56)c.globalAlpha=.46;
    this.sprite('hero',0,0,93,0,1+Math.sin(this.time*6)*.019);
    c.restore();
  }
  hazard(b) {
    const c=this.c;
    if (!b.label) {
      this.circle(b.x,b.y,10,'#f91836','#870731',2);
      this.circle(b.x,b.y,6,'#ffbd2a','#fff',2);
      this.circle(b.x-2,b.y-2,2,'#fff',null);return;
    }
    c.save();c.translate(b.x,b.y);c.rotate(Math.sin(b.age*6)*.16);
    this.box(-25,-14,50,30,7,'#b50933',ink,2.4);
    this.box(-25,-16,50,28,7,'#fb243a',ink,2.4);
    this.box(-22,-13,44,22,5,null,'#ff9889',1.1);
    this.label(b.label,0,-1,b.label==='996'?21:16,'#fff',null);
    c.restore();
  }
  particles(dt){
    const c=this.c;
    for(const o of this.bits){
      o.life-=dt;
      if(o.life<=0)continue;
      const k=o.life/o.max;
      o.x+=o.vx*dt;o.y+=o.vy*dt;
      c.save();
      c.globalAlpha=Math.min(1,k*4);
      if(o.label){
        const size=o.label.length>7?19:24;
        const margin=o.label.length*size*.4;
        this.label(o.label,Math.min(this.w-margin,Math.max(o.x,margin)),Math.max(127,o.y),size*(1+.17*Math.sin(k*Math.PI)),o.color,ink,5);
      }else if(o.ring){
        this.circle(o.x,o.y,o.ring*(1-k),null,'#fff3a8',k*9);
        if(k>.36)this.star(o.x,o.y,o.ring*k,10,'#fff9ab','#ff680e',.5);
      }else{
        c.translate(o.x,o.y);c.rotate(k*7);
        o.vy+=500*dt;
        if(o.star)this.star(0,0,o.r*k,5,o.color);
        else {c.fillStyle=o.color;c.fillRect(-o.r*k,-o.r*k*.3,2*o.r*k,.68*o.r*k)}
      }
      c.restore();
    }
    this.bits=this.bits.filter(o=>o.life>0);
  }
  heart(x,y,full) {
    const c=this.c;c.save();c.translate(x,y);c.scale(.9,.9);
    c.beginPath();c.moveTo(0,13);
    c.bezierCurveTo(-28,-4,-10,-19,0,-9);c.bezierCurveTo(10,-19,28,-4,0,13);
    this.paint(full?'#ff363f':'#7885af',ink,3);
    if(full)this.circle(-6,-6,2.7,'#fff6cf',null);
    c.restore();
  }
  hud(g){
    const c=this.c,w=this.w,h=this.h,m=w/2;
    const y=Math.max(17,this.inset)+22;
    // Health, salary and stage progress stay inside portrait-safe bounds.
    const lives=g.perk===1 ? 5 : 4;
    for(let i=0;i<lives;i++)this.heart(28+i*(lives===5?27:31),y,g.hp>i);
    this.box(m-68,y-21,166,42,22,'#071235','#fff',2.4);
    this.coin(m-48,y-1,16);
    this.label('月薪',m-13,y,14,'#fff',null);
    this.label(g.salary.toLocaleString('en-US'),m+49,y+2,25,'#fff449',null,0);
    const by=y+42;
    if(g.boss) {
      this.box(18,by-8,w-36,16,8,ink,ink,3);
      const bar=(w-42)*g.boss.hp/g.boss.max;
      if(bar>0){
        this.box(21,by-6,bar,12,6,'#ff324d',null);
        this.box(22,by-5,bar,4,4,'#ffaca4',null);
      }
      this.label('鲨总 · HR',m,by,15,'#fff',ink,4);
    } else {
      const n=g.perk<0?0:1;
      this.box(m-72,by-10,150,21,12,'#12307fc4',null);
      this.label(n?'二面':'初面',m-44,by+1,14,'white',null);
      for(let i=0;i<9;i++)this.box(m-19+10*i,by-4,7,9,2,(g.t-12*n)/12*9>=i?sun:'#90bff3',null);
    }
    if(g.combo>=2){
      c.save();c.translate(26,y+74);c.transform(1,-.08,-.12,1,0,0);
      this.label(g.combo+' 连击',0,0,g.combo>=10?29:23,g.combo>=10?'#ffde00':'#fff',ink,5,'left');
      c.restore();
    }
    const ready=g.meter>=100,active=g.blast>0;
    const fill=active ? g.blast/2.05:g.meter/100;
    const my=h-38;
    c.save();c.translate(m,my);
    if(ready&&!this.gentle){const k=1+.034*Math.sin(this.time*9);c.scale(k,k)}
    this.box(-142,-19,284,38,20,ink,ready?'#fff':ink,3);
    if (fill>0)this.box(-138,-15,276*fill,30,16,active?'#ff4311':ready?'#ffad00':'#1489ec',null);
    if (fill>.05)this.box(-134,-13,268*fill,8,4,active||ready?sun:'#4ee9fa',null);
    this.line([-136,-24,-113,-24,-129,-5,-116,-5,-145,24,-137,3,-150,3],sun,ink,3);
    const msg=active?'全场无敌！':ready?(this.touch?'松手开大！':'点击或空格开大！'):'怒气  '+Math.floor(g.meter)+'%';
    this.label(msg,4,1,ready?21:17,'white',ink,4);
    c.restore();
    c.save();
    if(ready) {
      const tip=this.touch?'松手开大':'点击开大';
      const x=Math.max(66,Math.min(w-66,g.p.x));
      const y=g.p.y-73+Math.sin(this.time*7)*3;
      this.box(x-50,y-16,100,31,9,sun,ink,2.6);
      this.line([x-8,y+14,x,y+22,x+8,y+14],sun,ink,2.6,false);
      this.label(tip,x,y,16,ink,null);
    }
    c.restore();
    if (g.t<4.7&&!ready) {
      c.save();c.globalAlpha=Math.min(1,4.7-g.t);
      this.label(this.touch?'左右拖动躲避 · 自动海投':'移动鼠标或方向键 · 自动海投',m,h-82,18,'#fff',ink,5);
      c.restore();
    }
  }
  banner() {
    const c=this.c,o=this.title;
    if(!o||o.life<=0)return;
    c.save();
    const k=Math.min(1,o.life*4,(1.6-o.life)*6);
    c.translate(this.w/2,this.h*(o.text==='整顿职场！'?.32:.435));
    c.rotate(-.064);
    c.scale(k,k);
    const r=o.alt?'#f12530':'#085bda';
    this.line([-234,-15,-160,-26,-182,-39,195,-34,166,-21,235,-16,164,9,186,29,-185,29,-161,11],r,ink,4);
    this.line([-194,-23,170,-41,172,-36],sun,null);
    this.label(o.text,0,-12,41,sun,ink,9);
    this.box(-136,14,272,31,5,ink,ink,3);
    this.label(o.sub,0,31,17,'#fff',null);
    c.restore();
  }
  draw(g,dt){
    const c=this.c,s=this.s*this.ratio;
    this.time+=dt;
    if (g.state==='lost'||g.state==='won') this.dead+=dt;
    if(this.title)this.title.life-=dt;
    if(this.talk)this.talk.life-=dt;
    this.shake*=Math.exp(-dt*12);
    const amp=this.gentle?0:this.shake;
    c.resetTransform();c.clearRect(0,0,this.cv.width,this.cv.height);
    c.setTransform(s,0,0,s,this.gutter*s,0);c.lineJoin='round';c.lineCap='round';
    this.backdrop(g);
    c.save();c.translate((Math.random()-.5)*amp,(Math.random()-.5)*amp);
    for(const b of g.lasers)this.laser(b);
    for(const b of g.shots)this.paper(b);
    for(const f of g.foes)this.enemy(f,g);
    for(const it of g.items){
      if (it.type==='coin')this.coin(it.x,it.y,12);
      else {
        c.save();c.translate(it.x,it.y);c.rotate(Math.sin(it.age*7)*.11);
        this.box(-27,-16,54,32,9,'#47ffd2',ink,3);
        this.label('内推',0,1,17,ink,null);
        c.restore();
      }
    }
    this.player(g);
    this.particles(dt);
    for(const b of g.bad)this.hazard(b);
    c.restore();
    if(g.stun>0){c.fillStyle='rgba(255,45,75,'+g.stun+')';c.fillRect(-this.gutter,0,this.w+this.gutter*2,this.h)}
    this.hud(g);
    this.banner();
  }
}
