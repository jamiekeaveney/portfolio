/* Case-to-case Barba transition: Osmo's 0.9 / 1 / 0.9 timing and osmo ease. */
(() => {
  /* TUNE HERE — durations/delays in seconds unless labelled Ms; distances in rem or %. */
  const SETTINGS = {
    sideEase: "osmo",
    sideZoomDuration: .9,
    sideSlideDuration: 1,
    sideSlideAt: .25,
    sideZoomInAt: .85,
    sideTravelPercent: 175,
    sideDepth: "-100vw",
    screenRadiusRem: .75,
    radiusRampScale: .1,
    background: "var(--_theme---neutral--800, #222)",
    pageBackground: "var(--_theme---color--background, #000)",
    posterFadeDuration: .3,
    posterCleanupDuration: .3,
    posterEase: "expo.out",
    viewportPaddingRem: 2.5,
    minTopRem: 6,
    navGapRem: 1.5,
    resolveDuration: 1.05,
    resolveEase: "case-two-step",
    outgoingFadeDuration: .3,
    outgoingEase: "expo.out",
    expandDuration: .95,
    expandEase: "case-two-step",
    resolveAt: .8,
    pageVisibleAt: .5,
    headerRevealAt: 1.3
  };
  const origin = () => {
    try {
      return JSON.parse(sessionStorage.getItem("jk-project-origin"));
    } catch {
      return null;
    }
  };
  const frozen = new WeakMap;
  const desktopMedia = matchMedia('(min-width:62rem) and (hover:hover) and (pointer:fine)');
  let pair = null, active = null, pending = null;
  function videoFrame(card) {
    const v = card?.querySelector(".showreel_poster") || card?.querySelector("video"), poster = card?.querySelector(".project_preview_poster");
    if (!v || v.readyState < 2 || poster && parseFloat(getComputedStyle(poster).opacity) > .1) return null;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    try {
      canvas.getContext("2d").drawImage(v, 0, 0);
      return canvas;
    } catch {
      return null;
    }
  }
  function mediaRadius(el) {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const r = getComputedStyle(node).borderTopLeftRadius;
      if (parseFloat(r) > 0) return r;
    }
    return getComputedStyle(document.documentElement).getPropertyValue("--radius--radius").trim() || ".75rem";
  }
  function capture(page, clicked) {
    const footer = clicked || pair?.mediaSource || JKProject.states.get(page)?.handoffCard || page.querySelector("[data-case-suggested]");
    frozen.set(page, {
      footer: footer ? {
        element: footer.querySelector("[data-next-media]"),
        frame: videoFrame(footer),
        clone: footer.cloneNode(true),
        rect: footer.getBoundingClientRect(),
        mediaRect: footer.querySelector("[data-next-media]")?.getBoundingClientRect(),
        mediaRadius: mediaRadius(footer.querySelector("[data-next-media]")),
        times: [ ...footer.querySelectorAll("video") ].map((v => v.currentTime)),
        urls: [ ...footer.querySelectorAll("video") ].map((v => v.currentSrc || v.src))
      } : null,
      y: scrollY,
      nodes: [ ...page.querySelectorAll("*") ].filter((e => getComputedStyle(e).position === "sticky")).map((e => ({
        e: e,
        r: e.getBoundingClientRect()
      })))
    });
  }
  function peerOffsets(items, centre) {
    const left = items.filter((el => {
      const r = el.getBoundingClientRect();
      return r.left + r.width / 2 < centre;
    }));
    const right = items.filter((el => !left.includes(el)));
    const gap = parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.5;
    const l = left.length ? -Math.max(...left.map((el => el.getBoundingClientRect().right))) - gap : 0;
    const r = right.length ? innerWidth - Math.min(...right.map((el => el.getBoundingClientRect().left))) + gap : 0;
    const distance = Math.max(Math.abs(l), Math.abs(r));
    return el => left.includes(el) ? -distance : distance;
  }
  window.JKGalleryPeers = {offsets:peerOffsets, duration:SETTINGS.expandDuration, ease:SETTINGS.expandEase};
  function floatNavigation(current, next) {
    const layer = document.createElement("div");
    layer.className = "case_navigation_transition";
    document.body.append(layer);
    const records = [ current, next ].map((page => {
      const el = page.querySelector(".case_nav_wrap");
      if (!el) return null;
      const marker = document.createComment("case navigation");
      el.before(marker);
      el.dataset.navTransition = "";
      gsap.killTweensOf(el);
      layer.append(el);
      return {
        el: el,
        marker: marker
      };
    }));
    return {
      out: records[0]?.el,
      incoming: records[1]?.el,
      restore() {
        records.forEach((r => {
          if (r) {
            r.marker.replaceWith(r.el);
            delete r.el.dataset.navTransition;
          }
        }));
        layer.remove();
      }
    };
  }
  function swap(current, next, trigger) {
    if (active) return active;
    const saved = frozen.get(current) || {
      y: 0,
      nodes: []
    }, parent = next.parentNode, direction = trigger?.dataset?.caseDirection === "prev" ? -1 : 1;
    window.JKReveals?.showLoad(next);
    const nav = floatNavigation(current, next);
    const stage = document.createElement("div"), out = document.createElement("div"), incoming = document.createElement("div");
    stage.className = "case_transition";
    stage.dataset.transitionKind = "side";
    out.className = "case_transition_page";
    incoming.className = "case_transition_page";
    stage.append(out, incoming);
    document.body.append(stage);
    window.JKReveals?.showLoad(next);
    const radius = getComputedStyle(current).getPropertyValue("--radius--radius").trim() || ".75rem";
    const radiusPx = parseFloat(getComputedStyle(document.documentElement).fontSize) * SETTINGS.screenRadiusRem;
    const corners = () => [ out, incoming ].forEach((el => {
      const scale = Math.max(.01, el.getBoundingClientRect().width / el.offsetWidth), amount = Math.min(1, Math.max(0, (1 - scale) / SETTINGS.radiusRampScale));
      el.style.clipPath = "inset(0% round " + JKProject.rem(radiusPx * amount / scale) + ")";
    }));
    gsap.set(stage, {
      position: "fixed",
      inset: 0,
      height: "100dvh",
      zIndex: 20,
      perspective: "100vw",
      transformStyle: "preserve-3d",
      overflow: "clip",
      background: SETTINGS.background,
      pointerEvents: "none"
    });
    gsap.set([ out, incoming ], {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100dvh",
      overflow: "clip",
      background: SETTINGS.pageBackground,
      transformStyle: "preserve-3d",
      backfaceVisibility: "hidden"
    });
    out.append(current);
    incoming.append(next);
    gsap.set(out, {
      zIndex: 2,
      clipPath: "inset(0% round 0rem)"
    });
    gsap.set(current, {
      position: "absolute",
      top: -saved.y,
      left: 0,
      right: 0,
      width: "100%",
      y: 0,
      autoAlpha: 1
    });
    gsap.set(next, {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      width: "100%",
      y: 0,
      autoAlpha: 1
    });
    saved.nodes.forEach((({e: e, r: r}) => {
      e.style.position = "relative";
      e.style.top = "0";
      e.style.top = JKProject.rem(r.top - e.getBoundingClientRect().top);
    }));
    if (nav.incoming) gsap.set(nav.incoming, {
      autoAlpha: 0,
      y: 12
    });
    gsap.set(incoming, {
      xPercent: SETTINGS.sideTravelPercent * direction,
      z: SETTINGS.sideDepth,
      zIndex: 1,
      clipPath: "inset(0% round " + radius + ")"
    });
    let resolve;
    active = new Promise((r => resolve = r));
    gsap.timeline({
      defaults: {
        ease: SETTINGS.sideEase
      },
      onUpdate: corners,
      onComplete() {
        nav.restore();
        parent.append(next);
        current.remove();
        stage.remove();
        gsap.set(next, {
          clearProps: "position,top,left,right,width,transform,opacity,visibility"
        });
        const y = typeof isPopstate !== "undefined" && isPopstate && typeof getSavedScroll === "function" ? getSavedScroll(location.href) : 0;
        JKProject.lenis()?.scrollTo(y, {
          immediate: true,
          force: true
        });
        if (typeof resetPage === "function") resetPage(next, y);
        active = null;
        resolve();
      }
    }).to(nav.out || [], {
      autoAlpha: 0,
      duration: .3,
      ease: "power1.out"
    }, 0).to(nav.incoming || [], {
      autoAlpha: 1,
      y: 0,
      duration: .65,
      ease: "expo.out",
      clearProps: "opacity,visibility,transform"
    }, 1.1).to(out, {
      z: SETTINGS.sideDepth,
      duration: SETTINGS.sideZoomDuration
    }, 0).to(out, {
      xPercent: -SETTINGS.sideTravelPercent * direction,
      duration: SETTINGS.sideSlideDuration,
      overwrite: "auto"
    }, SETTINGS.sideSlideAt).to(incoming, {
      xPercent: 0,
      duration: SETTINGS.sideSlideDuration,
      overwrite: "auto"
    }, SETTINGS.sideSlideAt).to(incoming, {
      z: 0,
      duration: SETTINGS.sideZoomDuration,
      overwrite: "auto"
    }, SETTINGS.sideZoomInAt);
    return active;
  }
  async function continuation(current, next) {
    if (active) return active;
    await document.fonts.ready;
    window.JKLightbox?.mount(next);
    const saved = frozen.get(current), source = saved?.footer;
    saved?.nodes.forEach((({e: e, r: r}) => {
      e.style.position = "relative";
      e.style.top = "0";
      e.style.top = JKProject.rem(r.top - e.getBoundingClientRect().top);
    }));
    if (!source) return swap(current, next, null);
    JKProject.transitioning = true;
    window.JKReveals?.prepare(next, true);
    const parent = next.parentNode, stage = document.createElement("div"), cover = source.clone;
    stage.className = "case_transition";
    stage.dataset.transitionKind = "media";
    gsap.set(stage, {
      position: "fixed",
      inset: 0,
      zIndex: 20,
      overflow: "hidden",
      pointerEvents: "none"
    });
    gsap.set(cover, {
      position: "absolute",
      left: source.rect.left,
      top: source.rect.top,
      width: source.rect.width,
      height: source.rect.height,
      margin: 0,
      opacity: 1
    });
    stage.append(cover);
    document.body.append(stage);
    const oldMedia = cover.querySelector("[data-next-media]"), from = source.mediaRect || oldMedia.getBoundingClientRect();
    stage.append(oldMedia);
    cover.remove();
    oldMedia.style.transition = "none";
    oldMedia.style.transform = "none";
    oldMedia.style.translate = "none";
    oldMedia.style.filter = "none";
    oldMedia.style.clipPath = "none";
    gsap.set(oldMedia, {
      position: "absolute",
      left: from.left,
      top: from.top,
      width: from.width,
      height: from.height,
      borderRadius: source.mediaRadius || ".75rem",
      overflow: "hidden",
      margin: 0,
      x: 0,
      y: 0,
      xPercent: 0,
      yPercent: 0
    });
    const image = oldMedia.querySelector(".project_preview_poster") || oldMedia.querySelector("img");
    if (image) image.classList.add("case_transition_poster");
    if (image) gsap.set(image, {
      scale: 1,
      opacity: 1
    });
    // The cloned preview has its own poster beneath the cover. Remove that layer
    // before bringing the incoming film behind the cover for the crossfade.
    const preview = oldMedia.querySelector(".media_preview");
    if (preview && image && !preview.contains(image)) preview.remove();
    oldMedia.querySelectorAll("video").forEach((v => v.remove()));
    const heldFrame = source.frame;
    if (heldFrame) {
      Object.assign(heldFrame.style, {
        position: "absolute",
        inset: "0",
        width: "100%",
        height: "100%",
        objectFit: "cover",
        borderRadius: "inherit",
        zIndex: "3",
        pointerEvents: "none"
      });
      oldMedia.append(heldFrame);
      if (image) gsap.set(image, {
        opacity: 0
      });
    }
    gsap.set(next, {
      position: "fixed",
      top: 0,
      left: 0,
      width: "100%",
      autoAlpha: 0
    });
    const media = next.querySelector(".case_featured .case_media_wrap"), hero = next.querySelector(".project_hero_wrap");
    if (!media) {
      stage.remove();
      gsap.set(next, {
        clearProps: "all"
      });
      JKProject.transitioning = false;
      return swap(current, next, null);
    }
    if (source.element) gsap.set(source.element, {autoAlpha:0});
    gsap.set(next.querySelector(".case_featured"), {
      clearProps: "transform,clipPath,opacity,visibility"
    });
    // Lower media is revealed only after the destination returns to document flow.
    // This avoids exposing its fixed-container layout during the mobile handoff.
    const deferredSections = !matchMedia("(min-width:62rem)").matches ? [...next.querySelectorAll('.case_section')] : [];
    if (deferredSections.length) gsap.set(deferredSections, {autoAlpha:0});
    const to = media.getBoundingClientRect(), actualVideo = media.querySelector(".media_preview video") || media.querySelector("video");
    // Decode the destination film in its permanent player. Moving a playing
    // video between parents can discard its composited frame on the handoff.
    if (actualVideo && !navigator.connection?.saveData) {
      const url = portfolioPreviewSource(actualVideo);
      if (url && !actualVideo.getAttribute("src")) actualVideo.src = url;
      if (url) actualVideo.play().then(() => {
        const ready = () => actualVideo.setAttribute("data-preview-frame","");
        if (actualVideo.requestVideoFrameCallback) actualVideo.requestVideoFrameCallback(ready);
        else if (actualVideo.readyState >= 2) ready();
      }).catch(() => {});
    }
    gsap.set(media, {
      autoAlpha: 0
    });
    gsap.set(hero, {
      autoAlpha: 0
    });
    gsap.set(next, {
      autoAlpha: 0
    });
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), pad = SETTINGS.viewportPaddingRem * rem, nav = document.querySelector("nav"), top = Math.max(SETTINGS.minTopRem * rem, (nav?.getBoundingClientRect().bottom || 0) + SETTINGS.navGapRem * rem);
    const ratio = to.width / to.height || 16 / 9, w = innerWidth - pad * 2, h = Math.min((innerWidth - pad * 2) / ratio, innerHeight - top - pad), x = (innerWidth - w) / 2, y = top + (innerHeight - top - pad - h) / 2;
    let resolve;
    active = new Promise((r => resolve = r));
    window.JKHeader?.beginMediaTransition({
      duration: SETTINGS.expandDuration,
      ease: SETTINGS.expandEase
    });
    const tl = gsap.timeline({
      defaults: {
        duration: SETTINGS.resolveDuration,
        ease: SETTINGS.resolveEase
      },
      onComplete() {
        if (next.parentNode !== parent) parent.append(next);
        // Keep the frame the visitor actually saw on top until the permanent
        // player has a decoded frame, or its own poster is needed as fallback.
        const handoff = heldFrame || image;
        if (handoff) {
          handoff.removeAttribute("style");
          handoff.className = "case_handoff_frame";
          media.append(handoff);
          let timer, observer;
          const dissolve = () => {
            clearTimeout(timer);
            observer?.disconnect();
            gsap.to(handoff,{opacity:0,duration:SETTINGS.posterCleanupDuration,
              ease:SETTINGS.posterEase,onComplete:()=>handoff.remove()});
          };
          if (actualVideo && !actualVideo.hasAttribute("data-preview-frame") && !actualVideo.error) {
            observer = new MutationObserver(dissolve);
            observer.observe(actualVideo,{attributes:true,attributeFilter:["data-preview-frame"]});
            timer = setTimeout(dissolve,1500);
          } else dissolve();
        }
        current.remove();
        stage.remove();
        gsap.set([ media, hero ], {
          clearProps: "opacity,visibility"
        });
        gsap.set(next, {
          clearProps: "position,top,left,width,opacity,visibility"
        });
        JKProject.lenis()?.scrollTo(0, {
          immediate: true,
          force: true
        });
        window.scrollTo(0, 0);
        if (typeof resetPage === "function") resetPage(next, 0);
        if (deferredSections.length) requestAnimationFrame(()=>requestAnimationFrame(()=>gsap.to(deferredSections, {autoAlpha:1,duration:.3,clearProps:'opacity,visibility'})));
        window.JKHeader?.endMediaTransition();
        JKProject.transitioning = false;
        active = null;
        resolve();
      }
    });
    const work = current.querySelector(".projects_wrap");
    if (work) {
      const chosen = source.rect.left + source.rect.width / 2;
      const others = [ ...work.querySelectorAll("[data-work-item]") ].filter((el => {
        const r = el.getBoundingClientRect();
        return r.right > 0 && r.left < innerWidth && Math.abs(r.left + r.width / 2 - chosen) > 10;
      }));
      const offset = peerOffsets(others, chosen);
      const selected = [ ...work.querySelectorAll("[data-work-item]") ].filter((el => !others.includes(el)));
      tl.to([ ...selected, ...work.querySelectorAll(".work_list_center,.work_list_col") ], {
        autoAlpha: 0,
        duration: SETTINGS.expandDuration,
        ease: SETTINGS.expandEase
      }, 0);
      if (others.length) tl.to(others, {
        x: (i, el) => offset(el),
        autoAlpha: 0,
        duration: SETTINGS.expandDuration,
        ease: SETTINGS.expandEase
      }, 0);
      tl.to(work.querySelectorAll(".work_controls,.work_nav_wrap"), {
        autoAlpha: 0,
        duration: .3
      }, 0);
    }
    tl.to(current, {
      autoAlpha: 0,
      duration: SETTINGS.outgoingFadeDuration,
      ease: SETTINGS.outgoingEase
    }, work ? SETTINGS.expandDuration : 0).to(oldMedia, {
      left: x,
      top: y,
      width: w,
      height: h,
      duration: SETTINGS.expandDuration,
      ease: SETTINGS.expandEase
    }, 0);
    tl.to(oldMedia, {
      left: to.left,
      top: to.top,
      width: to.width,
      height: to.height,
      overwrite: "auto"
    }, SETTINGS.resolveAt).set(next, {
      autoAlpha: 1
    }, work ? SETTINGS.expandDuration + SETTINGS.outgoingFadeDuration : SETTINGS.pageVisibleAt).set(hero, {
      autoAlpha: 1
    }, SETTINGS.headerRevealAt).call((() => window.JKReveals?.play(next, true)), null, SETTINGS.headerRevealAt);
    return active;
  }
  function returnToWork(current, next, href) {
    if (active) return active;
    const work = next.querySelector(".projects_wrap"), savedOrigin = origin();
    let returnY = work ? innerWidth >= 992 || savedOrigin?.path !== "/projects" ? 0 : savedOrigin?.y || 0 : savedOrigin?.y || 0;
    gsap.set(next, {
      position: "fixed",
      top: -returnY,
      left: 0,
      right: 0,
      width: "100%",
      autoAlpha: 0,
      zIndex: 0
    });
    gsap.set(current, {
      zIndex: 1
    });
    window.JKReveals?.showLoad(next);
    let target, contextPreview;
    if (work) {
      if (window.JKWork?.root !== work && typeof initWorkSlider === "function") initWorkSlider(next);
      target = window.JKWork?.restore(href);
      if (!target) target = work.querySelector("[data-work-item]:not([data-work-clone]) a[href]");
    } else if (next.querySelector(".clients_credits")) {
      contextPreview = window.JKHoverAdditions?.prepareReturn(next, savedOrigin?.href || href, savedOrigin?.previewPose);
      target = contextPreview?.media;
    } else if (!work && !contextPreview) {
      const path = savedOrigin?.href || href;
      target = [ ...next.querySelectorAll(".home_card_wrap a[href]") ].find((a => new URL(a.href).pathname === path))?.closest(".home_card_wrap");
    }
    const card = target?.closest(".work_card_wrap,.home_card_wrap") || target?.closest("[data-work-list-center]") || target;
    const touch = matchMedia("(max-width:61.9375rem),(hover:none)").matches;
    const targetMedia = (touch ? target?.matches(".work_card_thumb,.home_card_visual") ? target : target?.querySelector(".work_card_thumb,.home_card_visual") : null) || target?.querySelector("[data-next-media]") || target?.querySelector(".work_card_poster") || target;
    const sources = [ ...current.querySelectorAll(".case_media_wrap,.case_index_media") ].filter((el => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    }));
    const score = el => {
      const r = el.getBoundingClientRect(), visible = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) * Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0));
      return visible / (1 + Math.abs((Math.max(0, r.top) + Math.min(innerHeight, r.bottom)) / 2 - innerHeight / 2) / innerHeight);
    };
    const source = sources.sort(((a, b) => score(b) - score(a)))[0] || current.querySelector(".case_media_wrap");
    if (!targetMedia || !source) {
      // If media is unavailable, retain the normal page transition; never a case-to-case slide to an index.
      gsap.set(next, {
        clearProps: "position,top,left,right,width,opacity,visibility,zIndex"
      });
      gsap.set(current, {
        clearProps: "zIndex"
      });
      return fallbackReturn(current, next, returnY);
    }
    // Land in the exact inner hover frame, then release to native CSS hover at completion.
    if (!touch && !contextPreview) card?.setAttribute("data-jk-return-hover", "");
    card?.setAttribute("data-jk-return-measure", "");
    if (work && touch) {
      const r = targetMedia.getBoundingClientRect(), navBottom = document.querySelector(".nav_bar")?.getBoundingClientRect().bottom || 80;
      if (r.top < navBottom || r.bottom > innerHeight) {
        returnY = Math.max(0, returnY + r.top - navBottom - 24);
        gsap.set(next, {
          top: -returnY
        });
      }
    }
    const bounds = targetMedia.closest(".project_card_visual")?.getBoundingClientRect();
    const cardOffset = savedOrigin?.href === href && savedOrigin.cardOffset;
    if (!touch && bounds && cardOffset && targetMedia.matches(".work_card_poster")) {
      targetMedia.style.translate = (cardOffset.x * bounds.width) + "px " + (cardOffset.y * bounds.height) + "px";
    }
    const from = source.getBoundingClientRect(), to = targetMedia.getBoundingClientRect();
    card?.removeAttribute("data-jk-return-measure");
    const v = source.querySelector(".showreel_poster") || source.querySelector("video");
    const frame = videoFrame(source) || source.querySelector("img")?.cloneNode(true) || document.createElement("img");
    if (frame.tagName === "IMG" && !frame.getAttribute("src") && v?.poster) frame.src = v.poster;
    const stage = document.createElement("div");
    stage.className = "case_return_media";
    frame.classList.add("case_return_media_frame");
    stage.append(frame);
    document.body.append(stage);
    gsap.set(stage, {
      position: "fixed",
      zIndex: 25,
      pointerEvents: "none",
      overflow: "hidden",
      borderRadius: mediaRadius(targetMedia),
      left: from.left,
      top: from.top,
      width: from.width,
      height: from.height
    });
    gsap.set(frame, {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      objectFit: "cover"
    });
    const destinationImage = targetMedia.querySelector(".project_preview_poster,img");
    const dissolve = destinationImage?.cloneNode(true);
    if (dissolve) {
      dissolve.removeAttribute("id");
      dissolve.className = "case_return_media_frame";
      stage.append(dissolve);
      gsap.set(dissolve, {
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        opacity: 0
      });
    }
    const others = work && work.dataset.workMode !== "list" ? [ ...work.querySelectorAll("[data-work-item]") ].filter((el => !el.contains(targetMedia) && el.getBoundingClientRect().right > 0 && el.getBoundingClientRect().left < innerWidth)) : !work ? [ ...next.querySelectorAll(".home_card_wrap") ].filter((el => el !== card)) : [];
    const controls = work ? work.querySelectorAll(".work_controls,.work_nav_wrap,.work_list_col,.work_list_num_clip") : next.querySelectorAll(".home_card_caption");
    const offset = peerOffsets(others, to.left + to.width / 2);
    if (others.length) gsap.set(others, {
      ...work ? {
        x: (i, el) => offset(el)
      } : {},
      autoAlpha: 0
    });
    if (card) gsap.set(card, {
      autoAlpha: 0
    });
    if (controls.length) gsap.set(controls, {
      autoAlpha: 0
    });
    gsap.set(targetMedia, {
      autoAlpha: 0
    });
    gsap.set(source, {
      autoAlpha: 0
    });
    let resolve;
    active = new Promise((r => resolve = r));
    const tl = gsap.timeline({
      defaults: {
        ease: "expo.inOut"
      },
      onComplete() {
        gsap.set([ targetMedia, ...card ? [ card ] : [], ...others, ...controls ], {
          clearProps: "opacity,visibility"
        });
        if (others.length) gsap.set(others, {
          clearProps: "transform"
        });
        stage.remove();
        current.remove();
        card?.removeAttribute("data-jk-return-hover");
        if (targetMedia.style.translate && !touch && bounds && cardOffset) {
          const landed = targetMedia.style.translate;
          targetMedia.style.removeProperty("translate");
          targetMedia.animate([{translate:landed},{translate:getComputedStyle(targetMedia).translate}],
            {duration:320,easing:"cubic-bezier(.19,1,.22,1)"});
        }
        contextPreview?.release();
        work?.removeAttribute("data-work-restoring");
        gsap.set(next, {
          clearProps: "position,top,left,right,width,opacity,visibility,zIndex"
        });
        if (typeof resetPage === "function") resetPage(next, returnY);
        active = null;
        resolve();
      }
    });
    tl.to(current, {
      autoAlpha: 0,
      duration: .35,
      ease: "power1.out"
    }, 0).set(next, {
      autoAlpha: 1
    }, .36).to(stage, {
      left: to.left,
      top: to.top,
      width: to.width,
      height: to.height,
      duration: 1.3
    }, 0);
    if (others.length) tl.to(others, {
      ...work ? {
        x: 0
      } : {},
      autoAlpha: 1,
      duration: .94,
      stagger: 0
    }, .36);
    if (card) tl.to(card, {
      autoAlpha: 1,
      duration: .94
    }, .36);
    if (controls.length) tl.to(controls, {
      autoAlpha: 1,
      duration: .5,
      ease: "power1.out"
    }, .7);
    if (dissolve) tl.to(dissolve, {
      opacity: 1,
      duration: .35,
      ease: "power1.inOut"
    }, .95);
    return active;
  }
  let fallbackReturn;
  function boot() {
    if (!window.barba) return;
    if (document.querySelector("[data-case-page]") && performance.getEntriesByType("navigation")[0]?.type === "navigate") {
      try {
        sessionStorage.removeItem("jk-project-origin");
      } catch {}
    }
    if (window.CustomEase) {
      CustomEase.create("case-loader", "0.25, 0.1, 0.25, 1");
      CustomEase.create("case-two-step", "0.625, 0.05, 0, 1");
    }
    const freeze = window.freezeContainer, leave = window.runPageLeaveAnimation, enter = window.runPageEnterAnimation;
    fallbackReturn = (current, next, y) => Promise.all([ leave(current), enter(next, y) ]);
    if (freeze) window.freezeContainer = function(page) {
      if (desktopMedia.matches && !frozen.has(page) && (pair || page.matches("[data-case-page]"))) capture(page);
      return freeze(page);
    };
    if (leave && enter) {
      window.runPageLeaveAnimation = current => pair && !JKProject.reduced() ? pair.contextReturn ? active = fallbackReturn(current, pair.next, 0) : pair.returning ? returnToWork(current, pair.next, pair.href) : pair.continuation ? continuation(current, pair.next) : swap(current, pair.next, pair.trigger) : leave(current);
      window.runPageEnterAnimation = (next, restoreY) => pair && !JKProject.reduced() ? active || Promise.resolve() : enter(next, restoreY);
    }
    document.addEventListener("click", (e => {
      if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (e.isTrusted && e.detail > 0) JKProject.pointer = {
        x: e.clientX,
        y: e.clientY,
        known: true
      };
      const link = e.target.closest("a");
      if (!link) return;
      const preview = link.matches(".clients_credit") ? link.closest(".clients_credits")?.querySelector('.client_preview_visual[data-preview-position="current"]') : null;
      if (preview) preview.setAttribute("data-next-media", "");
      const source = (preview ? preview.parentElement : null) || link.closest(".home_card_wrap") || (link.matches(".work_list_center") ? link.querySelector('[data-work-state="active"]') : link.matches(".work_card_link") ? link : null);
      const page = link.closest('[data-barba="container"]');
      if (link.closest(".case_nav_wrap") && page && !document.documentElement.hasAttribute("data-transitioning")) gsap.to(page.querySelector(".case_nav_wrap"), {
        autoAlpha: 0,
        duration: .3,
        ease: "power1.out",
        overwrite: true
      });
      if (source && page && source.querySelector("[data-next-media]")) {
        const home = !!source.closest(".home_card_wrap");
        // Compact/touch layouts use the ordinary page transition. Preserve the
        // breadcrumb origin without making media clones or a FLIP handoff.
        if (desktopMedia.matches && !JKProject.reduced()) {
          pending = {
            page: page,
            source: source,
            href: link.href
          };
          capture(page, source);
          if (!home && !preview && !window.JKWork?.capture(link)) {
            pending = null;
            return;
          }
        }
        try {
          const poster = source.querySelector(".work_card_poster");
          const bounds = poster?.closest(".project_card_visual")?.getBoundingClientRect();
          const rect = poster?.getBoundingClientRect();
          const cardOffset = bounds?.width && bounds.height ? {
            x: (rect.left + rect.width / 2 - bounds.left) / bounds.width - .5,
            y: (rect.top + rect.height / 2 - bounds.top) / bounds.height - .5
          } : null;
          sessionStorage.setItem("jk-project-origin", JSON.stringify({
            cardOffset,
            path: preview ? location.pathname : home ? "/" : "/projects",
            y: scrollY,
            href: new URL(link.href).pathname,
            ...preview ? {
              previewPose: {
                x: preview.getBoundingClientRect().left / innerWidth,
                y: preview.getBoundingClientRect().top / innerHeight
              }
            } : {}
          }));
        } catch {}
      }
    }), true);
    barba.hooks.before((d => {
      if (["back", "forward", "popstate"].includes(d.trigger)) {
        pending = null;
        const saved = origin();
        const cardOrigin = saved?.path === "/" || saved?.path === "/projects";
        const returning = desktopMedia.matches && cardOrigin && saved.path === d.next.url.path &&
          saved.href === d.current.url.path && d.current.container.matches("[data-case-page]");
        pair = returning ? {next:d.next.container,returning:true,href:d.current.url.path} : null;
        return;
      }
      const trigger = d.trigger instanceof Element ? d.trigger.closest("a") : null;
      const captured = pending?.page === d.current.container && pending.href === d.next.url.href ? pending : null;
      const mediaSource = captured?.source || (trigger?.matches(".home_card_visual,.home_card_caption,.work_card_link,.work_list_media") ? trigger.closest(".home_card_wrap") || trigger : null);
      const nextCase = d.next.container?.matches("[data-case-page]");
      if (nextCase && !d.current.container?.matches("[data-case-page]")) {
        try {
          sessionStorage.setItem("jk-project-origin", JSON.stringify({
            ...origin() || {},
            path: d.current.url.path,
            y: captured ? frozen.get(d.current.container)?.y || 0 : typeof getSavedScroll === "function" ? getSavedScroll(d.current.url.href) : 0,
            href: d.next.url.path
          }));
        } catch {}
      }
      if (!desktopMedia.matches) {
        pair = null;
        pending = null;
        return;
      }
      pair = nextCase && (d.current.container?.matches("[data-case-page]") || mediaSource) ? {
        next: d.next.container,
        trigger: trigger,
        mediaSource: mediaSource,
        continuation: !!mediaSource || trigger?.dataset.caseTransition === "continuation"
      } : null;
      if (d.current.container?.matches("[data-case-page]") && (d.next.container?.querySelector(".projects_wrap") || d.next.url.path === "/" && origin()?.path === "/")) pair = {
        next: d.next.container,
        returning: true,
        href: d.current.url.path
      };
      if (d.current.container?.matches("[data-case-page]") && d.next.url.path === origin()?.path && !pair) pair = {
        next: d.next.container,
        contextReturn: true,
        href: d.current.url.path
      };
      if (pair?.continuation) d.next.container.dataset.mediaHandoff = "true";
      if (pair && !frozen.get(d.current.container)?.footer) capture(d.current.container, mediaSource);
    }));
    const workLeave = window.runWorkLeaveAnimation, workEnter = window.runCaseEnterAnimation;
    if (workLeave) window.runWorkLeaveAnimation = (current, next, trigger) => pair?.continuation && !JKProject.reduced() ? continuation(current, next) : workLeave(current, next, trigger);
    if (workEnter) window.runCaseEnterAnimation = next => pair?.continuation && !JKProject.reduced() ? active || Promise.resolve() : workEnter(next);
    barba.hooks.after((d => {
      frozen.delete(d.current.container);
      delete d.next.container.dataset.mediaHandoff;
      pair = null;
      pending = null;
      active = null;
    }));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, {
    once: true
  }); else boot();
})();
