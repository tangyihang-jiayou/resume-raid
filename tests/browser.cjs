// Pass an HTTP URL or first run "npm run pack" to test the self-contained file.
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const url=process.argv[2]||pathToFileURL('lab/resume-raid.html').href;

async function check(engine,phone) {
  const browser=await engine.launch(engine===chromium && process.env.CHROME ? {channel:'chrome'} : {});
  const name=engine.name()+(phone?'-phone':'-desktop');
  try {
    const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1366,height:768},hasTouch:phone,isMobile:phone});
    const errors=[];
    p.on('pageerror',err=>errors.push(String(err)));
    p.on('requestfailed',req=>errors.push(req.url().substring(0,180)+' '+req.failure()?.errorText));
    p.setDefaultTimeout(12000);
    const click=locator=>phone?p.tap(locator):p.click(locator);
    const shot=async key=>{
      if(process.env.CAPTURE)await p.screenshot({path:'lab/'+name+'-'+key+'.png',animations:'disabled'});
    };
    // Stable enemy formations, independent of frame rate and visual particle RNG.
    await p.addInitScript(()=>{
      Math.random=(()=>{let n=45;return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)})();
    });
    await p.goto(url,{timeout:60000});
    await p.evaluate(()=>document.fonts.ready);
    await shot('home');
    await click('#collection');
    assert.equal(await p.locator('.locked').count(),6);
    await click('.close');
    await click('.tools .sound');
    await click('#help');
    await click('#go');
    await p.waitForSelector('#hold');
    await p.evaluate(()=>{let n=67; game.rand=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)});
    await p.waitForTimeout(300);
    if(phone) {

      await p.touchscreen.tap(150,640);
    } else {
      await p.keyboard.down('ArrowRight');
      await p.waitForTimeout(220);
      await p.keyboard.up('ArrowRight');
      assert.ok(await p.evaluate(()=>game.p.tx>game.w/2));
    }
    await click('#hold');
    const time=await p.evaluate(()=>game.t);
    await p.waitForTimeout(125);
    assert.equal(await p.evaluate(()=>game.t),time);
    await click('.actions .sound');
    await click('#continue');
    // Feed the same controls as a player, advancing the fixed simulation without waiting for real time.
    async function fly(stop){
      return p.evaluate(stop=>{
        cancelAnimationFrame(loopId);
        let ticks=0;
        while(mode==='play' && game.t<stop){
          const p=game.p;
          const foe=game.foes.filter(f=>f.y<p.y-65).sort((a,b)=>b.y-a.y)[0];
          const dodge=game.lasers.find(b=>b.wait<.46 && Math.abs(b.x-p.x)<b.width/2+25);
          game.aim(dodge?dodge.x+(dodge.x<game.w/2?95:-95):(foe?.x??p.x),game.h*.8);
          game.unleash();
          game.step(1/120);
          if(++ticks%24===0)picture.draw(game,.2);
        }
        picture.draw(game,.05);
        return mode;
      },stop);
    }
    assert.equal(await fly(13),'pick');
    await shot('perk');
    await click('[data-pick="1"]');
    assert.equal(await fly(26.4),'play');
    await shot('boss');
    assert.equal(await fly(80),'wait');
    await p.waitForSelector('[data-offer="1"]');
    await shot('offer');
    await click('[data-offer="1"]');
    assert.equal(await p.evaluate(()=>report.salary===game.salary*2 && report.win),true);
    await shot('result');
    await click('#share');
    await p.waitForSelector('#download');
    await shot('poster');
    assert.deepEqual(await p.evaluate(()=>[$('poster').naturalWidth,$('poster').naturalHeight]),[1080,1920]);
    await click('.close');
    await click('#again');
    await p.waitForSelector('#hold');
    assert.equal(await p.evaluate(()=>game.hp===4 && game.perk===-1),true);
    await click('#hold');
    await click('#back');
    await click('#collection');
    assert.equal(await p.locator('.locked').count(),5);
    assert.deepEqual(errors,[]);
    console.log('PASS',name,url);
  } finally { await browser.close() }
}
(async()=>{await check(chromium,false);await check(webkit,true)})().catch(err=>{console.error(err);process.exitCode=1});
