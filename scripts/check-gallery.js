// Exercise the real infinite track renderer in both directions and across set boundaries.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('assets/js/features/projects.js','utf8');
const code=source.slice(source.indexOf('    function renderSlide()'),source.indexOf('    function killSlide'));
let selected;
const state={markedSlideStep:undefined,rollNumber:n=>state.phase=n,S:{pitch:360,cur:0,wrap:x=>((x+4320)%1080+1080)%1080-4320},N:3,track:{style:{}},activeIdx:0,markCurrentSlide:n=>selected=n};
vm.createContext(state);vm.runInContext(code,state);
for(const x of [0,-360,-720,-1080,-1440,360,720,1080,1440]){state.S.cur=x;vm.runInContext('renderSlide()',state);assert.ok(selected>=0&&selected<3);assert.match(state.track.style.transform,/translate3d\(/);}
for(const x of [-1400,-500,100,1700]){state.S.cur=x;vm.runInContext('renderSlide()',state);const a=state.track.style.transform;state.S.cur=x+1080;vm.runInContext('renderSlide()',state);assert.equal(state.track.style.transform,a,'Equivalent repeated sets land at identical positions');}
state.S.cur=-450;
vm.runInContext('renderSlide()',state);
assert.equal(state.phase,1,'Free scrolling always leaves a complete number visible');
assert.equal(state.S.cur,-450,'Gallery retains its fractional position');
state.S.tgt = -575;
state.snapSlideStep(-1);
assert.equal(state.S.tgt, -720, 'Next aligns from the visible project during a partial scroll');
state.snapSlideStep(-1);
assert.equal(state.S.tgt, -1080, 'Rapid clicks advance from the queued destination');
state.S.arrowStep = null;
state.S.cur = 250;
state.snapSlideStep(1);
assert.equal(state.S.tgt, 720, 'Previous aligns across the loop boundary');
state.S.cur = -450;
let paints=0, transform=state.track.style.transform;
Object.defineProperty(state.track.style,'transform',{get:()=>transform,set:value=>{paints++;transform=value;}});
for(let frame=0;frame<120;frame++)vm.runInContext('renderSlide()',state);
assert.equal(paints,0,'A settled gallery does not rewrite its track each frame');
state.S.paintedPosition=null;
vm.runInContext('renderSlide()',state);
assert.equal(paints,1,'Rebuilding the gallery invalidates the last paint even at the same position');
state.S.cur+=1;
vm.runInContext('renderSlide()',state);
assert.equal(paints,2,'Moving the track paints immediately after an idle period');
assert.ok(!source.includes('paintInertia'),'Per-card velocity spacing is removed');
console.log('Gallery loop continuity and uniform track motion passed.');
