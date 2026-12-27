// Arcade effects. Browser-native synthesis keeps local copies playable offline.
(() => {
  'use strict';
  let ctx, bus, staticBuffer, enabled = true, scene = 'menu';
  const last = new Map();
  const gaps = { shoot: .105, hit: .073, boom: .085, coin: .065, hurt: .2 };
  const active = () => scene === 'play' || scene === 'boss';

  function sync() {
    if (bus) {
      const gain = enabled && !document.hidden ? (scene === 'pause' ? .25 : .9) : 0;
      bus.gain.setTargetAtTime(gain, ctx.currentTime, .006);
    }
  }

  function unlock() {
    if (!enabled) return;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!ctx && Context) {
      try {
        ctx = new Context();
        bus = ctx.createGain();
        bus.connect(ctx.destination);
        staticBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .65), ctx.sampleRate);
        const samples = staticBuffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
      } catch {
        // Sound is optional on browsers without usable audio hardware.
        return;
      }
    }
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
    sync();
  }

  function set(on) {
    enabled = !!on;
    if (enabled) unlock();
    else sync();
  }

  function mode(next) {
    if (next === 'play' && !active() && scene !== 'pause') {
      last.clear();
    }
    scene = next;
    sync();
  }

  // Short swept resonances and filtered noise share a soft attack and decay.
  function voice(type, from, to, seconds, level, delay = 0, attack = .003) {
    const t = ctx.currentTime + delay;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(level, t + attack);
    env.gain.exponentialRampToValueAtTime(.00001, t + seconds);
    env.connect(bus);
    let src, sweep;
    if (type === 'paper' || type === 'thud') {
      src = ctx.createBufferSource();
      src.buffer = staticBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = type === 'paper' ? 'bandpass' : 'lowpass';
      filter.Q.value = .8;
      src.connect(filter).connect(env);
      sweep = filter.frequency;
    } else {
      src = ctx.createOscillator();
      src.type = type;
      src.connect(env);
      sweep = src.frequency;
    }
    sweep.setValueAtTime(from, t);
    sweep.exponentialRampToValueAtTime(to, t + seconds * .77);
    src.start(t);
    src.stop(t + seconds);
  }

  const cues = {
    click() {
      voice('paper', 3300, 850, .065, .15);
      voice('sine', 910, 510, .072, .1);
    },
    launch() {
      voice('thud', 1200, 130, .29, .48);
      voice('paper', 380, 5800, .6, .21, .04, .2);
      voice('triangle', 130, 1500, .5, .105, .03, .1);
    },
    shoot() {
      const boost = scene === 'boss';
      voice('paper', 3900, 1000, .068, .065);
      voice('paper', 1550, 570, .13, .058, .017, .025);
      voice('sine', (boost ? 730 : 580) + Math.random() * 110, 125, .084, .052);
      if (boost) voice('triangle', 252, 84, .097, .046);
    },
    hit() {
      voice('paper', 1750 + Math.random() * 800, 450, .06, .13);
      voice('triangle', 270, 94, .088, .072);
    },
    boom() {
      voice('thud', 3200, 96, .36, .37);
      voice('sine', 153, 42, .29, .26);
      voice('paper', 1450, 550, .19, .11, .05);
    },
    hurt() {
      voice('paper', 5000, 155, .31, .3);
      voice('triangle', 640, 57, .38, .25);
      voice('triangle', 343, 40, .34, .17, .07);
    },
    coin() {
      const ping = 1330 + Math.random() * 150;
      voice('sine', ping, ping * 1.4, .145, .089);
      voice('sine', ping * 2.35, ping * 2.4, .1, .022);
    },
    power() {
      voice('sine', 580, 1790, .31, .135, 0, .065);
      voice('triangle', 305, 1470, .25, .09, .065, .035);
    },
    fever() {
      voice('thud', 170, 3400, .6, .32, 0, .25);
      voice('triangle', 130, 930, .53, .13, 0, .23);
      voice('sine', 750, 2300, .34, .09, .17, .07);
      voice('sine', 200, 55, .38, .3, .25);
    },
    warn() {
      for (const offset of [0, .22]) {
        voice('triangle', 465, 873, .2, .15, offset, .04);
        voice('sine', 475, 875, .2, .09, offset, .038);
      }
    },
    win() {
      voice('paper', 780, 4000, .6, .22, 0, .23);
      voice('triangle', 214, 1620, .45, .14, 0, .13);
      for (let i = 0; i < 5; i++) {
        const f = 840 + Math.random() * 1510;
        voice('sine', f, f * 1.18, .36, .062, .23 + .076 * i);
      }
    },
    lose() {
      voice('triangle', 635, 74, .89, .18, 0, .14);
      voice('triangle', 620, 62, .86, .12, .02, .12);
      voice('thud', 1500, 100, .34, .31, .54);
    },
    stamp() {
      voice('thud', 2000, 640, .17, .55);
      voice('sine', 230, 60, .21, .28);
      voice('paper', 4200, 600, .11, .2, .055);
    },
  };

  function fx(name) {
    if (!enabled || !bus || !staticBuffer || document.hidden || !Object.prototype.hasOwnProperty.call(cues, name)) return;
    if (ctx.currentTime - (last.get(name) ?? -1) < (gaps[name] ?? .04)) return;
    last.set(name, ctx.currentTime);
    cues[name]();
  }

  document.addEventListener('visibilitychange', sync);
  window.snd = { unlock, set, mode, fx };
})();
