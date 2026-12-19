const vm=require('vm'),fs=require('fs'),assert=require('assert'),path=require('path');
const code=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const sprite=fs.readFileSync(path.join(__dirname,'../dist/sounds/cartoon-sprite.mp3'));
assert(sprite.length>10000);
const els=new Map(), listeners={}, raf=[], plays=[], timers=new Map();
const classList={add(){},remove(){},toggle(){}};
const gradient={addColorStop(){}};
const canvas=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get(o,k){return o[k]||(()=>{})}});
function elem(id){
 if(!els.has(id)){const handlers={};els.set(id,{id,handlers,hidden:false,textContent:'',style:{},dataset:{},classList,addEventListener(k,v){handlers[k]=v},setAttribute(){},setPointerCapture(){},getContext(){return canvas},click(){handlers.click()}})}
 return els.get(id);
}
let blocked=false;
const media=elem('audio-sprite');
Object.assign(media,{currentTime:0,ended:false,muted:false,paused:true,src:'sounds/cartoon-sprite.mp3',play(){plays.push(this.currentTime);if(blocked)return Promise.reject(Error('NotAllowedError'));this.paused=false;return Promise.resolve()},pause(){this.paused=true}});
const controls=['up','down','left','right','sprint'].map(k=>{const el=elem(k);el.dataset.key=k;return el;});
const docListeners={};
const document={getElementById:elem,body:elem('body'),querySelectorAll:()=>controls,addEventListener(k,v){docListeners[k]=v}};
const selection={rangeCount:0,isCollapsed:true,removeAllRanges(){this.rangeCount=0;this.isCollapsed=true}};

let time=0,timerId=0;
const context={document,innerWidth:390,innerHeight:844,devicePixelRatio:2,localStorage:{getItem(){return '0'},setItem(){}},window:{TouchEvent:function(){},getSelection:()=>selection},navigator:{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X)',audioSession:{type:'auto'}},performance:{now:()=>time},requestAnimationFrame:fn=>raf.push(fn),addEventListener:(k,v)=>listeners[k]=v,setTimeout:fn=>{timers.set(++timerId,fn);return timerId},clearTimeout:id=>timers.delete(id),Math,console};
vm.runInNewContext(code,context);
function advance(seconds){for(let i=0;i<Math.round(seconds*60);i++){time+=1000/60;raf.shift()(time)}}
function key(k,down=true){listeners[down?'keydown':'keyup']({key:k,preventDefault(){}})}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 elem('start').handlers.touchend({preventDefault(){}});
 elem('start').click();await flush();
 assert.equal(document.body.dataset.state,'play');
 assert.equal(context.navigator.audioSession.type,'playback');assert.deepEqual(plays,[0]);assert.equal(media.paused,false);
 console.log('PASS: iPhone touchend starts native audio immediately, with playback session');
 const touch=(id)=>({changedTouches:[{identifier:id}],cancelable:true,preventDefault(){this.prevented=true}});
 const up=elem('up'),sprint=elem('sprint');
 const mockTouchPointer={pointerType:'touch',pointerId:100,preventDefault(){}};
 up.handlers.pointerdown(mockTouchPointer);advance(.15);assert.equal(Number(document.body.dataset.distance),2,'duplicate touch pointer ignored');
 const a=touch(1),b=touch(2);up.handlers.touchstart(a);sprint.handlers.touchstart(b);assert(a.prevented&&b.prevented);
 const moved=touch(1);up.handlers.touchmove(moved);assert(moved.prevented);
 const initial=Number(document.body.dataset.distance);advance(.4);const running=Number(document.body.dataset.distance);
 assert(running-initial>2.7&&running-initial<3.2,'two fingers move and sprint simultaneously');
 sprint.handlers.touchcancel(touch(2));advance(.25);const walking=Number(document.body.dataset.distance);
 assert(walking-running>1.0&&walking-running<1.3,'releasing sprint retains forward hold');
 up.handlers.touchend(touch(1));advance(.2);assert.equal(Number(document.body.dataset.distance),walking,'releasing final finger stops movement');
 selection.rangeCount=1;selection.isCollapsed=false;docListeners.selectionchange();assert.equal(selection.rangeCount,0);
 for(const name of ['contextmenu','selectstart','dragstart']){const event=touch(3);docListeners[name](event);assert(event.prevented,name+' blocked');}
 console.log('PASS: native two-finger movement, touch cancellation and selection/callout suppression');
 media.currentTime=.35;for(const f of [...timers.values()])f();assert.equal(media.paused,true);
 key('ArrowLeft');advance(.8);key('ArrowLeft',false);await flush();
 assert.equal(document.body.dataset.state,'fall');assert.equal(plays.at(-1),3);
 advance(2);await flush();assert.equal(document.body.dataset.state,'lost');assert.equal(plays.at(-1),5);
 assert.equal(media.src,'sounds/cartoon-sprite.mp3');
 console.log('PASS: falling and landing use different segments of the same authorized element');
 elem('sound').click();assert.equal(media.muted,true);assert.equal(context.navigator.audioSession.type,'auto');assert.equal(media.paused,true);
 const mutedPlays=plays.length;elem('start').click();key('ArrowLeft');advance(.8);key('ArrowLeft',false);advance(2);assert.equal(plays.length,mutedPlays);
 blocked=true;elem('sound').click();await flush();assert.equal(elem('audio-hint').hidden,false);
 blocked=false;elem('sound').click();await flush();assert.equal(plays.at(-1),1);assert.equal(elem('audio-hint').hidden,true);assert.equal(context.navigator.audioSession.type,'playback');
 console.log('PASS: mute, visible playback error and one-tap recovery');
})().catch(err=>{console.error(err);process.exitCode=1;});
