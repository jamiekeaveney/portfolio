JKProject.register((s => {
  /* TUNE HERE — durations/delays in seconds unless labelled Ms; distances in rem or %. */
  const SETTINGS = {
    minimumWidth: 992,
    duration: 1,
    ease: "expo.out",
    expandedLabel: "View with details",
    compactLabel: "View full width"
  };
  const {page: page, root: root, rail: rail, details: details, first: first, toggle: toggle, abort: abort} = s;
  if (!root || !rail || !details || !(first || s.featured) || innerWidth < SETTINGS.minimumWidth || matchMedia("(pointer:coarse)").matches) return;
  let flip, busy = false, unlock = () => {};
  const featured = s.featured;
  const media = [featured, ...rail.querySelectorAll(".case_media_wrap")].filter(Boolean);
  let compact = document.querySelector(".nav_wrap")?.dataset.navCompact === "true";
  const opening = featured?.closest(".case_featured");
  const marker = document.createComment("project opening media");
  if (opening) {
    opening.before(marker);
    rail.prepend(opening);
  }
  let heroMotion;
  function sizeHero(duration = 0, ease = SETTINGS.ease) {
    if (!featured) return;
    heroMotion?.kill();
    const width = compact && !s.expanded ? rail.getBoundingClientRect().width : root.clientWidth;
    // Animate the box in flow so its aspect ratio reserves the real height on every frame.
    s.resizingHero = duration > 0;
    const visible = compact && !s.expanded;
    const clearance = details.getBoundingClientRect().left - featured.getBoundingClientRect().left;
    let revealed = false;
    gsap.killTweensOf(details, "opacity,visibility");
    function reveal() {
      if (!visible || revealed) return;
      revealed = true;
      details.inert = false;
      gsap.to(details,{autoAlpha:1,duration:duration ? .38 : 0,overwrite:"auto"});
    }
    if (!visible) {
      details.inert = true;
      gsap.to(details,{autoAlpha:0,duration:Math.min(duration,.28),overwrite:"auto"});
    }
    heroMotion = gsap.to(featured, {width, duration, ease, overwrite:"auto",
      onUpdate() {
        if (parseFloat(featured.style.width) <= clearance) reveal();
      },
      onComplete() {
        reveal();
        s.resizingHero = false;
        s.refreshLayout?.(true);
      }
    });
  }
  function followHeader({detail}) {
    if (page.hasAttribute("data-page-leaving")) return;
    compact = detail.compact;
    if (!busy) sizeHero(JKProject.transitioning ? 0 : detail.duration, detail.ease);
  }
  sizeHero();
  document.addEventListener("jk:nav-layout", followHeader, {signal:abort.signal});
  if (featured) {
    featured.tabIndex = 0;
    featured.setAttribute("role", "button");
    featured.setAttribute("aria-label", SETTINGS.compactLabel);
    featured.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        change();
      }
    }, {signal:abort.signal});
  }
  const label = () => s.expanded ? SETTINGS.expandedLabel : SETTINGS.compactLabel;
  s.cursorLabel = label;
  const change = () => {
    if (!s.ready || busy) return;
    busy = true;
    s.busy = true;
    flip?.kill();
    const expanding = !s.expanded;
    const savedY = scrollY;
    const smooth = JKProject.lenis(), wasStopped = smooth?.isStopped, lock = new AbortController;
    smooth?.stop();
    const block = e => e.preventDefault();
    window.addEventListener("wheel", block, {
      passive: false,
      capture: true,
      signal: lock.signal
    });
    window.addEventListener("touchmove", block, {
      passive: false,
      capture: true,
      signal: lock.signal
    });
    window.addEventListener("keydown", (e => {
      if ([ "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " " ].includes(e.key) && !e.target.closest("input,textarea,[contenteditable]")) e.preventDefault();
    }), {
      capture: true,
      signal: lock.signal
    });
    unlock = () => {
      lock.abort();
      if (!wasStopped) smooth?.start();
    };
    const keepScroll = () => {
      JKProject.lenis()?.scrollTo(savedY, {
        immediate: true,
        force: true
      });
      window.scrollTo(0, savedY);
    };
    const previousWidth = rail.getBoundingClientRect().width;
    s.expanded = expanding;
    root.setAttribute("data-list-grid-view", expanding ? "grid" : "list");
    rail.classList.toggle("case_media_rail_expanded", expanding);
    const destinationWidth = rail.getBoundingClientRect().width;
    const duration = JKProject.reduced() ? 0 : SETTINGS.duration;
    sizeHero(duration);
    featured?.setAttribute("aria-label", label());
    keepScroll();
    details.style.pointerEvents = expanding ? "none" : "";
    if (toggle) {
      toggle.textContent = label();
      toggle.setAttribute("aria-expanded", String(expanding));
    }
    flip = gsap.fromTo(rail, {width:previousWidth}, {
      width:destinationWidth,
      duration,
      ease:SETTINGS.ease,
      onComplete() {
        rail.style.removeProperty("width");
        sizeHero();
        JKProject.lenis()?.resize();
        ScrollTrigger.refresh();
        keepScroll();
        busy = false;
        s.busy = false;
        unlock();
      }
    });
  };
  s.toggleMedia = change;
  media.forEach((el => {
    el.addEventListener("click", (e => {
      if (e.target.closest("a,button") || e.target.controls) return;
      change();
    }), {
      signal: abort.signal
    });
  }));
  if (toggle) {
    toggle.setAttribute("role", "button");
    toggle.textContent = label();
    toggle.addEventListener("click", (e => {
      e.preventDefault();
      change();
    }), {
      signal: abort.signal
    });
    toggle.addEventListener("keydown", (e => {
      if (e.key === " ") {
        e.preventDefault();
        change();
      }
    }), {
      signal: abort.signal
    });
  }
  s.cleanups.push((() => {
    flip?.kill();
    heroMotion?.kill();
    if (opening) marker.replaceWith(opening);
    gsap.killTweensOf(details, "opacity,visibility");
    details.inert = false;
    rail.style.removeProperty("width");
    if (featured) featured.style.width = "";
    unlock();
    rail.classList.remove("case_media_rail_expanded");
    details.style.pointerEvents = "";
    gsap.set(details, {
      clearProps: "opacity,visibility"
    });
  }));
}));
