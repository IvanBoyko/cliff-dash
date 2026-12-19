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
const context={document,innerWidth:1280,innerHeight:800,devicePixelRatio:1,localStorage:{getItem(){return '0'},setItem(){}},window:{},performance:{now:()=>time},requestAnimationFrame:fn=>raf.push(fn),addEventListener:(k,v)=>listeners[k]=v,Math,console};
vm.runInNewContext(code,context);
function advance(seconds){for(let i=0;i<Math.round(seconds*60);i++){time+=1000/60;raf.shift()(time)}}
function key(k,down=true){listeners[down?'keydown':'keyup']({key:k,preventDefault(){}})}
function state(){return document.body.dataset.state}
function pos(){return Number(document.body.dataset.distance)}
advance(.1);assert.equal(state(),'menu');assert.equal(elem('start').disabled,false);
elem('start').handlers.pointerup({pointerType:'touch',preventDefault(){}});
elem('start').click();advance(.1);assert.equal(state(),'play');assert.equal(elem('overlay').hidden,true);
listeners.blur();assert.equal(state(),'play');console.log('PASS: touch start, duplicate click and focus change');
key('ArrowLeft');advance(.8);key('ArrowLeft',false);assert.equal(state(),'fall');advance(2);assert.equal(state(),'lost');
elem('start').click();key('ArrowUp');advance(1.8);key('ArrowUp',false);assert(pos()>10&&pos()<11);
advance(3.2);assert.equal(state(),'lost');console.log('PASS: piston pushed stationary character off the cliff');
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
key('ArrowUp');key('Shift');while(state()==='play'){advance(1/60);elapsed+=1/60;if(elapsed>120)throw Error('timeout')}assert.equal(state(),'won');console.log('PASS: all 15 pistons can be crossed and finish reached');
