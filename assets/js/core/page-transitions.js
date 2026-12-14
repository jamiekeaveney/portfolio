gsap.registerPlugin(CustomEase), CustomEase.create("osmo", "0.625, 0.05, 0, 1"),
CustomEase.create("parallax", "0.7, 0.05, 0.13, 1"), gsap.defaults({
  ease: "osmo",
  duration: .6
}), history.scrollRestoration = "manual";

const hasLenis = void 0 !== window.Lenis, hasScrollTrigger = void 0 !== window.ScrollTrigger, rmMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

let reducedMotion = rmMQ.matches;

const syncMotionPreference = event => {
  if (event.matches === reducedMotion) return;
  const retainedY = window.scrollY;
  const page = document.querySelector('[data-barba="container"]');
  reducedMotion = event.matches;
  initLenis();
  if (hasScrollTrigger) ScrollTrigger.refresh();


  if (retainedY > 0) requestAnimationFrame(() => {
    if (window.scrollY !== 0 || !page?.isConnected || document.documentElement.hasAttribute('data-transitioning')) return;
    window.scrollTo(0, retainedY);
    lenis?.scrollTo(retainedY, {immediate:true, force:true});
    if (hasScrollTrigger) ScrollTrigger.update();
  });
};
if (rmMQ.addEventListener) rmMQ.addEventListener("change", syncMotionPreference);
else rmMQ.addListener(syncMotionPreference);

const navEntry = performance.getEntriesByType("navigation")[0], navType = navEntry ? navEntry.type : "navigate";

let lenis = null, isPopstate = false, historyScrollTarget;

const SCROLL_STORAGE_KEY = "osmo_scroll_positions";

