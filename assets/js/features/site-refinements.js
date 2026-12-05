(() => {
  "use strict";
  let stickies = null, sectionLabels = null, resizeTimer;
  const desktop = matchMedia("(min-width:62rem) and (hover:hover) and (pointer:fine)");
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const bottomLabels = '.is-bottom-label,.section_label_bottom,.clients_eyebrow,.services_eyebrow';
  function mountSectionLabels(page) {
    sectionLabels?.destroy();sectionLabels=null;
    if(!desktop.matches)return;
    const labels=[...page.querySelectorAll('.section_header .u-text-muted-label,.editorial_grid > .clients_eyebrow,.editorial_overlap .is-bottom-label')].map(el=>{
      const section=el.closest('.editorial_grid')||el.closest('.section_wrap');
      const end=el.matches('.clients_eyebrow')?section?.querySelector('.clients_list'):el.closest('#about')?section?.querySelector('.section_action'):null;
      return {el,section,end,offset:0,translate:el.style.translate};
    }).filter(s=>s.section&&(!s.el.closest(bottomLabels)||s.el.matches(".editorial_grid > .clients_eyebrow,.editorial_overlap .is-bottom-label"))&&!s.section.querySelector('.marquee_logo')&&!s.el.closest('#services'));
    const serviceCandidate=page.querySelector('#services .section_header .u-text-muted-label');
    const serviceLabel=serviceCandidate?.closest(bottomLabels)?null:serviceCandidate;
    const serviceMedia=page.querySelector('#services .services_sticky_media');
    if(!labels.length&&!serviceLabel)return;
    let serviceNatural=0,serviceLabelStyle=serviceLabel?.style.translate||'';
    let lastY, labelTop;
    const measureService=()=>{lastY=undefined;labelTop=8*parseFloat(getComputedStyle(document.documentElement).fontSize);if(serviceMedia){const box=serviceMedia.closest('.is-services-media');serviceNatural=(box||serviceMedia).getBoundingClientRect().top+scrollY;}};
    measureService();ScrollTrigger.addEventListener('refresh',measureService);
    let frozen=false;
    const tick=()=>{
      if(frozen || lastY===scrollY)return;
      lastY=scrollY;
      const top=labelTop;
      const positions=labels.map(s=>{
        const r=s.el.getBoundingClientRect(),natural=r.top-s.offset;
        const boundary=labels.find(label=>label.el===s.end);
        const endBox=s.end?.getBoundingClientRect();
        const clients=s.el.matches('.clients_eyebrow');
        const end=endBox?(clients?endBox.bottom:endBox.top-(boundary?.offset||0)):s.section.getBoundingClientRect().bottom;
        const travel=Math.max(0,end-natural-r.height-(clients?0:40));
        if(reduced.matches||!window.JKStickyLibrary)return Math.max(0,Math.min(top-natural,travel));
        if(!s.curve||Math.abs(s.travel-travel)>.5||s.viewport!==innerHeight){
          s.travel=travel;s.viewport=innerHeight;
          s.curve=window.JKStickyLibrary.curve({travel,span:innerHeight*.45,ease:'expo'});
        }
        return s.curve.clamp(top-natural);
      });
      labels.forEach((s,i)=>{s.offset=positions[i];s.el.style.translate='0 '+s.offset+'px';});
      if(serviceLabel&&serviceMedia){const displacement=serviceMedia.getBoundingClientRect().top+scrollY-serviceNatural;serviceLabel.style.translate='0 '+Math.max(0,displacement)+'px';}

    };
    gsap.ticker.add(tick);tick();
    sectionLabels={freeze(){frozen=true;},destroy(){gsap.ticker.remove(tick);ScrollTrigger.removeEventListener('refresh',measureService);if(serviceLabel)serviceLabel.style.translate=serviceLabelStyle;labels.forEach(s=>{s.el.style.translate=s.translate;});}};
  }
  function mount(page) {
    sectionLabels?.destroy();sectionLabels=null;
    stickies?.destroy();
    const library = window.JKStickyLibrary;
    if (library) {
      const found = library.findSticky();
      found.forEach((el => {
        // Later section labels share their heading's baseline; their native
        // placement must not gain an independent scroll displacement.
        if (el.closest(bottomLabels)) {el.removeAttribute("data-site-eased-sticky");return;}
        if (!page.contains(el) || el.closest(".pin-spacer,[data-footer-parallax],[data-scroll-next-wrap],[data-horizontal-section],.footer_wrap,.footer_sticky") || el.hasAttribute("data-home-scroll")) return;
        if (getComputedStyle(el).position === "sticky") el.setAttribute("data-site-eased-sticky", "");
      }));
      stickies = library.sticky.all("[data-site-eased-sticky]", {
        ease: "expo",
        distance: .45,
        engine: "main",
        media: "(min-width:62rem) and (hover:hover) and (pointer:fine)",
        ticker: fn => {
          gsap.ticker.add(fn);
          return () => gsap.ticker.remove(fn);
        }
      });
    }
    mountSectionLabels(page);
  }
  document.addEventListener("click", (event => {
    const arrow = event.target.closest(".scroll_arrow_mask");
    if (!arrow || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const page = arrow.closest('[data-barba="container"]');
    if (!page) return;
    let selector = arrow.getAttribute("data-anchor-target") || arrow.getAttribute("href"), target;
    if (!matchMedia("(min-width:62rem)").matches && selector === "#showreel") selector = "#about";
    try {
      target = selector?.startsWith("#") ? page.querySelector(selector) : null;
    } catch {}
    if (!target || target.getBoundingClientRect().height < 1) {
      const section = arrow.closest("section");
      target = section?.nextElementSibling;
    }
    if (!target) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const nav = document.querySelector(".nav_bar"), offset = !matchMedia("(min-width:62rem)").matches ? -(nav?.getBoundingClientRect().bottom || 80) - 24 : 0;
    const r = target.getBoundingClientRect();
    const align = offset === 0 && arrow.dataset.anchorAlign === 'end' ? r.height - innerHeight : 0;
    const y = Math.max(0, Math.min(document.documentElement.scrollHeight-innerHeight, r.top+scrollY+offset+align));
    window.JKAnchors.scrollToY(y, selector === "#showreel" ? 1.35 : undefined);
  }), true);
  function boot() {
    if (!window.gsap || !window.ScrollTrigger) return;
    const freeze = window.freezeContainer;
    if (freeze) window.freezeContainer = function(page) {
      stickies?.freeze();sectionLabels?.freeze();
      return freeze(page);
    };
    if (window.barba) {
      barba.hooks.beforeLeave((() => {stickies?.freeze();sectionLabels?.freeze();}));
      barba.hooks.afterLeave((() => {
        stickies?.destroy();
        stickies = null;
        sectionLabels?.destroy();sectionLabels=null;
      }));
      barba.hooks.afterEnter((d => mount(d.next.container)));
      document.addEventListener('jk:loader-prepare',e=>{mount(e.detail.page);e.detail.page.dataset.refinementsPrepared='true';});
      barba.hooks.afterOnce((d => {if(!d.next.container.dataset.refinementsPrepared)mount(d.next.container);}));
    } else mount(document);
    let lastWidth = innerWidth;
    window.addEventListener("resize", (() => {
      if (lastWidth === innerWidth) return;
      lastWidth = innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout((() => {
        if (!document.documentElement.hasAttribute("data-transitioning")) mount(document.querySelector('[data-barba="container"]') || document);
      }), 220);
    }), {
      passive: true
    });
    ScrollTrigger.addEventListener("refresh", (() => stickies?.refresh()));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, {
    once: true
  }); else boot();
})();

/* Webflow shares the image element across slots with very different rendered widths. */
(() => {
  let observer;
  function mount(page) {
    page.querySelectorAll('.services_heading_button').forEach((button,index)=>{
      button.dataset.serviceNumber=String(index+1).padStart(2,'0');
    });
    for (const entry of page.querySelectorAll('.footer_project_entry')) {
      const count = entry.querySelector('.footer_project_count');
      const link = entry.querySelector('.button_wrap');
      if (count && link) link.append(count);
    }
    observer?.disconnect();
    observer = new ResizeObserver(entries => {
      for (const {target, contentRect} of entries) {
        if (contentRect.width > 0) target.sizes = Math.ceil(contentRect.width) + 'px';
      }
    });
    for (const image of page.querySelectorAll('img.media_image[srcset]')) observer.observe(image);
  }
  mount(document);
  window.barba?.hooks.beforeEnter(({next}) => mount(next.container));
})();

/* The positioned poster is also the measured media handoff rectangle. */
(() => {
  const fine = matchMedia('(min-width:62rem) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let host, frame, x, y, currentX = 0, currentY = 0, lastTime;
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    host?.style.removeProperty('--card-x');
    host?.style.removeProperty('--card-y');
    host = null;
    currentX = currentY = 0;
    lastTime = undefined;
  }
  function paint(now) {
    frame = 0;
    const rect = host.getBoundingClientRect();
    const axis = (pointer,start,size) => Math.max(-1,Math.min(1,2*(pointer-start)/size-1));
    const targetX = axis(x,rect.left,rect.width)*Math.min(rect.width*.037,28);
    const targetY = axis(y,rect.top,rect.height)*Math.min(rect.height*.035,22);
    const weight = 1 - Math.exp(-Math.min(64,now - (lastTime ?? now-16.67))/105);
    currentX += (targetX-currentX)*weight;
    currentY += (targetY-currentY)*weight;
    host.style.setProperty('--card-x',currentX+'px');
    host.style.setProperty('--card-y',currentY+'px');
    lastTime = now;
    if (Math.max(Math.abs(targetX-currentX),Math.abs(targetY-currentY))>.04) frame=requestAnimationFrame(paint);
    else lastTime=undefined;
  }
  document.addEventListener('pointermove', event => {
    if (!fine.matches || document.documentElement.hasAttribute('data-transitioning')) return;
    const next = event.target.closest('.home_card_wrap,.work_card_link,.work_list_center');
    if (next !== host) {reset();host = next}
    if (!host) return;
    x=event.clientX;y=event.clientY;
    if (!frame) frame=requestAnimationFrame(paint);
  },{passive:true});
  document.addEventListener('pointerout',event=>{if (!event.relatedTarget) reset()});
  window.barba?.hooks.beforeLeave(reset);
  fine.addEventListener('change',reset);
})();
