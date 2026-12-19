const vm=require('vm'),fs=require('fs'),assert=require('assert');
const code=fs.readFileSync(require('path').join(__dirname,'../dist/index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const els=new Map(), listeners={}, raf=[];
const classList={add(){},remove(){},toggle(){}};
function elem(id){if(!els.has(id)){const handlers={};els.set(id,{id,handlers,hidden:false,textContent:'',style:{},dataset:{},classList,addEventListener(k,v){handlers[k]=v},setAttribute(){},setPointerCapture(){},getContext(){return canvas},click(){handlers.click()}})}return els.get(id)}
const gradient={addColorStop(){}};
const canvas=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get(o,k){return o[k]||(()=>{})}});
const controls=['up','down','left','right','sprint'].map(k=>{const el=elem(k);el.dataset.key=k;return el});
const document={getElementById:elem,body:elem('body'),querySelectorAll:()=>controls,addEventListener(){}};
let time=0;
const voices=[], gains=[];
let audioContexts=0;
class AudioParamMock{
 constructor(){this.value=0;this.events=[];}
 setValueAtTime(value,at){this.events.push(['set',value,at]);this.value=value;}
 exponentialRampToValueAtTime(value,at){this.events.push(['exp',value,at]);this.value=value;}
 linearRampToValueAtTime(value,at){this.events.push(['linear',value,at]);this.value=value;}
 cancelScheduledValues(at){this.events.push(['cancel',null,at]);}
 setTargetAtTime(value,at,tc){this.events.push(['target',value,at,tc]);this.value=value;}
}
class AudioContextMock{
 constructor(){audioContexts++;this.state='running';this.destination={};}
 get currentTime(){return time/1000;}
 createGain(){const g={gain:new AudioParamMock(),connect(){},disconnect(){}};gains.push(g);return g;}
 createOscillator(){const o={frequency:new AudioParamMock(),connect(){},disconnect(){},start(at){this.startAt=at},stop(at){if(this.stopAt===undefined)this.stopAt=at;}};voices.push(o);return o;}
 resume(){this.state='running';return Promise.resolve();}
}
const context={document,innerWidth:1280,innerHeight:800,devicePixelRatio:1,localStorage:{getItem(){return '0'},setItem(){}},window:{AudioContext:AudioContextMock},navigator:{userAgent:'Test Desktop',audioSession:{type:'auto'}},performance:{now:()=>time},requestAnimationFrame:fn=>raf.push(fn),addEventListener:(k,v)=>listeners[k]=v,Math,console};
vm.runInNewContext(code,context);
function advance(seconds){for(let i=0;i<Math.round(seconds*60);i++){time+=1000/60;raf.shift()(time)}}
function key(k,down=true){listeners[down?'keydown':'keyup']({key:k,preventDefault(){}})}
function state(){return document.body.dataset.state}
function pos(){return Number(document.body.dataset.distance)}
advance(.1);assert.equal(state(),'menu');assert.equal(elem('start').disabled,false);
elem('start').handlers.touchend({preventDefault(){}});
elem('start').click();advance(.1);assert.equal(state(),'play');assert.equal(elem('overlay').hidden,true);
listeners.blur();assert.equal(state(),'play');assert.equal(audioContexts,1);assert.equal(voices.length,2);assert.equal(context.navigator.audioSession.type,'playback');console.log('PASS: touch start, duplicate click, focus change and single audio context');
const beforeFall=voices.length;
key('ArrowLeft');advance(.8);key('ArrowLeft',false);assert.equal(state(),'fall');
assert.equal(voices.length-beforeFall,2,'falling whistle has two voices');
const whistle=voices[beforeFall];assert(whistle.stopAt-whistle.startAt>1,'whistle lasts throughout the fall');
assert(whistle.frequency.events.length>20,'whistle warbles and descends');
assert(whistle.frequency.events[0][1]===430&&whistle.frequency.value<150,'falling pitch sweep');
advance(2);assert.equal(state(),'lost');assert.equal(voices.length-beforeFall,5,'fall and landing cues play once');
console.log('PASS: long pitch-sweeping falling sound and comic landing');
elem('start').click();key('ArrowUp');advance(1.8);key('ArrowUp',false);assert(pos()>10&&pos()<11);
const beforeBump=voices.length;advance(3.2);assert.equal(state(),'lost');assert(voices.slice(beforeBump).some(o=>o.frequency.events[0][1]===125),'bump effect triggered');console.log('PASS: piston pushed stationary character off the cliff with spring sound');
elem('start').click();elem('pause').click();assert.equal(state(),'pause');elem('start').click();assert.equal(state(),'play');
const up=elem('up');up.handlers.pointerdown({preventDefault(){},pointerId:1});advance(.5);up.handlers.pointerup({pointerId:1});assert(pos()>4);console.log('PASS: pointer controls, pause and restart');
elem('pause').click();elem('restart').click();assert.equal(state(),'play');
// Use forward/back timing to wait for each piston to open. This models a player observing phase at each section.
let elapsed=0;
for(let i=0;i<15;i++){
 const bz=10+i*9.1,len=2.5+i%3*.25,phase=(i*1.17+.28)%3;
 // Move to safe waiting position just before the piston.
 let target=bz-.55;key('ArrowUp');while(pos()<target-.06){advance(1/60);elapsed+=1/60;assert.equal(state(),'play', 'approach '+i)}key('ArrowUp',false);
 // Wait until beginning of retract/open interval. Then sprint past before the next extension.
 let u=(elapsed+phase)%3;
 while(u<2.22||u>2.42){advance(1/60);elapsed+=1/60;u=(elapsed+phase)%3;if(state()!=='play')throw Error('wait '+i)}
 key('Shift');key('ArrowUp');while(pos()<bz+len+.5){advance(1/60);elapsed+=1/60;assert.equal(state(),'play','cross '+i)}key('ArrowUp',false);key('Shift',false);
}
key('ArrowUp');key('Shift');while(state()==='play'){advance(1/60);elapsed+=1/60;if(elapsed>120)throw Error('timeout')}assert.equal(state(),'won');assert.deepEqual(voices.slice(-5).map(o=>o.frequency.events[0][1]),[392,494,587,784,988]);console.log('PASS: all 15 pistons can be crossed, finish reached and victory flourish plays');
elem('start').click();elem('sound').click();assert.equal(gains[0].gain.value,0);assert.equal(context.navigator.audioSession.type,'auto');
const beforeMuted=voices.length;key('ArrowLeft');advance(.8);key('ArrowLeft',false);advance(2);assert.equal(state(),'lost');assert.equal(voices.length,beforeMuted,'all effects suppressed while muted');
elem('sound').click();assert.equal(gains[0].gain.value,.78);assert.equal(context.navigator.audioSession.type,'playback');assert.equal(voices.length,beforeMuted+1,'unmute preview cue');assert.equal(audioContexts,1);
console.log('PASS: mute silences every effect, unmute restores sound without creating another context');
