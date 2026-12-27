// Fixed-step simulation. World units stay independent of the canvas pixel ratio.
class Raid {
  constructor(width, height, emit = () => {}, random = Math.random) {
    this.w = width;
    this.h = height;
    this.emit = emit;
    this.rand = random;
    this.p = {x:width/2, y:height*.82, tx:width/2, ty:height*.82, roll:0};
    this.state = 'play';
    this.t = this.shot = this.kills = this.salary = this.hits = 0;
    this.combo = this.best = this.chain = this.meter = this.blast = 0;
    this.invincible = this.stun = 0;
    this.hp = 4;
    this.next = .18;
    this.fire = .14;
    this.wave = 0;
    this.perk = -1;
    this.foes = [];
    this.bad = [];
    this.shots = [];
    this.items = [];
    this.lasers = [];
    this.boss = null;
    this.reason = '';
  }

  resize(w,h) {
    const sx = w/this.w, sy = h/this.h;
    for (const group of [this.foes,this.shots,this.bad,this.items,this.lasers,[this.p]]) {
      for (const obj of group) {
        obj.x *= sx;
        if ('y' in obj) obj.y *= sy;
        if ('base' in obj) obj.base *= sx;
      }
    }
    this.p.tx *= sx;
    this.p.ty *= sy;
    this.w = w;
    this.h = h;
  }

  aim(x, y) {
    this.p.tx = Math.max(28, Math.min(x, this.w-28));
    this.p.ty = Math.max(this.h*.49,Math.min(y,this.h*.9));
  }

  sound(name) { this.emit('sound',name) }
  announce(text,sub,alt=false) { this.emit('announce',{text,sub,alt}) }
  text(x,y,label,color) { this.emit('text',{x,y,label,color}) }
  score(amount) {
    const n = Math.round(amount * (this.perk===2 ? 1.5 : 1));
    this.salary += n;
    return n;
  }

  charge(amount) {
    if (this.blast>0 || this.meter===100) return;
    this.meter = Math.min(100,this.meter+amount);
    if (this.meter===100) this.sound('power');
  }

  choose(n) {
    if (this.state !== 'pick' || ![0,1,2].includes(n)) return;
    this.perk = n;
    if (n===1) this.hp = 5;
    this.state = 'play';
    this.next = this.t + .28;
    this.wave = 0;
    this.sound('power');
    this.announce('二面 · 压力测试','他们说，弹性工作制');
  }

  // A full rage bar clears danger and turns hostile projectiles into salary.
  unleash() {
    if (this.state!=='play'||this.meter<100) return false;
    this.meter = 0;
    this.blast = 2.05;
    this.sound('fever');
    this.emit('shake',8);
    for (const obj of this.bad) this.coin(obj.x,obj.y);
    this.bad.length = this.lasers.length = 0;
    this.announce('整顿职场！','弹幕变金币 · 无敌扫射',true);
    return true;
  }

  mkFoe(type,x,y,phase) {
    const config = {
      drone:[2,27,150], clock:[3,27,177], printer:[5,33,100], boss:[141,80,0]
    }[type];
    const f = {type,x,y,base:x,phase,hp:config[0],max:config[0],r:config[1],
      speed:config[2],age:0,flash:0,next:type==='printer'?1.38:1.03+this.rand()*.34,
      volley:0,kind:this.rand()};
    this.foes.push(f);
    return f;
  }

  spawn() {
    const i=this.wave++, second=this.perk!==-1;
    // Different formations give moving gaps instead of a uniform hail of bullets.
    const waves = second
      ? ['cpc','dcd','pcp','c c c','dpcd','pcp','ccdc','pdp','cdcc','dpcd']
      : ['ddd','d d','ddd','dc d','cd c','dpd','c c','ddd','cdcd'];
    if (i>=waves.length) {this.next=Infinity;return}
    const arr = [...waves[i]];
    if (this.rand()>.5) arr.reverse();
    const jitter = i===0 ? 0 : (this.rand()-.5)*.10;
    arr.forEach((c,j)=>{
      if (c===' ') return;
      const x=this.w*((j+.5)/arr.length+jitter);
      this.mkFoe({d:'drone',c:'clock',p:'printer'}[c],x,-30-Math.abs((arr.length-1)/2-j)*37,i*2.14+j*1.5);
    });
    this.next += second ? 1.04 : 1.19;
  }

  hostile(x,y,vx,vy,label='') {
    this.bad.push({x,y,vx,vy,label,r:label ? 16 : 9,age:0});
  }

  target(f,label,speed) {
    const a = Math.atan2(this.p.x-f.x,Math.max(100,this.p.y-f.y));
    this.hostile(f.x,f.y+20,Math.sin(a)*speed,Math.cos(a)*speed,label);
  }

  laser(x,width,label) {
    this.lasers.push({x,width,label,wait:1.08,life:1.51});
    this.sound('warn');
  }

