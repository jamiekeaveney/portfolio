

(() => {

  const SETTINGS = {
    ease: "expo.out",
    elementDuration: 1,
    dissolveDuration: .8,
    mediaRevealDuration: 1.5,
    riseDistance: "1.5rem",
    maskedTravelPercent: 115,
    letterStagger: .025,
    letterStaggerTotal: .16,
    wordStagger: .035,
    wordStaggerTotal: .18,
    lineStagger: .1,
    pageStartDelay: 0,
    sequenceOverlapStep: .25,
    scrollTriggerPercent: 80,
    alreadyVisibleDelay: .1,
    navDuration: .3,
    navStagger: .06,
    parallaxIntroDelay: .85,
    firstLoadLead: 1.05,
    radiusFallback: "var(--radius--radius, .75rem)"
  };
  const pages = new WeakMap;
  const wordOffset = count => Math.min(SETTINGS.wordStagger, SETTINGS.wordStaggerTotal / Math.max(1,count-1));
  function clear(page) {
    const s = pages.get(page);
    if (!s) return;
    s.triggers.forEach((t => t.kill()));
    s.observers?.forEach(o=>o.disconnect());
    s.pendingSplits?.clear();
    s.tweens.forEach((t => t.kill()));
    s.splits.forEach((t => t.revert()));
    pages.delete(page);
  }


  function deferScrollSplit(state, entry, split) {
    if (!state.splitObserver) {
      state.pendingSplits = new Map();
      state.splitObserver = new IntersectionObserver(items => {
        items.forEach(({target, isIntersecting}) => {
          if (isIntersecting) state.pendingSplits.get(target)?.();
        });
      }, {rootMargin: "100% 0px"});
      state.observers.push(state.splitObserver);
    }
    entry.prepareSplit = () => {
      state.splitObserver.unobserve(entry.el);
      state.pendingSplits.delete(entry.el);
      entry.prepareSplit = null;
      split();
    };
    state.pendingSplits.set(entry.el, entry.prepareSplit);
    state.splitObserver.observe(entry.el);
  }
  function prepare(page, handoff = false, responsive = false, arriving = false) {
    if (!page || pages.has(page) && !responsive || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const motion = getComputedStyle(document.documentElement);
    SETTINGS.ease = motion.getPropertyValue("--motion-ease").trim() || "expo.out";
    SETTINGS.mediaRevealDuration = parseFloat(motion.getPropertyValue("--motion-media-duration")) || 1.5;
    SETTINGS.navDuration = parseFloat(motion.getPropertyValue("--motion-nav-duration")) || .3;
    SETTINGS.navStagger = parseFloat(motion.getPropertyValue("--motion-nav-stagger")) || .06;
    SETTINGS.dissolveDuration = parseFloat(motion.getPropertyValue("--motion-fade-duration")) || .8;
    SETTINGS.lineStagger = parseFloat(motion.getPropertyValue("--motion-line-stagger")) || .1;
    window.JKLightbox?.mount(page);
    const reel = page.querySelector?.(".hero_reel_media .showreel_media");
    if (reel) {
      // During a page slide the reel starts below the viewport. Keep most of
      // its expansion for the part of the journey the viewer can see.
      Object.assign(reel.dataset, {reveal:"load",revealEffect:"height",revealDelay:arriving?".16":"0"});
      const intro = page.querySelector(".home_hero_intro_text");
      const title = page.querySelector(".home_hero_heading");
      if (intro) intro.dataset.revealDelay = arriving ? ".62" : ".45";
      if (title) title.dataset.revealDelay = arriving ? ".9" : ".75";
    }
    const restoring = page.dataset.restoreScroll === "true";
    const mobileCards = !matchMedia("(min-width:62rem)").matches;
    const s = pages.get(page) || {
      entries: [],
      splits: [],
      tweens: [],
      triggers: [],
      observers: [],
      started: false
    };
    pages.set(page, s);
    if (mobileCards) page.querySelectorAll(".work_gallery_track > .work_card_wrap:not([data-work-clone])").forEach(((el, i) => {
      el.dataset.reveal = i < 2 ? "load" : "scroll";
      el.dataset.revealEffect = "rise";
      el.dataset.revealDelay = String(i < 2 ? i * .08 : 0);
    }));
    const known = new Set(s.entries.map(entry => entry.el));
    const targets = [];
    for (const el of page.querySelectorAll('[data-reveal="load"],[data-reveal="scroll"],h3.split_copy_label,main p,.footer_editorial_note')) {
      if (el.closest(".showreel_info")) continue;
      if (el.matches('p:not([data-reveal])') && el.closest('.services_caption,.player_text,nav,[data-case-nav],.work_card_wrap,.home_card_wrap,.case_details,[aria-hidden="true"]')) continue;
      if (el.hasAttribute("data-odometer-element")) continue;
      if (known.has(el) || responsive && !el.matches("[data-home-scroll],[data-home-intro-exit]")) continue;
      if (el.closest('[data-reveal="none"],.work_list_wrap,.case_index_card,.clients_credits') || el.closest(".work_card_wrap") && !(mobileCards && el.matches(".work_card_wrap"))) continue;
      if ((handoff || page.dataset.mediaHandoff === "true") && el.matches(".case_featured,.case_featured *")) continue;
      const rect = el.getClientRects()[0];
      if (rect) targets.push({el, top:rect.top});
    }
    targets.forEach((({el, top}) => {
      const entry = {
        el: el,
        played: responsive || restoring && el.dataset.reveal === "load",
        started: responsive || restoring && el.dataset.reveal === "load",
        completed: responsive || restoring && el.dataset.reveal === "load",
        tween: null
      };
      s.entries.push(entry);
      const paragraph = el.matches("p") && !el.hasAttribute("data-home-intro-exit");
      const mode = paragraph ? null : el.dataset.split || (el.matches("h3.split_copy_label") ? "lines" : null);
      const effect = paragraph || el.matches("[data-case-nav],.project_hero_deliverables") ? "fade" : el.dataset.revealEffect || "fade";
      if (mode && window.SplitText) {
        const prepareSplit = () => {
          s.splits.push(SplitText.create(el, {
            type: mode === "letters" ? "lines,words,chars" : mode === "words" ? "lines,words" : "lines",


            aria: el.matches("h1,h2,h3,h4,h5,h6,[role='heading']") ? "auto" : "none",

            mask: "lines",
            linesClass: "reveal_line",
            autoSplit: true,
            onSplit(split) {
              if (el.hasAttribute("data-home-scroll")) split.chars.forEach(((ch, index) => {
                const wrap = document.createElement("span");
                wrap.className = "hero_scroll_char";
                ch.before(wrap);
                wrap.append(ch);
                if (index === split.chars.length - 1) ch.setAttribute("data-wordmark-end", "");
              }));
              split.lines.forEach((l => {
                l.parentElement.classList.add("reveal_line_mask");
                if (el.matches(".project_hero_title")) {
                  const ink = document.createElement("span");
                  ink.className = "case_title_line";
                  ink.append(...l.childNodes);
                  l.append(ink);
                  if (page.hasAttribute("data-title-compact")) gsap.set(ink,{yPercent:-145});
                }
                if (el.hasAttribute("data-home-intro-exit")) {
                  const wrap = document.createElement("span");
                  wrap.className = "hero_scroll_line";
                  wrap.style.display = "block";
                  l.before(wrap);
                  wrap.append(l);
                }
              }));
              gsap.set(el, {
                autoAlpha: 1
              });
              const targets = mode === "letters" ? split.chars : mode === "words" ? split.words : split.lines;
              const stagger = Number.parseFloat(el.dataset.revealStagger || el.dataset.letterStep) || (mode === "letters" ? Math.min(SETTINGS.letterStagger, SETTINGS.letterStaggerTotal / Math.max(1, targets.length - 1)) : mode === "words" ? wordOffset(targets.length) : SETTINGS.lineStagger);
              const elapsed = entry.tween?.totalTime() || 0;
              const t = gsap.fromTo(targets, {
                yPercent: SETTINGS.maskedTravelPercent
              }, {
                yPercent: 0,
                duration: arriving && el.matches(".home_hero_intro_text") ? 1.25 : mode === "letters" && el.matches(".home_hero_heading,.work_display") ? 1.5 : 1,
                stagger: stagger,
                ease: arriving && el.matches(".home_hero_intro_text") ? "power2.out" : "expo.out",
                paused: true,
                onComplete: () => entry.completed = true
              });
              entry.tween = t;
              s.tweens.push(t);
              if (entry.completed) t.progress(1); else if (entry.started) t.totalTime(elapsed).play();
              if (entry.completed && (el.hasAttribute("data-home-scroll") || el.hasAttribute("data-home-intro-exit"))) requestAnimationFrame((() => window.JKHeader?.refreshHero()));
              return t;
            }
          }));
        };
        if (el.dataset.reveal === "scroll" && typeof IntersectionObserver === "function" && top > innerHeight * 1.5) {
          deferScrollSplit(s, entry, prepareSplit);
        } else prepareSplit();
      } else if (effect === "inline-media") {
        const bounds = el.getBoundingClientRect(), w = bounds.width;
        const slot=document.createElement('span');
        slot.className='editorial_media_slot';
        slot.style.height=(bounds.height + (parseFloat(getComputedStyle(el).marginBottom)||0))+'px';
        el.before(slot);slot.append(el);
        el.dataset.inlineWidth = String(w);
        el.style.setProperty("--inline-media-width", w + "px");
        const t = gsap.fromTo(el, {
          width: 0,
          height: 0,
          autoAlpha: 0
        }, {
          width: w,
          height: bounds.height,
          autoAlpha: 1,
          duration: 1,
          ease: SETTINGS.ease,
          paused: true,
          onComplete: completeInline
        });
        function completeInline() {
          entry.completed = true;
          gsap.set(el, {
            clearProps: "width,height,clipPath,opacity,visibility"
          });
          if(!entry.resizeObserver){

            entry.resizeObserver=new ResizeObserver(()=>{
              if(!entry.completed||!el.isConnected)return;
              const css=getComputedStyle(el);
              slot.style.height=(el.offsetHeight+(parseFloat(css.marginBottom)||0))+'px';
            });
            entry.resizeObserver.observe(el);s.observers.push(entry.resizeObserver);
          }
          el.dispatchEvent(new CustomEvent("jk:inline-ready", {
            bubbles: true
          }));
        }
        entry.tween = t;
        s.tweens.push(t);
      } else {
        const radius = effect === "height" ? getComputedStyle(el).borderTopLeftRadius !== "0px" ? getComputedStyle(el).borderTopLeftRadius : getComputedStyle(el.querySelector(".case_media_wrap,.showreel_card") || el).borderTopLeftRadius : "0px";
        const round = radius === "0px" ? SETTINGS.radiusFallback : radius;
        const from = effect === "height" ? {
          clipPath: "inset(0% 0% 100% 0% round " + round + ")"
        } : effect === "rise" ? {
          autoAlpha: 0,
          y: SETTINGS.riseDistance
        } : {
          autoAlpha: 0
        };
        const to = effect === "height" ? {
          clipPath: "inset(0% 0% 0% 0% round " + round + ")"
        } : effect === "rise" ? {
          autoAlpha: 1,
          y: 0
        } : {
          autoAlpha: 1
        };
        if (effect === "height" && el.matches(".showreel_media")) {from.opacity=0;to.opacity=1;}
        const followers = effect === "height" && el.matches(".showreel_media") ? [ ...page.querySelectorAll(".showreel_info") ] : [];
        const reelCard = followers.length && el.closest(".showreel_card");
        if (reelCard) {
          reelCard.style.setProperty("--frame-ready", "0");
          reelCard.style.setProperty("--frame-cut", el.offsetHeight + "px");
        }
        if (followers.length) gsap.set(followers, {
          opacity: 0, y: -el.offsetHeight
        });
        const t = gsap.fromTo(el, from, {
          ...to,
          duration: reelCard && arriving ? 1.55 : paragraph ? .6 : el.matches("[data-case-nav]") ? .3 : effect === "height" ? SETTINGS.mediaRevealDuration : effect === "fade" ? SETTINGS.dissolveDuration : SETTINGS.elementDuration,
          ease: reelCard ? (arriving ? "power1.inOut" : "expo.out") : paragraph || el.matches("[data-case-nav]") ? "sine.inOut" : SETTINGS.ease,
          paused: true,
          onUpdate: function() {
            const offset = followers.length ? -el.offsetHeight * (1 - this.ratio) : 0;
            if (reelCard) {
              reelCard.style.setProperty("--frame-ready", String(this.ratio));
              reelCard.style.setProperty("--frame-cut", -offset + "px");
            }
            if (followers.length) gsap.set(followers, {
              opacity: gsap.parseEase("sine.inOut")(Math.min(1,Math.max(0,(this.progress()-(arriving ? .45 : .19))/.38))), y: offset
            });
            if (el.matches("[data-case-nav]") && el.inert) gsap.set(el, {
              autoAlpha: 0
            });
          },
          onComplete: () => {
            entry.completed = true;
            if (reelCard) {
              reelCard.style.removeProperty("--frame-ready");
              reelCard.style.removeProperty("--frame-cut");
            }
            if (followers.length) gsap.set(followers, {
              clearProps: "transform,opacity"
            });
            if (!el.inert) gsap.set(el, {
              clearProps: effect === "height" ? "clipPath" : effect === "rise" ? "opacity,visibility,transform" : "opacity,visibility"
            });
          }
        });
        if (effect === "rise") {
          t.kill();
          gsap.set(el, {
            autoAlpha: 0,
            y: SETTINGS.riseDistance
          });
          const rise = gsap.timeline({
            paused: true,
            onUpdate: () => {
              if (el.matches("[data-case-nav]") && el.inert) gsap.set(el, {
                autoAlpha: 0
              });
            },
            onComplete: () => {
              entry.completed = true;
              if (!el.inert) gsap.set(el, {
                clearProps: "opacity,visibility,transform"
              });
            }
          }).to(el, {
            autoAlpha: 1,
            duration: el.matches(".work_card_wrap") ? .46 : SETTINGS.dissolveDuration,
            ease: SETTINGS.ease
          }, 0).to(el, {
            y: 0,
            duration: el.matches(".work_card_wrap") ? .65 : SETTINGS.elementDuration,
            ease: SETTINGS.ease
          }, 0);
          entry.tween = rise;
          s.tweens.push(rise);
        } else {
          entry.tween = t;
          s.tweens.push(t);
        }
      }
    }));
  }
  function play(page, early = false) {
    prepare(page);
    const s = pages.get(page);
    if (!s || s.started) return;
    page.dataset.pageIntroStarted = "true";
    page.dispatchEvent(new CustomEvent("jk:page-intro", {
      bubbles: true
    }));
    if (!early) s.started = true;
    const launch = (entry, delay = 0) => {
      if (entry.played) return;
      entry.prepareSplit?.();
      entry.played = true;
      s.tweens.push(gsap.delayedCall(delay, (() => {
        entry.started = true;
        entry.tween?.play();
      })));
    };
    s.entries.forEach((e => {
      if (e.el.dataset.reveal === "load") {
        const order = Number(e.el.dataset.revealOrder) || 0;
        const delay = e.el.dataset.revealEffect === "inline-media" ? Number(e.el.dataset.revealDelay ?? .1) : Number(e.el.dataset.revealDelay ?? order * SETTINGS.sequenceOverlapStep);
        launch(e, SETTINGS.pageStartDelay + delay);
      } else if (early) return; else if ((e.el.closest("[data-reveal-group]") || e.el).getBoundingClientRect().top < innerHeight * SETTINGS.scrollTriggerPercent / 100) launch(e, SETTINGS.alreadyVisibleDelay + Number(e.el.dataset.revealDelay || 0)); else s.triggers.push(ScrollTrigger.create({
        trigger: e.el.closest("[data-reveal-group]") || e.el,
        start: "clamp(top " + (e.el.matches(".work_card_wrap") ? 92 : SETTINGS.scrollTriggerPercent) + "%)",
        once: true,
        onEnter: () => launch(e, Number(e.el.dataset.revealDelay || 0))
      }));
    }));
    if (!early) ScrollTrigger.refresh();
  }
  function showLoad(page) {
    prepare(page);
    const s = pages.get(page);
    if (!s) return;
    s.entries.forEach((e => {
      if (e.el.dataset.reveal === "load" && !e.el.hasAttribute("data-nav-transition")) {
        e.played = true;
        e.started = true;
        e.completed = true;
        e.tween?.delay(0).progress(1);
      }
    }));
  }
  function restore(page,y){
    // Back at the top is an entrance, not a deep scroll restoration.
    if (!y && page.querySelector?.(".home_hero_heading")) return;
    prepare(page);
    const s=pages.get(page);if(!s)return;
    s.entries.forEach(e=>{
      const top=e.el.getBoundingClientRect().top-page.getBoundingClientRect().top;
      if(e.el.dataset.reveal==='load'||top<y+innerHeight){e.prepareSplit?.();e.played=e.started=e.completed=true;e.tween?.delay(0).progress(1);}
    });
  }
  window.JKReveals = {
    get lineStagger() { return SETTINGS.lineStagger; },
    wordOffset,
    restore:restore,
    prepare: prepare,
    play: play,
    showLoad: showLoad
  };
  function boot() {
    if (!window.barba || !window.gsap || !document.querySelector('[data-barba="wrapper"]')) return;
    gsap.registerPlugin(SplitText, ScrollTrigger);
    const page = document.querySelector('[data-barba="container"]');
    prepare(page);
    if (!document.documentElement.hasAttribute("data-loader-active") && !page.querySelector?.(".home_hero_heading")) showLoad(page);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const navBar = document.querySelector(".nav_layout > .nav_bar");
    if (navBar && !motion.matches) {
      const fadeNav = () => {
        if (motion.matches) return;
        gsap.fromTo(navBar,{autoAlpha:0},{
          autoAlpha:1,duration:.6,ease:"sine.inOut",clearProps:"opacity,visibility"
        });
      };
      if (document.documentElement.hasAttribute("data-loader-active")) {
        document.addEventListener("jk:loader-finished",()=>{
          if (!page.hasAttribute("data-nav-arrived")) fadeNav();
        },{once:true});
      } else fadeNav();
    }
    barba.hooks.beforeEnter((d => {
      const historyVisit = ["popstate", "back", "forward"].includes(d.trigger);
      d.next.container.dataset.restoreScroll = String(historyVisit && getSavedScroll(d.next.url.href) > 0);
      prepare(d.next.container, d.next.container.dataset.mediaHandoff === "true" || d.trigger?.dataset?.caseTransition === "continuation", false, true);
      if (d.next.container.dataset.restoreScroll === "true") showLoad(d.next.container);
    }));
    barba.hooks.enter((d => {
      if (d.next.container.dataset.mediaHandoff === "true" || d.next.container.dataset.restoreScroll === "true") return;
      const casePair = d.current.container?.matches("[data-case-page]") && d.next.container?.matches("[data-case-page]");
      if (casePair) {
        if (d.trigger?.dataset?.caseTransition !== "continuation") showLoad(d.next.container);
        return;
      }
      const s = pages.get(d.next.container);
      if (!s) return;
      const home=d.next.container.querySelector(".home_hero_heading");
      // Let afterEnter start the sequence once the closing panel has cleared the hero.
      if (innerWidth < 992 && d.trigger?.closest?.(".nav_mobile_link")) return;
      if (home) play(d.next.container, true);
      else s.tweens.push(gsap.delayedCall(SETTINGS.parallaxIntroDelay, () => play(d.next.container,true)));
    }));
    const once = window.runPageOnceAnimation;
    if (once) window.runPageOnceAnimation = function(page) {
      const tl = once(page);
      if (tl?.call) tl.call((() => play(page, true)), null, tl.labels?.revealPage!==undefined?tl.labels.revealPage+.42:Math.max(0,tl.duration()-SETTINGS.firstLoadLead));
      return tl;
    };
    barba.hooks.afterOnce((d => play(d.next.container)));
    barba.hooks.afterEnter((d => play(d.next.container)));
    barba.hooks.after((d => clear(d.current.container)));
    const recover = () => {
      if (document.hidden || document.documentElement.hasAttribute("data-transitioning")) return;
      const loader = document.querySelector('[data-loader="wrap"]');
      if (loader && getComputedStyle(loader).display !== "none" && parseFloat(getComputedStyle(loader).opacity) > .01) return;
      const current = document.querySelector('[data-barba="container"]'), state = pages.get(current);
      if (!state) return;
      if (!state.started) {
        play(current);
        return;
      }
      state.entries.filter((e => e.el.dataset.reveal === "load")).forEach((e => {
        if (e.started && !e.completed && e.tween && !e.tween.isActive() && e.el.getBoundingClientRect().bottom > 0 && e.el.getBoundingClientRect().top < innerHeight) e.tween.play();
      }));
    };
    let resizeTimer;
    window.addEventListener("resize", (() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout((() => {
        const page = document.querySelector('[data-barba="container"]');
        prepare(page, false, true);
        window.JKHeader?.refreshHero();
      }), 160);
    }), {
      passive: true
    });
    window.addEventListener("pageshow", (() => requestAnimationFrame(recover)));
    window.addEventListener("scroll", recover, {
      passive: true
    });
    document.addEventListener("visibilitychange", recover);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, {
    once: true
  }); else boot();
})();
