
// Compose the shared eased-sticky offset with the project media's horizontal shift.
document.addEventListener('DOMContentLoaded',()=>{
  function sync(el){
    const y=el.style.translate.trim().split(/\s+/)[1] || '';
    const value=el.style.getPropertyValue('--case-sticky-offset');
    if(y!==value){
      if(y)el.style.setProperty('--case-sticky-offset',y);
      else el.style.removeProperty('--case-sticky-offset');
    }
  }
  const observer=new MutationObserver(records=>{
    for(const el of new Set(records.map(record=>record.target)))sync(el);
  });
  function mount(page){
    observer.disconnect();
    page.querySelectorAll('.case_details').forEach(el=>{
      sync(el);observer.observe(el,{attributes:true,attributeFilter:['style']});
    });
  }
  mount(document);
  window.barba?.hooks.afterEnter(({next})=>mount(next.container));
},{once:true});

;

(() => {
  const fine=matchMedia('(min-width:62rem) and (hover:hover) and (pointer:fine)');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const root=document.documentElement;
  let hasHome=false,label,xTo,yTo,pointer,frame=0,activeCard=null,sideX,sideY,lastX,lastY;
  let labelWidth=0,labelHeight=0,gapX=10,gapY=12,duration=.35;

  // Register before the deferred gallery bundle so it reuses this caption.
  const boundCenters=new WeakSet();
  function prepareList(page){
    for(const center of page.querySelectorAll('.work_list_center')){
      if(boundCenters.has(center))continue;
      boundCenters.add(center);
      const sync=()=>{
        if(center.querySelector(':scope > [data-caption]'))return;
        const arrow=center.closest('.projects_wrap')?.querySelector('.home_arrow_mask');
        if(!arrow)return;
        const row=document.createElement('span'),mask=document.createElement('span'),text=document.createElement('span');
        row.className='list_action';row.dataset.caption='';row.setAttribute('aria-hidden','true');
        mask.className='home_arrow_mask';text.className='home_scope_text';text.textContent='View project';
        mask.append(text);row.append(mask,arrow.cloneNode(true));
        const old=center.querySelector(':scope > .list_action');
        if(old)old.replaceWith(row);else center.append(row);
      };
      new MutationObserver(sync).observe(center,{childList:true});
      sync();
    }
  }
  prepareList(document);
  const wrapper=document.querySelector('[data-barba="container"]')?.parentElement;
  if(wrapper)new MutationObserver(records=>{
    for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1&&n.matches('[data-barba="container"]'))prepareList(n);
  }).observe(wrapper,{childList:true});
  let track,prevX,prevTime;
  const motion=new MutationObserver(records=>{
    if(!track)return;
    if(records.some(r=>r.attributeName!=='style')||!track.hasAttribute('data-coasting'))schedule();
    if(!track.hasAttribute('data-coasting')){prevX=undefined;return;}
    if(track.closest('[data-work-status="dragging"],[data-work-switching]'))return;
    const now=performance.now(),x=parseFloat(track.style.transform.split('(')[1]);
    if(Number.isFinite(prevX)&&now>prevTime&&Math.abs(x-prevX)/(now-prevTime)<.075&&x!==prevX){
      track.removeAttribute('data-coasting');schedule();
    }
    prevX=x;prevTime=now;
  });
  function mount(page){
    motion.disconnect();prevX=undefined;prepareList(page);
    track=page.querySelector('[data-work-track]');
    if(track?.closest(".projects_wrap")){
      motion.observe(track,{attributes:true,attributeFilter:['data-coasting','style']});
      motion.observe(track.closest('.projects_wrap'),{attributes:true,attributeFilter:['data-work-switching','data-work-mode','data-work-status']});
    }
    hasHome=!!page.querySelector('.home_card_wrap,.work_gallery_wrap');
  }
  function measure(){
    if(!label)return;
    const css=getComputedStyle(label);
    gapX=parseFloat(css.getPropertyValue('--portfolio-cursor-offset-x'))||10;
    gapY=parseFloat(css.getPropertyValue('--portfolio-cursor-offset-y'))||12;
    duration=parseFloat(css.getPropertyValue('--motion-cursor-duration'))||.35;
    labelWidth=label.offsetWidth;labelHeight=label.offsetHeight;
  }
  function ensureLabel(){
    if(label)return;
    label=document.createElement('span');
    label.className='case_cursor home_project_cursor';
    label.setAttribute('aria-hidden','true');
    label.textContent='View project';
    document.body.append(label);
    gsap.set(label,{position:'fixed',left:0,top:0,pointerEvents:'none',autoAlpha:0});
    measure();
  }
  function stopMotion(){
    xTo?.tween.kill();yTo?.tween.kill();xTo=yTo=null;
    lastX=lastY=undefined;
  }
  function hide(){
    if(!activeCard)return;
    activeCard.removeAttribute('data-card-active');activeCard=null;sideX=sideY=undefined;
    stopMotion();
    gsap.set(label,{autoAlpha:0});
  }
  function snap(x,y){
    // Never let a tween continue from a previous card or the last entry point.
    stopMotion();
    gsap.set(label,{x,y,autoAlpha:1});
    lastX=x;lastY=y;
    if(!reduced.matches){
      xTo=gsap.quickTo(label,'x',{duration,ease:'expo.out'});
      yTo=gsap.quickTo(label,'y',{duration,ease:'expo.out'});
    }
  }
  const sides=new WeakMap();
  function placement(el,p,w,h){
    const sx=p.x+gapX+w<=innerWidth-8?1:-1,sy=p.y+gapY+h<=innerHeight-8?1:-1;
    if(sides.get(el)===sx+3*sy)return [sx,sy];
    sides.set(el,sx+3*sy);
    const fx=sx<0?'calc(-100% - 2 * var(--portfolio-cursor-offset-x))':'0px';
    const fy=sy<0?'calc(-100% - 2 * var(--portfolio-cursor-offset-y))':'0px';
    if(el.style.getPropertyValue('--flip-x')!==fx)el.style.setProperty('--flip-x',fx);
    if(el.style.getPropertyValue('--flip-y')!==fy)el.style.setProperty('--flip-y',fy);
    return [sx,sy];
  }
  function paint(){
    frame=0;
    if(!hasHome||!pointer||!fine.matches||root.hasAttribute('data-transitioning')||root.hasAttribute('data-loader-active')||document.hidden||document.querySelector('[data-mini-showreel-status="active"]')){hide();return;}
    if(track?.hasAttribute('data-coasting')){hide();return;}
    const pointerTarget=document.elementFromPoint(pointer.x,pointer.y);
    const hit=pointerTarget?.closest('.home_card_wrap,.work_gallery_wrap .work_card_link');
    if(hit?.closest('[data-work-status="dragging"],[data-work-switching],[data-work-mode="list"]')){hide();return;}
    if(!hit){hide();return;}
    ensureLabel();
    if(activeCard!==hit){
      activeCard?.removeAttribute('data-card-active');
      const gallery=hit.matches('.work_card_link');
      if(gallery)hit.setAttribute('data-card-active','');
      label.toggleAttribute('data-grab-offset',gallery);
      measure();
    }
    const [nextSideX,nextSideY]=placement(label,pointer,labelWidth,labelHeight);
    const x=pointer.x+18,y=pointer.y+22;
    if(activeCard!==hit||sideX!==nextSideX||sideY!==nextSideY||reduced.matches||!xTo||!yTo){
      activeCard=hit;sideX=nextSideX;sideY=nextSideY;
      snap(x,y);
    }else{
      if(x!==lastX){lastX=x;xTo(x);}
      if(y!==lastY){lastY=y;yTo(y);}
    }
  }
  function schedule(){if(!frame&&hasHome)frame=requestAnimationFrame(paint);}
  function reset(){pointer=null;hide();}
  // Finish only the existing follower's position tweens on re-entry, before paint.
  const seen=new WeakSet();
  function watchFollowers(){
    document.querySelectorAll('.case_cursor:not(.home_project_cursor),.jk_close_cursor').forEach(el=>{
      if(seen.has(el))return;
      seen.add(el);
      let shown=false,kind='',px=0,py=0;
      const resize=new ResizeObserver(()=>{px=el.offsetWidth;py=el.offsetHeight;});
      resize.observe(el);
      const sync=()=>{
        const visible=el.style.opacity==='1'&&el.style.visibility!=='hidden';
        const next=el.dataset.cursorKind||'media';
        const entering=visible&&(!shown||next!==kind);
        shown=visible;kind=next;
        if(visible&&pointer)placement(el,pointer,px||el.offsetWidth,py||el.offsetHeight);
        if(entering)for(const t of gsap.getTweensOf(el)){
          if('x' in t.vars||'y' in t.vars)t.progress(1).pause();
        }
      };
      new MutationObserver(sync).observe(el,{attributes:true,attributeFilter:['style','data-cursor-kind']});
      sync();
    });
  }
  function boot(){
    mount(document);
    watchFollowers();
    new MutationObserver(watchFollowers).observe(document.body,{childList:true});
    if(!window.gsap)return;
    document.addEventListener('pointermove',event=>{
      if(event.pointerType==='touch'||!fine.matches)return;
      pointer={x:event.clientX,y:event.clientY};schedule();
    },{passive:true});
    document.addEventListener('pointerout',event=>{
      if(!event.relatedTarget){reset();return;}
      // React even if the pointer leaves and re-enters between rendered frames.
      if(activeCard&&event.target instanceof Element&&activeCard.contains(event.target)&&!activeCard.contains(event.relatedTarget))hide();
    });
    document.addEventListener('wheel',e=>{
      if(!track||!fine.matches)return;
      pointer={x:e.clientX,y:e.clientY};schedule();
    },{passive:true});
    document.addEventListener('pointerdown',hide);
    document.addEventListener('pointerup',schedule);
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',()=>{measure();schedule();},{passive:true});
    window.addEventListener('blur',reset);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
    fine.addEventListener('change',()=>{if(!fine.matches)reset();else schedule();});
    reduced.addEventListener('change',()=>{stopMotion();schedule();});
    window.barba?.hooks.beforeLeave(()=>{hasHome=false;motion.disconnect();track=null;reset();});
    window.barba?.hooks.afterEnter(({next})=>{mount(next.container);schedule();});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;

/* Next-project continuation: keep a paused/unready preview's poster as the
   single travelling surface until the destination owns a decoded video frame. */
document.addEventListener('DOMContentLoaded',()=>{
  const film=window.JKFilm;
  if(!film || typeof film.start!=='function')return;
  const start=film.start;
  film.start=function(stage,sourceVideo){
    const related=sourceVideo?.closest('.case_index_card') ||
      stage.querySelector('[data-next-media].w-variant-fe65f1d2-2367-4f91-0a59-8133ecc1788a');
    if(related && stage.dataset.transitionKind==='media'){
      const poster=sourceVideo?.closest('[data-next-media]')?.querySelector('.project_preview_poster');
      const playing=sourceVideo?.readyState>=2 && sourceVideo.hasAttribute('data-preview-frame') &&
        (!poster || Number(getComputedStyle(poster).opacity)<.1);
      if(!playing)return;
    }
    return start.call(this,stage,sourceVideo);
  };
},{once:true});

;

/* Begin the existing nav colour state transition on the home-link click,
   not at the end of the page flight. No independent colour tween or timing. */
document.addEventListener('DOMContentLoaded',()=>{
  const router=window.barba;
  if(!router?.hooks)return;
  const desktop=matchMedia('(min-width:62rem)');
  const selector='.nav_wrap .nav_links[data-trigger~="group"][data-state~="current"]';
  const prop='--nav-group-current';
  let held=[],timer=0,frame=0;
  const home=path=>path.replace(/\/$/,'')==='';
  function release(){
    cancelAnimationFrame(frame);frame=0;
    clearTimeout(timer);timer=0;
    for(const {group,value,priority} of held){
      if(value)group.style.setProperty(prop,value,priority);
      else group.style.removeProperty(prop);
    }
    held=[];
  }
  function neutral(){
    if(!desktop.matches||held.length)return;
    held=[...document.querySelectorAll(selector)].map(group=>({
      group,value:group.style.getPropertyValue(prop),priority:group.style.getPropertyPriority(prop)
    }));
    // This is the same group state as a page with no selected nav link.
    // The existing hover/focus triggers and Designer colour transition still apply.
    for(const {group} of held)group.style.setProperty(prop,'0');
    timer=setTimeout(release,8000);
  }
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||
       !desktop.matches||home(location.pathname)||
       !document.documentElement.hasAttribute('data-router-ready')||
       document.documentElement.hasAttribute('data-transitioning')||router.transitions?.isRunning)return;
    const link=e.target.closest('.nav_wrap .nav_brand[href]');
    if(link && (!link.target||link.target==='_self') && new URL(link.href,location.href).origin===location.origin && home(new URL(link.href,location.href).pathname))neutral();
  },true);
  router.hooks.before(({current,next})=>{
    if(home(next.url.path)&&!home(current.url.path))neutral();
    else release();
  });
  // Once Barba has updated the real current-page state, the temporary
  // group override is redundant and can disappear without a colour change.
  router.hooks.enter(()=>{if(held.length)frame=requestAnimationFrame(release);});
  router.hooks.after(()=>{if(held.length)release();});
  desktop.addEventListener('change',()=>{if(!desktop.matches)release();});
},{once:true});

/* Top-layer glyphs escape the fixed header's difference blend.
   Keep the state and layout on the original Webflow element. */
if (CSS.supports('position-anchor: --slot') && HTMLElement.prototype.showPopover) {
  document.querySelectorAll('.nav_layout [data-nav-icon]').forEach((slot, index) => {
    const glyph = document.createElement('span');
    glyph.popover = 'manual';
    glyph.className = 'nav_native_glyph';
    slot.style.anchorName = glyph.style.positionAnchor = '--nav-glyph-' + index;
    glyph.textContent = slot.textContent;
    slot.replaceChildren(glyph);
    glyph.showPopover();
  });
}