  foeStep(f,dt) {
    f.age += dt;
    f.flash = Math.max(0,f.flash-dt);
    if (f.type==='boss') { this.bossStep(f); return }
    f.x = Math.max(32,Math.min(this.w-32, f.base+Math.sin(f.age*2.2+f.phase)*(f.type==='printer'?18:39)));
    const rate=this.h/820;
    f.y += dt * rate * f.speed*(f.type==='printer' && f.age>2.4 ? 2.24 : 1);
    if (f.y>this.h+60) {f.hp=0;return}
    if (f.age>f.next && f.y<this.p.y-105) {
      if (f.type==='printer') {
        this.laser(f.x,65,'加班');
        f.next=Infinity;
      } else if (f.type==='clock') {
        this.target(f,f.kind>.48?'996':'单休',206*rate);
        f.next+=1.55;
      } else {
        if (f.kind>.36 || f.phase===1.5) {
          this.hostile(f.x,f.y+15,0,185*rate,f.kind>.68?'已读':'');
        }
        f.next=Infinity;
      }
    }
    if (Math.hypot(this.p.x-f.x,this.p.y-f.y)<f.r+9) {
      if (this.blast>0) this.damage(f,10);
      else {
        this.hurt(({clock:'夺命闹钟',drone:'已读不回',printer:'加班通知'})[f.type]);
        f.hp=0;
      }
    }
  }

  bossStep(f) {
    const k=f.age, furious=f.hp<=f.max*.48;
    f.y = this.h*.265 - (this.h*.265+100)*Math.max(0,1-k/1.1)**3 + Math.sin(k*3)*13;
    f.x = this.w/2 + Math.sin((k-1)*1.17)*(this.w/2-109)*Math.min(1,k);
    if (k<f.next) return;
    const i=f.volley++%8, rate=this.h/820;
    const sayings=['你能接受加班吗？','应届生要五年经验！','公司就是你的家！','工资按梦想结算！','上份工作为啥裸辞？','年轻人要多吃饼！','周末自愿来团建！','回去等通知吧！'];
    if (i%2===0) {
      this.emit('talk',sayings[(Math.floor(f.kind*8)+Math.floor(f.volley/2))%8]);
      const n=furious ? 9 : 7;
      for(let j=0;j<n;j++){
        const a=(j-(n-1)/2)*.31 + Math.sin(k)*.12;
        this.hostile(f.x,f.y+44,Math.sin(a)*212*rate,Math.cos(a)*212*rate,j===(n-1)/2?'画饼':'');
      }
    } else if (i===3 || i===7) {
      this.laser(this.p.x,89,'调休');
      if (furious) this.laser((this.p.x+this.w/2)%this.w,69,'加班');
    } else {
      this.target(f,i===1?'996':'背锅',262*rate);
      for (const side of [-1,1]) this.hostile(f.x+side*62,f.y+43,side*17,250*rate);
    }
    f.next=k+(furious?.89:1.16);
  }

  coin(x,y) { this.items.push({x,y,age:0,vx:160*(this.rand()-.5),vy:-155*this.rand(),type:'coin'}) }

  damage(f,n) {
    if (f.hp<=0 || f.y<90) return;
    f.hp=Math.max(0,f.hp-n);
    f.flash=.07;
    this.emit('impact',f);
    this.charge(f===this.boss ? 1.28 : 1.4);
    this.hits++;
    if (f.hp>0) {
      if (f===this.boss && this.hits%5===0) this.coin(f.x+(this.rand()-.5)*110,f.y+42);
      this.sound('hit');
      return;
    }
    this.kills++;
    this.combo++;
    this.chain=2.35;
    this.best=Math.max(this.combo,this.best);
    this.charge(4);
    const boss=f===this.boss;
    const reward = this.score(boss ? 5000 : ({drone:260,clock:400,printer:550})[f.type]+Math.min(10,this.combo)*20);
    this.text(f.x,f.y-18,'+'+reward,'#fff23a');
    this.sound('boom');
    this.emit('burst',f);
    this.emit('shake',boss ? 14 : 2.5);
    if (!boss) {
      this.coin(f.x,f.y);
      if (this.kills%9===5) this.items.push({x:f.x,y:f.y,type:'pass',age:0,vx:0,vy:187});
    } else this.finish(true);
  }

  hurt(reason) {
    if (this.invincible>0 || this.blast>0 || this.state!=='play') return;
    this.hp--;
    this.combo=this.chain=0;
    this.invincible=this.perk===1 ? 2.55 : 1.8;
    this.stun=.22;
    this.charge(19);
    this.sound('hurt');
    this.emit('shake',10);
    this.text(this.p.x,this.p.y-56,reason+'  -1','#ff7570');
    if (this.hp<=0) this.finish(false,reason);
  }

  finish(win,reason='') {
    this.state=win ? 'won':'lost';
    this.reason=reason;
    this.emit('finish',win);
  }