function getScrollPositions() {
  try {
    return JSON.parse(sessionStorage.getItem(SCROLL_STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveScrollPosition(t, e) {
  const n = getScrollPositions();
  n[t] = e;
  try {
    sessionStorage.setItem(SCROLL_STORAGE_KEY, JSON.stringify(n));
  } catch {}
}

function getSavedScroll(t) {
  return getScrollPositions()[t] || 0;
}

function getCurrentScroll() {
  return lenis ? Math.round(lenis.scroll) : window.scrollY;
}

function initScrollSaver() {
  let t;
  const e = () => {
    const href = window.location.href;
    clearTimeout(t);
    if (document.documentElement.hasAttribute("data-transitioning")) return;
    t = setTimeout((() => {
      if (window.location.href === href && !document.documentElement.hasAttribute("data-transitioning")) saveScrollPosition(href, getCurrentScroll());
    }), 150);
  };
  window.addEventListener("scroll", e, {
    passive: !0
  }), window.addEventListener("beforeunload", (() => {
    saveScrollPosition(window.location.href, getCurrentScroll());
  }));
}

const desktopScroll = matchMedia("(min-width:62rem) and (hover:hover) and (pointer:fine)");

const lenisTick = time => lenis?.raf(time * 1e3);

function initLenis() {
  if (!desktopScroll.matches || reducedMotion) {
    if (lenis) {
      lenis.destroy();
      lenis = null;
      gsap.ticker.remove(lenisTick);
    }
    return;
  }
  if (!lenis && hasLenis) {
    lenis = new Lenis({
      lerp: .165,
      wheelMultiplier: 1.25,
      syncTouch: false
    });
    if (hasScrollTrigger) lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(lenisTick);
    gsap.ticker.lagSmoothing(0);
    if (document.documentElement.hasAttribute("data-transitioning") ||
        document.documentElement.hasAttribute("data-loader-active") ||
        document.querySelector('[data-mini-showreel-player][data-mini-showreel-status="active"]')) lenis.stop();
  }
}

desktopScroll.addEventListener("change", initLenis);

if (hasScrollTrigger) ScrollTrigger.config({
  ignoreMobileResize: true
});

function closeMenuIfOpen() {
  const t = document.querySelector("#nav-toggle");
  return !!t?.checked && (t.checked = !1, t.dispatchEvent(new Event("change", {
    bubbles: !0
  })), !0);
}



const footerHistory = new Map();
function readFooterPose(page) {
  for (const selector of [".case_next_wrap", ".footer_wrap"]) {
    for (const wrap of page.querySelectorAll(selector)) {
      const rect = wrap.getBoundingClientRect();
      if (!rect.height || rect.top >= innerHeight || rect.bottom <= 0) continue;
      const sticky = wrap.querySelector(".case_next_sticky");
      return {selector,index:[...page.querySelectorAll(selector)].indexOf(wrap),
        top:rect.top,gridTop:sticky?.querySelector(".case_index_grid")?.getBoundingClientRect().top,width:innerWidth};
    }
  }
}

function placeFooter(page, pose) {
  const sticky = page.querySelectorAll(pose.selector)[pose.index]?.querySelector(".case_next_sticky");
  const grid = sticky?.querySelector(".case_index_grid");
  if (!grid || pose.gridTop == null || getComputedStyle(sticky).position !== "sticky") return;
  const priorTop = sticky.style.top, priorPosition = sticky.style.position;
  sticky.style.position = "relative";
  sticky.style.top = "0px";
  sticky.style.top = (pose.gridTop - grid.getBoundingClientRect().top) + "px";
  return () => {sticky.style.position = priorPosition;sticky.style.top = priorTop;};
}

function freezeContainer(t) {
  const pose = readFooterPose(t);
  t.dataset.pageLeaving = "";
  window.JKFooter?.freeze(t);
  const e = getCurrentScroll();
  lenis && lenis.stop(), gsap.set(t, {
    position: "fixed",
    top: -e,
    left: 0,
    right: 0
  }), window.scrollTo(0, 0);
  if (pose) placeFooter(t,pose);
}

function resetPage(t, e) {
  e = e ?? 0, gsap.set(t, {
    clearProps: "position,top,left,right"
  }), window.scrollTo(0, e), lenis && (lenis.scrollTo(e, {
    immediate: !0
  }), lenis.resize(), lenis.start()), hasScrollTrigger && ScrollTrigger.refresh();
}

function debounceOnWidthChange(t, e) {
  let n, r = innerWidth;
  return function(...o) {
    clearTimeout(n), n = setTimeout((() => {
      innerWidth !== r && (r = innerWidth, t.apply(this, o));
    }), e);
  };
}

const themeConfig = {
  light: {
    nav: "dark",
    transition: "light"
  },
  dark: {
    nav: "light",
    transition: "dark"
  }
};

function applyThemeFrom(t) {
  const e = t?.dataset?.pageTheme || "light", n = themeConfig[e] || themeConfig.light;
  document.body.dataset.pageTheme = e;
  const r = document.querySelector("[data-theme-transition]");
  r && (r.dataset.themeTransition = n.transition);
  const o = document.querySelector("[data-theme-nav]");
  o && (o.dataset.themeNav = n.nav);
}

function syncNavState(path = location.pathname) {
  for (const link of document.querySelectorAll('a[data-barba-update][href^="/"]')) {
    const target = new URL(link.href, location.href);
    const current = target.origin === location.origin && target.pathname === path;
    link.classList.toggle("w--current", current);
    if (current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

function initOnceFunctions() {
  initLenis();
  initScrollSaver();
}

function initBeforeEnterFunctions(t) {
  t?.querySelectorAll('.case_details_row').forEach(row=>{
    const value=row.querySelector('.case_meta_value');
    row.style.display=value && !value.textContent.trim() ? 'none' : '';
  });
  const page = t || document;
  if (page.querySelector(".projects_wrap")) initWorkSlider(page);
}

function initAfterEnterFunctions(t) {
  initServices(t || document);
  lenis?.resize();
  if (hasScrollTrigger) ScrollTrigger.refresh();
}


const PARALLAX_MOTION={duration:1.2,ease:'parallax',overlay:.8};
function finishLoaderCover(){
  document.documentElement.removeAttribute('data-loader-pending');
  document.documentElement.removeAttribute('data-loader-active');
  document.documentElement.classList.remove('page_shell_intro');
  document.dispatchEvent(new CustomEvent('jk:loader-finished'));
}
function runPageOnceAnimation(page) {
  const restored = document.documentElement.dataset.frameReturn;
  const y=restored !== undefined ? Number(restored) : (navType==='reload'||navType==='back_forward')?getSavedScroll(location.href):0;
  page.dataset.restoreScroll=String(y>0);
  const wrap=document.querySelector('[data-load-wrap]');
  const introRequested = document.documentElement.hasAttribute('data-loader-pending');
  if(!wrap || reducedMotion || navType==='back_forward' || !introRequested) {
    if(wrap)gsap.set(wrap,{display:'none'});
    finishLoaderCover();return gsap.timeline().call(()=>resetPage(page,y));
  }
  const bar=wrap.querySelector('[data-load-progress]'),content=wrap.querySelector('[data-load-container]'),bg=wrap.querySelector('[data-load-bg]')||wrap.querySelector('.loader_panel');
  const base=content?.querySelector(':scope > .nav_wordmark');
  const fill=content?.querySelector(':scope > [data-load-logo]');
  if(!bar||!content||!bg||!base||!fill){finishLoaderCover();return gsap.timeline().set(wrap,{display:'none'}).call(()=>resetPage(page,y));}
  CustomEase.create('loader','0.65, 0.01, 0.05, 0.99');

  fill.classList.add('nav_wordmark');
  fill.setAttribute('aria-hidden','true');
  const navLettering = document.querySelector('.nav_layout .nav_brand .nav_wordmark');
  if (navLettering?.querySelector('.nav_logo_char')) {
    for (const layer of [base,fill]) {
      layer.replaceChildren(...Array.from(navLettering.children,glyph=>glyph.cloneNode(true)));
      layer.classList.add('loader_lettering');
    }
  }
  const texts=document.createElement('div');texts.className='loader_messages';
  ['Hold tight','Hi there!'].forEach(label=>{const text=document.createElement('span');text.textContent=label;text.className='loader_messages_message';text.dataset.loadText='';text.dataset.loadReset='';texts.append(text);});
  content.append(texts);
  const overlay=document.createElement('div');overlay.className='loader_reveal_overlay';
  overlay.setAttribute('aria-hidden','true');wrap.prepend(overlay);wrap.append(bar);
  const splits=[...texts.children].map(el=>new SplitText(el,{type:'lines',mask:'lines',aria:'none'}));
  for (const text of texts.children) text.firstElementChild?.classList.add('loader_messages_mask');
  const layout = navLettering?.closest('.nav_layout');
  let flightContext;
  function startFlight() {
    if (!layout || reducedMotion) return;
    const start = base.getBoundingClientRect();
    const end = navLettering.getBoundingClientRect();
    if (!start.width || !end.width) return;
    const scale = start.width / end.width;
    page.setAttribute('data-nav-arrived','');
    layout.setAttribute('data-loader-flight','');
    base.style.visibility = fill.style.visibility = 'hidden';
    flightContext = gsap.context(() => {
      gsap.set(navLettering,{
        '--flight-x':(start.left-end.left)+'px',
        '--flight-y':(start.top+(start.height-end.height*scale)/2-end.top)+'px',
        '--flight-scale':scale
      });
      navLettering.setAttribute('data-loader-swipe','');
      gsap.fromTo(layout,{'--nav-arrival':0},{'--nav-arrival':1,duration:.65,delay:.40,ease:'sine.inOut'});

    });
  }
  const visitKey = 'jk-intro-seen';
  let repeatVisit = navType === 'reload';
  try { repeatVisit ||= sessionStorage.getItem(visitKey) === '1'; } catch {}
  const openingPace = repeatVisit ? .45 : 1;
  let finished=false;
  const preparePage=async()=>{
    await (document.fonts?.ready||Promise.resolve());
    if(finished)return;
    gsap.set(page,{clearProps:'position,top,left,right'});
    document.dispatchEvent(new CustomEvent('jk:loader-prepare',{detail:{page}}));
    initServices(page);
    if(y>0)window.JKReveals?.restore(page,y);
    window.scrollTo(0,y);lenis?.resize();lenis?.scrollTo(y,{immediate:true,force:true});
    ScrollTrigger.refresh();ScrollTrigger.update();
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(finished)return;

    window.JKFooter?.refresh(page);lenis?.resize();
    window.scrollTo(0,y);lenis?.scrollTo(y,{immediate:true,force:true});ScrollTrigger.update();
    window.JKFooter?.refresh(page);
    window.JKHeader?.syncPosition();
  };
  const finish=()=>{
    if(finished)return;finished=true;
    try { sessionStorage.setItem(visitKey,'1'); } catch {}
    flightContext?.revert();
    layout?.removeAttribute('data-loader-flight');
    navLettering?.removeAttribute('data-loader-swipe');
    base.style.removeProperty('visibility');
    fill.style.removeProperty('visibility');
    gsap.set(page,{clearProps:'transform'});page.removeAttribute('data-loader-revealing');
    window.JKFooter?.refresh(page);overlay.remove();splits.forEach(s=>s.revert());
    gsap.set(wrap,{display:'none'});document.documentElement.style.overflow='';document.body.style.overflow='';
    lenis?.resize();lenis?.start();finishLoaderCover();
  };
  gsap.set(wrap,{display:'block',autoAlpha:1,background:'transparent'});
  gsap.set(bg,{yPercent:0,autoAlpha:1,clipPath:'inset(0% 0% 0% 0%)',backgroundColor:'var(--loader-surface)'});
  const sweepHeight=8;
  gsap.set(bar,{scaleX:0,scaleY:1,height:sweepHeight,y:0,yPercent:0,clipPath:'none',backgroundColor:getComputedStyle(wrap).getPropertyValue('--loader-ink').trim() || '#fff',transformOrigin:'left bottom'});
  gsap.set(content,{autoAlpha:1,y:0});gsap.set(fill,{clipPath:'inset(0% 100% 0% 0%)'});
  gsap.set(splits.flatMap(s=>s.lines),{yPercent:112});
  gsap.set(texts.children[1],{visibility:'hidden'});
  document.documentElement.setAttribute('data-loader-active','');
  document.documentElement.removeAttribute('data-loader-pending');
  lenis?.stop();document.documentElement.style.overflow='hidden';document.body.style.overflow='hidden';
  page.setAttribute('data-loader-revealing','');
  const prepared=preparePage();
  const border=page.querySelector(".home_hero_heading") ? 2 : 1;
  const tl=gsap.timeline({paused:true,defaults:{ease:'loader',duration:3*openingPace},onComplete:finish,onInterrupt:finish})
    .to(bar,{scaleX:1},0)
    .to(fill,{clipPath:'inset(0% 0% 0% 0%)',duration:2.84*openingPace},.16*openingPace)
    .add('collapse').addPause('collapse',()=>prepared.then(()=>{if(!finished)tl.resume();}))
    .to(bar,{scaleY:border/sweepHeight,duration:.8*openingPace,ease:'expo.out'},'collapse')
    .to(bar,{backgroundColor:'var(--_theme---color--border)',duration:.8*openingPace,ease:'none'},'collapse')
    .add('revealPage')
    .call(startFlight,null,'revealPage')
    .to(bg,{clipPath:'inset(0% 0% 100% 0%)',duration:PARALLAX_MOTION.duration,ease:PARALLAX_MOTION.ease},'revealPage')
    .to(bar,{y:()=>-innerHeight+border,duration:PARALLAX_MOTION.duration,ease:PARALLAX_MOTION.ease},'revealPage')
    .to(bar,{scaleY:0,opacity:0,duration:.4,ease:'sine.inOut'},'revealPage+='+PARALLAX_MOTION.duration)
    .fromTo(page,{y:'12vh'},{y:0,duration:PARALLAX_MOTION.duration,ease:PARALLAX_MOTION.ease,immediateRender:false},'revealPage')
    .fromTo(overlay,{opacity:PARALLAX_MOTION.overlay},{opacity:0,duration:PARALLAX_MOTION.duration,ease:PARALLAX_MOTION.ease},'revealPage');
  if (repeatVisit) {
    tl.set(texts.children[0],{visibility:'hidden'},0)
      .set(texts.children[1],{visibility:'visible'},0);
  } else {
    tl.to(splits[0].lines,{yPercent:0,duration:1,ease:'expo.out'},.30)
      .to(splits[0].lines,{yPercent:-112,duration:1,ease:'expo.out'},1.45)
      .set(texts.children[0],{visibility:'hidden'},2.45)
      .set(texts.children[1],{visibility:'visible'},1.52);
  }
  tl.to(splits[1].lines,{yPercent:0,duration:1,ease:'expo.out'},repeatVisit ? .18 : 1.52)
    .to(splits[1].lines,{yPercent:-112,duration:1,ease:'expo.out'},'revealPage-=.2')
    .set(texts.children[1],{visibility:'hidden'},'revealPage+=.15');
  const type = getComputedStyle(base);
  const font = type.fontWeight+' '+type.fontSize+' '+type.fontFamily;
  const showLettering = () => {
    if (finished) return;
    content.setAttribute('data-lettering-ready','');
    tl.play();
  };
  if (document.fonts) document.fonts.load(font,'Jamie Keaveney©').then(showLettering,showLettering);
  else showLettering();
  return tl;
}

function runPageLeaveAnimation(t) {
  const e = document.querySelector("[data-transition-wrap]"), n = e.querySelector("[data-transition-dark]"), r = gsap.timeline({
    onComplete: () => t.remove()
  });
  return closeMenuIfOpen(), reducedMotion ? r.set(t, {
    autoAlpha: 0
  }) : (r.set(e, {
    zIndex: 2
  }), r.fromTo(n, {
    autoAlpha: 0
  }, {
    autoAlpha: PARALLAX_MOTION.overlay,
    duration: PARALLAX_MOTION.duration,
    ease: PARALLAX_MOTION.ease
  }, 0), r.fromTo(t, {
    y: "0vh"
  }, {
    y: "-25vh",
    duration: 1.2,
    ease: "parallax"
  }, 0), r.set(n, {
    autoAlpha: 0
  }), r);
}

function runPageEnterAnimation(t, restoreY) {
  const e = gsap.timeline();
  let n = restoreY ?? 0;
  const pose = isPopstate && n > 0 && footerHistory.get(location.href);
  const wrap = pose && pose.width === innerWidth && t.querySelectorAll(pose.selector)[pose.index];
  if (wrap) n = Math.max(0,wrap.getBoundingClientRect().top - t.getBoundingClientRect().top - pose.top);
  if (restoreY != null || isPopstate) gsap.set(t, {
    top: -n,
    clipPath: reducedMotion ? "none" : "inset("+n+"px 0 max(0px, calc(100% - "+n+"px - 100dvh)) 0)"
  });
  if (restoreY != null) {
    window.JKReveals?.restore(t,n);
    const origin=t.getBoundingClientRect().top;
    for (const image of t.querySelectorAll('img[loading="lazy"]')) {
      const rect=image.getBoundingClientRect();
      if (rect.bottom-origin >= n && rect.top-origin <= n+innerHeight) image.loading='eager';
    }
  }
  if (wrap) window.JKFooter?.prepare(t);
  const releaseFooter = wrap && placeFooter(t,pose);
  if (!reducedMotion) t.setAttribute("data-stack-entering","");
  const settle = () => {
    if (releaseFooter) releaseFooter();
    t.removeAttribute("data-stack-entering");
    gsap.set(t,{clearProps:"clipPath"});
    resetPage(t, n);
    if (restoreY > 0) window.JKReveals?.restore(t, n);
  };
  return reducedMotion ? (e.set(t, {
    autoAlpha: 1
  }), e.add("pageReady"), e.call(settle, null, "pageReady"), new Promise((t => e.call(t, null, "pageReady")))) : (e.set(t, {
    zIndex: 3
  }), e.fromTo(t, {
    y: "100vh"
  }, {
    y: "0vh",
    duration: 1.2,
    clearProps: "transform,opacity,visibility,zIndex",
    ease: "parallax"
  }, 0), e.add("pageReady"), e.call(settle, null, "pageReady"), new Promise((t => e.call(t, null, "pageReady"))));
}



function syncPageMetadata(html) {
  if (!html) return;
  const head = html.match(/<head(?:\s[^>]*)?>([\s\S]*?)<\/head>/i);
  if (!head) return;
  const incoming = new DOMParser().parseFromString(head[0], 'text/html').head;
  const fields = 'meta[name="description" i],meta[name="robots" i],meta[property^="og:" i],meta[name^="twitter:" i],meta[property^="twitter:" i],link[rel~="canonical" i],script[type="application/ld+json" i]';
  document.head.querySelectorAll(fields).forEach(node => node.remove());
  incoming.querySelectorAll(fields).forEach(node => document.head.append(document.importNode(node, true)));
}

barba.hooks.before((t => {
  closeMenuIfOpen();
  isPopstate = ["popstate", "back", "forward"].includes(t.trigger);
  historyScrollTarget = isPopstate ? getSavedScroll(t.next.url.href) : undefined;
  const pose = readFooterPose(t.current.container);
  if (pose) footerHistory.set(t.current.url.href,pose);
  else footerHistory.delete(t.current.url.href);
  saveScrollPosition(t.current.url.href, getCurrentScroll()),
  freezeContainer(t.current.container), document.documentElement.setAttribute("data-transitioning", "");
  document.documentElement.classList.add("page_shell_transitioning");
})), barba.hooks.beforeEnter((t => {
  syncPageMetadata(t.next.html);
  gsap.set(t.next.container, {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0
  }), initBeforeEnterFunctions(t.next.container), applyThemeFrom(t.next.container);
})), barba.hooks.afterLeave((() => {
  hasScrollTrigger && ScrollTrigger.getAll().forEach((t => t.kill()));
})), barba.hooks.enter(t => syncNavState(t.next.url.path)), barba.hooks.afterEnter((t => {
  initAfterEnterFunctions(t.next.container), lenis && (lenis.resize(), lenis.start()),
  hasScrollTrigger && ScrollTrigger.refresh();
})), barba.hooks.after((d => {
  const pose = isPopstate && historyScrollTarget > 0 && footerHistory.get(d.next.url.href);
  const wrap = pose && pose.width === innerWidth && d.next.container.querySelectorAll(pose.selector)[pose.index];
  if (wrap) {
    const y = Math.max(0,scrollY + wrap.getBoundingClientRect().top - pose.top);
    window.scrollTo(0,y);
    lenis?.resize();
    lenis?.scrollTo(y,{immediate:true,force:true});
    window.JKFooter?.refresh(d.next.container);
  }
  isPopstate = false;
  historyScrollTarget = undefined;
  document.documentElement.removeAttribute("data-transitioning");
  document.documentElement.classList.remove("page_shell_transitioning");
}));

function startPortfolio() {
  syncNavState();

  if (!document.querySelector('[data-barba="wrapper"]')) {
    const game = document.querySelector('[data-error-game]');
    if (!game || !document.documentElement.hasAttribute('data-loader-pending')) {
      finishLoaderCover();
      return;
    }
    const loader = document.createElement('div');
    loader.className = 'loader_wrap';
    loader.setAttribute('data-load-wrap', '');
    loader.innerHTML = `<div class="loader_panel">
      <div data-load-progress class="loader_bar"></div>
      <div data-load-container class="loader_brand">
        <div class="nav_wordmark"></div><div data-load-logo class="loader_brand_fill"></div>
      </div>
    </div>`;
    document.body.prepend(loader);
    runPageOnceAnimation(game);
    return;
  }
  const menuNavigation = t => innerWidth < 992 && t.trigger?.closest?.(".nav_mobile_link");
  barba.init({
    debug: !1,
    timeout: 7e3,
    preventRunning: !0,
    transitions: [ {
      name: "default",
      sync: !0,
      once: async t => (initOnceFunctions(), runPageOnceAnimation(t.next.container)),
      leave: async t => menuNavigation(t) ? gsap.to(t.current.container, {
        autoAlpha: 0, duration: reducedMotion ? 0 : .32, ease: "sine.out",
        onComplete: () => t.current.container.remove()
      }) : runPageLeaveAnimation(t.current.container),
      enter: async t => menuNavigation(t) ? gsap.fromTo(t.next.container,
        {autoAlpha: 0, zIndex: 3}, {
          autoAlpha: 1, duration: reducedMotion ? 0 : .36, delay: reducedMotion ? 0 : .53,
          clearProps: "opacity,visibility,zIndex", onComplete: () => resetPage(t.next.container, 0)
        }) : runPageEnterAnimation(t.next.container, historyScrollTarget)
    } ]
  });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startPortfolio, {
  once: true
}); else startPortfolio();
