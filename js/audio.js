// All sound is synthesised, so nothing has to be downloaded.
const Snd={ctx:null,on:true,last:{},
 init(){if(this.ctx)return;try{const C=window.AudioContext||window.webkitAudioContext;this.ctx=new C();this.out=this.ctx.createGain();this.out.gain.value=this.on?.55:0;const cp=this.ctx.createDynamicsCompressor();this.out.connect(cp);cp.connect(this.ctx.destination);
  const n=this.ctx.sampleRate*2,b=this.ctx.createBuffer(1,n,this.ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;this.noise=b;
  this.din=this.loop(420,.7);this.hoof=this.loop(130,1.2)}catch(e){this.ctx=null}},
 loop(f,q){const s=this.ctx.createBufferSource();s.buffer=this.noise;s.loop=true;const fl=this.ctx.createBiquadFilter();fl.type='bandpass';fl.frequency.value=f;fl.Q.value=q;const g=this.ctx.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(this.out);s.start();return g},
 toggle(){this.on=!this.on;this.init();if(this.ctx)this.out.gain.value=this.on?.55:0;return this.on},
 gate(k,ms){const t=performance.now();if(t-(this.last[k]||0)<ms)return false;this.last[k]=t;return !!this.ctx&&this.on},
 burst(f,q,dur,vol,type='bandpass',f2){const c=this.ctx,t=c.currentTime,s=c.createBufferSource();s.buffer=this.noise;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);fl.Q.value=q;const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(fl);fl.connect(g);g.connect(this.out);s.start(t,Math.random());s.stop(t+dur)},
 tone(f,dur,vol,type='sine',at=0,f2){const c=this.ctx,t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.06,dur/4));g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+dur+.02)},
 clash(v=1){if(!this.gate('clash',55))return;this.tone(rnd(1500,3400),.12,.05*v,'square');this.burst(rnd(2500,5000),3,.09,.22*v)},
 volley(){if(this.gate('vol',160))this.burst(900,1.2,.5,.3,'bandpass',3200)},
 boom(){if(!this.gate('boom',120))return;this.burst(180,.6,.9,.9,'lowpass',50);this.tone(80,.5,.4,'sine',0,35)},
 thump(){if(this.gate('th',160))this.burst(160,.8,.3,.5,'lowpass')},
 horn(a=1){if(!this.gate('horn',900))return;for(const[f,t,d]of[[146*a,0,.7],[220*a,.55,1.3]]){this.tone(f,d,.11,'sawtooth',t);this.tone(f*1.005,d,.08,'triangle',t);this.tone(f*2,d,.03,'sawtooth',t)}},
 cry(){if(!this.gate('cry',900))return;for(let i=0;i<9;i++)this.tone(rnd(130,250),rnd(.7,1.2),.035,'sawtooth',rnd(.16),rnd(100,170));this.burst(700,.7,1,.25)},
 ack(k){if(!this.gate('ack',90))return;if(k==='att'){this.tone(196,.1,.1,'sawtooth');this.tone(294,.2,.09,'sawtooth',.09)}else if(k==='grp'){this.tone(330,.08,.09,'triangle');this.tone(440,.08,.09,'triangle',.07);this.tone(554,.14,.09,'triangle',.14)}else this.tone(110,.12,.2,'sine',0,70)},
 click(){if(this.gate('cl',40))this.tone(420,.06,.08,'triangle')},
 coin(){if(this.gate('co',80)){this.tone(1300,.12,.06,'triangle');this.tone(1900,.2,.05,'triangle',.06)}},
 drum(){if(this.gate('dr',200)){for(const t of[0,.3,.45]){this.tone(95,.25,.35,'sine',t,50)}}},
 levels(d,h){if(!this.ctx)return;const t=this.ctx.currentTime;this.din.gain.setTargetAtTime(d,t,.4);this.hoof.gain.setTargetAtTime(h,t,.3)}
};
