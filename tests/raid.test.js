const {test}=require('node:test');
const assert=require('node:assert/strict');
const Raid=require('../src/engine.js');

function seeded(n){
  return ()=> ((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}

test('rage must be full, clears projectiles and grants temporary invulnerability',()=>{
  const g=new Raid(450,975);
  g.charge(99);
  assert.equal(g.unleash(),false);
  g.charge(5);
  g.hostile(80,80,0,120,'996');
  g.laser(80,60,'加班');
  assert.ok(g.unleash());
  assert.equal(g.meter+g.bad.length+g.lasers.length,0);
  assert.equal(g.items.length,1);
  g.hurt('test');
  assert.equal(g.hp,4);
  for(let i=0;i<255;i++)g.step(1/120);
  g.hurt('test');
  g.hurt('again');
  assert.equal(g.hp,3);
});

test('a mid-round choice freezes time and cannot be applied twice',()=>{
  for(let n=0;n<3;n++){
    const g=new Raid(450,975,undefined,seeded(18));
    while(g.t<12 && g.state==='play')g.step(1/120);
    assert.equal(g.state,'pick');
    const time=g.t;
    g.step(1/120);
    assert.equal(g.t,time);
    g.choose(n);g.choose((n+1)%3);
    assert.equal(g.perk,n);
    assert.equal(g.score(300),n===2?450:300);
    if(n===1)assert.equal(g.hp,5);
  }
});

test('complete runs at touch and desktop sizes, all perks, no postgame mutation',()=>{
  for(const [w,h] of [[450,970],[656,820]]){
    for(let n=0;n<3;n++){
      let wins=0;
      for(let seed=1;seed<=12;seed++){
        let ends=0;
        const g=new Raid(w,h,key=>{if(key==='finish')ends++},seeded(seed));
        while(g.t<70 && !['lost','won'].includes(g.state)){
          if(g.state==='pick')g.choose(n);
          const foe=g.foes.filter(f=>f.y<g.p.y-10).sort((a,b)=>b.y-a.y)[0];
          // Dodge telegraphed overtime lanes instead of flying into them.
          const hazard=g.lasers.find(b=>b.wait<.5 && Math.abs(b.x-g.p.x)<b.width/2+40);
          if(hazard)g.aim(hazard.x+(hazard.x<w/2?105:-105),g.p.y);
          else if(foe)g.aim(foe.x,g.p.y);
          g.unleash();
          g.step(1/120);
        }
        if(g.state==='won')wins++;
        assert.equal(ends,1);
        assert.ok(g.t>0 && g.shot>0 && g.salary>0);
        const prev=JSON.stringify(g);
        g.step(1/120);
        assert.equal(JSON.stringify(g),prev);
      }
      assert.ok(wins>0,'at least one reachable victory per build');
    }
  }
});