  fireStep(dt) {
    this.fire-=dt;
    if (this.fire>0) return;
    const blast=this.blast>0;
    this.fire+=blast?.08:.112;
    const directions=blast?[-.34,-.17,0,.17,.34]:(this.perk===0?[-.235,0,.235]:[0]);
    for (const a of directions) {
      const speed=860*this.h/820;
      this.shots.push({x:this.p.x+a*34,y:this.p.y-37,vx:speed*Math.sin(a),vy:-speed*Math.cos(a),
        damage:!a||blast ? 1 : .52,boost:blast,aim:!a});
      this.shot++;
    }
    this.sound('shoot');
  }

  shotStep(b,dt) {
    let nearest=null, min=105;
    if (b.aim) {
      for (const f of this.foes) {
        if (f.y>=b.y || f.hp<=0) continue;
        const d=Math.abs(f.x-b.x)+.08*(b.y-f.y);
        if (d<min) {min=d;nearest=f}
      }
      if (nearest) b.vx = Math.max(-224,Math.min(224,(nearest.x-b.x)*6));
    }
    b.y+=b.vy*dt;
    b.x+=b.vx*dt;
    for (const f of this.foes) {
      if (f.hp<=0 || f.y<90) continue;
      if (Math.hypot(f.x-b.x,f.y-b.y)<f.r+(b.boost ? 16 : 8)) {
        this.damage(f,b.damage);
        b.y=-200;
        return;
      }
    }
  }

  itemStep(it,dt) {
    it.age+=dt;
    const pass=it.type==='pass';
    it.x+=it.vx*dt;
    it.y+=it.vy*dt;
    const dx=this.p.x-it.x,dy=this.p.y-it.y,dist=Math.hypot(dx,dy);
    if (!pass && it.age>.23) {
      const v=Math.min(1350,it.age*1350);
      it.vx=dx/Math.max(1,dist)*v;
      it.vy=dy/Math.max(1,dist)*v;
    }
    if (dist<(pass ? 54:36)) {
      if (pass) {
        this.charge(38);
        this.text(it.x,it.y-52,'内推！ +38%','#56ffca');
        this.sound('power');
      } else {
        this.score(100);
        this.sound('coin');
      }
      it.done=true;
    }
  }

  step(dt) {
    if(this.state!=='play') return;
    this.t+=dt;
    for(const k of ['stun','invincible','blast','chain']) this[k]=Math.max(0,this[k]-dt);
    if (this.chain===0) this.combo=0;
    const p=this.p;
    p.roll += (Math.max(-.32,Math.min(.32,(p.tx-p.x)*.008))-p.roll)*Math.min(1,dt*12);
    const motion=1-Math.exp(-dt*22);
    p.x+=(p.tx-p.x)*motion;
    p.y+=(p.ty-p.y)*motion;

    if(this.t>=12 && this.perk<0) {
      this.state='pick';
      for(const k of ['foes','bad','lasers','items','shots']) this[k].length=0;
      this.emit('pick');
      return;
    }
    if(this.t>=24 && !this.boss) {
      this.foes.length = this.bad.length = this.lasers.length = 0;
      this.boss=this.mkFoe('boss',this.w/2,-100,0);
      this.boss.next=1.8;
      this.announce('终面 · 鲨总','只招应届生，要求五年经验',true);
      this.emit('boss');
      this.sound('warn');
    }
    if (!this.boss && this.t>=this.next) this.spawn();
    this.fireStep(dt);
    for(const f of this.foes) {
      this.foeStep(f,dt);
      if (this.state!=='play') return;
    }
    for(const b of this.shots) {
      this.shotStep(b,dt);
      if (this.state!=='play') return;
    }
    for(const b of this.bad) {
      b.age+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
      const dist=Math.hypot(b.x-p.x,b.y-p.y);
      if(this.blast>0 && dist<160) { this.coin(b.x,b.y); b.done=true }
      else if(dist<b.r+9) {
        this.hurt(b.label||'压力面试');
        b.done=true;
      }
    }
    for(const beam of this.lasers) {
      beam.life-=dt;
      beam.wait-=dt;
      if(beam.wait<0 && beam.wait>=-dt) this.sound('stamp');
      if(beam.wait<0 && Math.abs(p.x-beam.x)<beam.width/2+3) this.hurt(beam.label);
    }
    for (const it of this.items) this.itemStep(it,dt);
    this.shots=this.shots.filter(b=>b.y>-40 && b.x>-18 && b.x<this.w+18);
    this.foes=this.foes.filter(f=>f.hp>0);
    this.bad=this.bad.filter(b=>!b.done && b.y<this.h+32 && b.x>-32 && b.x<this.w+32);
    this.items=this.items.filter(it=>!it.done && it.y<this.h+45 && it.age<5);
    this.lasers=this.lasers.filter(l=>l.life>0);
  }
}
if (typeof module!=='undefined' && module.exports) module.exports=Raid;
