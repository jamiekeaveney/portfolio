(() => {
  const SETTINGS = {
    compactAfter: 64,
    expandBefore: 24,
    desktopWidth: 992,
    heroExitViewportFraction: .5,
    layoutDuration: .95,
    layoutEase: "case-two-step",
    layoutCurve: "0.625, 0.05, 0, 1",
    fadeDuration: .3,
    storageKey: "jk-theme-session"
  };
  const root = document.documentElement;
  function paintBrowserFrame() {
    const color = root.dataset.themeStatus === "light" ? "#ebebeb" : "#000000";
    document.body.style.backgroundColor = color;
    root.style.backgroundColor = color;
    root.style.colorScheme = root.dataset.themeStatus;
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.prepend(meta);
    }
    document.querySelectorAll('meta[name="theme-color"]').forEach(node => {
      if (node !== meta) node.remove();
    });
    meta.removeAttribute("media");
    meta.content = color;
    for (const side of ["top", "bottom"]) {
      let edge = document.body.querySelector(`[data-browser-edge="${side}"]`);
      if (!edge) {
        edge = document.createElement("div");
        edge.dataset.browserEdge = side;
        edge.setAttribute("aria-hidden", "true");
        document.body.append(edge);
      }
      edge.style.backgroundColor = color;
    }
  }
  function applyTheme(theme) {
    if (root.dataset.themeStatus !== theme) {
      root.setAttribute("data-theme-changing", "");
      clearTimeout(window.JKThemeTimer);
      void root.offsetWidth;
      window.JKThemeTimer = setTimeout(() => {
        root.removeAttribute("data-theme-changing");
        paintBrowserFrame();
      }, 350);
    }
    const light = theme === "light";
    root.dataset.themeStatus = theme;
    root.classList.toggle("u-theme-light", light);
    document.body.classList.add("theme_body");
    document.body.classList.toggle("u-theme-light", light);
    document.body.classList.toggle("page_theme_light", light);
    paintBrowserFrame();
    document.querySelectorAll("[data-theme-toggle]").forEach((b => {
      b.setAttribute("aria-checked", String(theme === "light"));
      b.setAttribute("aria-label", theme === "light" ? "Switch to dark theme" : "Switch to light theme");
    }));
    document.querySelectorAll("[data-theme-label]").forEach((el => el.textContent = theme === "light" ? "Light theme" : "Dark theme"));
  }
  const system = window.matchMedia?.("(prefers-color-scheme: light)");
  const systemTheme = () => system?.matches ? "light" : "dark";
  let lastSystem = systemTheme();
  let theme = root.dataset.themeStatus || lastSystem;
  function syncTheme() {
    if (lastSystem !== systemTheme()) {
      lastSystem = theme = systemTheme();
      try { sessionStorage.removeItem(SETTINGS.storageKey); } catch {}
    }
    applyTheme(theme);
  }
  syncTheme();
  if (system?.addEventListener) system.addEventListener("change", syncTheme);
  else system?.addListener?.(syncTheme);
  window.addEventListener("pageshow", syncTheme);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) syncTheme(); });
  function init() {
    if (window.JKHeader) return;
    const nav = document.querySelector(".nav_wrap");
    if (!nav) return;
    const toggle = nav.querySelector("#nav-toggle");
    const panel = nav.querySelector(".nav_mobile_wrap");
    function syncMenu() {
      if (!toggle || !panel) return;
      const mobile = innerWidth < SETTINGS.desktopWidth;
      const open = mobile && toggle.checked;
      if (!open && panel.contains(document.activeElement)) {
        (mobile ? toggle : nav.querySelector(".nav_brand"))?.focus({preventScroll:true});
      }
      panel.inert = !open;
      toggle.setAttribute("aria-expanded", String(open));
    }
    function closeMenu() {
      if (!toggle?.checked) return;
      toggle.checked = false;
      toggle.dispatchEvent(new Event("change", {bubbles:true}));
    }
    panel?.addEventListener("transitionend", event => {
      if (event.propertyName === "clip-path" && !toggle?.checked) paintBrowserFrame();
    });
    let refreshTimer;
    if (toggle && root.hasAttribute("data-resume-menu")) {
      toggle.checked = true;
      requestAnimationFrame(() => requestAnimationFrame(() => root.removeAttribute("data-resume-menu")));
    }
    function refreshSafariFrame() {
      clearTimeout(refreshTimer);
      if (!toggle?.checked || !/iPhone|iPad|iPod/.test(navigator.userAgent) ||
          !/Version.+Safari/.test(navigator.userAgent) || navigator.standalone) return;
      const href = location.href;
      refreshTimer = setTimeout(() => {
        if (href !== location.href || root.hasAttribute("data-transitioning") || document.hidden) return;
        try {
          sessionStorage.setItem("jk-frame-return", JSON.stringify({
            href, menu:toggle.checked, time:Date.now(), y:window.scrollY
          }));
          location.reload();
        } catch {}
      }, 360);
    }
    panel?.addEventListener("click", e => {
      if (e.target.closest("a[href]:not([data-theme-toggle])")) clearTimeout(refreshTimer);
    }, true);
    syncMenu();
    toggle?.addEventListener("change", syncMenu);
    document.addEventListener("click", event => {
      if (!event.target.closest('.nav_mobile_wrap,label[for="nav-toggle"],#nav-toggle')) closeMenu();
    }, true);
    document.addEventListener("keydown", event => {
      if (event.key !== "Escape" || !toggle?.checked) return;
      closeMenu();
      toggle.focus({preventScroll:true});
    });
    const scrolledVariant = "w-variant-e72fbfa9-7432-caad-d8b8-f691e4b91418";
    const mobileVariant = "w-variant-0f7d95bf-3fe7-c346-459f-79ff0521e166";
    const layoutNodes = [ nav, ...nav.querySelectorAll("*") ];
    nav.querySelectorAll(".nav_project_count").forEach(count => {
      count.removeAttribute("data-nav-fade");
      const link = count.closest(".nav_item")?.querySelector(".button_wrap");
      if (link) link.append(count);
    });
    const compactGroups = [ ...nav.querySelectorAll("[data-nav-fade]") ];
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const moving = [ ...nav.querySelectorAll("[data-nav-flip]:not([data-theme-toggle])") ];
    const wordmark = nav.querySelector(".nav_wordmark");
    if (wordmark) {
      const label = wordmark.textContent;
      wordmark.setAttribute("aria-label", label);
      wordmark.textContent = "";
      Array.from(label).forEach(((letter, i) => {
        const mask = document.createElement("span");
        mask.className = "nav_logo_char";
        mask.setAttribute("aria-hidden", "true");
        mask.style.setProperty("--char-i", i);
        for (let n = 0; n < 2; n++) {
          const glyph = document.createElement("span");
          glyph.className = n === 0 ? "nav_logo_glyph" : "nav_logo_glyph nav_logo_glyph_repeat";
          glyph.textContent = letter === " " ? " " : letter;
          mask.append(glyph);
        }
        wordmark.append(mask);
      }));
    }
    let heroTween;
    let heroPage = document.querySelector('[data-barba="container"]');
    function seekHeroText(y) {
      if (!heroTween) return;
      const flip = window.ScrollTrigger?.getById("jk-home-showreel");
      const start = flip?.start ?? 0;
      const distance = Math.max(1, innerHeight * SETTINGS.heroExitViewportFraction);
      heroTween.progress(Math.max(0, Math.min(1, (y - start) / distance)));
    }
    function refreshHeroText() {
      heroTween?.revert();
      heroTween = null;
      if (!heroPage || !window.gsap || innerWidth < SETTINGS.desktopWidth ||
          matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const chars = heroPage.querySelectorAll("[data-home-scroll] .hero_scroll_char");
      const lines = heroPage.querySelectorAll("[data-home-intro-exit] .hero_scroll_line");
      if (!chars.length && !lines.length) return;
      heroTween = gsap.timeline({paused:true, defaults:{duration:SETTINGS.layoutDuration, ease:"none"}});
      const arrows = heroPage.querySelectorAll("[data-home-arrow-exit],.section_wrap.is-home-hero .scroll_arrow_mask");
      if (chars.length) heroTween.fromTo(chars, {yPercent:0}, {
        yPercent:-120, duration:.60, stagger:{amount:.40}, ease:"sine.inOut"
      }, 0);
      if (lines.length) heroTween.fromTo(lines, {yPercent:0}, {
        yPercent:-120, duration:.60, stagger:{amount:.40}, ease:"sine.inOut"
      }, 0);
      const elements = [...chars, ...lines, ...arrows];
      heroTween.fromTo(elements, {opacity:1}, {opacity:0, duration:1, ease:"none"}, 0);

      const frames = [...arrows].map(el=>{
        const frame = el.querySelector(".scroll_arrow_frame");
        if (!frame) return null;
        if (!frame.parentElement.classList.contains("hero_arrow_exit")) {
          const exit = document.createElement("div");
          exit.className = "hero_arrow_exit";
          frame.before(exit);
          exit.append(frame);
        }
        return frame.parentElement;
      }).filter(Boolean);
      if (frames.length) heroTween.fromTo(frames, {yPercent:0}, {yPercent:-120,duration:1,ease:"sine.inOut"}, 0);
      seekHeroText(routeY ?? scrollY);
    }
    function moveHero() {
      refreshHeroText();
    }
    let routeY = null;
    let compact = scrollY > SETTINGS.compactAfter, desktop = innerWidth >= SETTINGS.desktopWidth, tween, groupReveal, locked = false;
    function applyLayout(preserveGroups = false) {
      const brand = nav.querySelector(".nav_brand");
      if (brand) brand.setAttribute("aria-label", "Jamie Keaveney — home");
      const id = desktop ? compact ? scrolledVariant : null : mobileVariant;
      layoutNodes.forEach((el => {
        if (preserveGroups && el.closest("[data-nav-fade]")) return;
        el.classList.remove(scrolledVariant, mobileVariant);
        if (id && !(desktop && el.closest(".nav_desktop_socials"))) el.classList.add(id);
      }));
      nav.dataset.navCompact = String(compact);
      nav.setAttribute("data-wf--navigation--variant", desktop ? compact ? "scrolled" : "top-of-page" : "mobile");
      compactGroups.forEach((el => el.inert = compact || !desktop));
    }
    function finish() {
      tween?.progress(1);
      tween?.kill();
      groupReveal?.progress(1);
      groupReveal?.kill();
    }
    motion.addEventListener("change", () => { if (motion.matches) finish(); });
    function change(next, immediate = false, options = {}) {
      if (next === compact) return;
      finish();
      const animate = !immediate && window.gsap && window.Flip && !motion.matches;
      const state = animate ? Flip.getState(moving) : null;
      document.dispatchEvent(new CustomEvent('jk:nav-layout',{detail:{compact:next,fadeDuration:SETTINGS.fadeDuration,duration:animate?(options.duration??SETTINGS.layoutDuration):0,ease:options.ease??SETTINGS.layoutEase}}));
      compact = next;
      applyLayout(animate && next);
      if (!animate) {
        applyLayout();
        return;
      }
      if (window.CustomEase) CustomEase.create(SETTINGS.layoutEase, SETTINGS.layoutCurve);
      const duration = options.duration ?? SETTINGS.layoutDuration, ease = options.ease ?? SETTINGS.layoutEase;
      tween = Flip.from(state, {
        duration: duration,
        ease: ease,
        absolute: false,
        scale: false,
        prune: true
      });
      applyLayout();

    }
    function syncPosition() {
      routeY = null;
      locked = false;
      update(true);
      moveHero(compact, true);
    }
    function update(immediate = false) {
      const y = routeY ?? scrollY;
      seekHeroText(y);
      const nextDesktop = innerWidth >= SETTINGS.desktopWidth;
      if (nextDesktop !== desktop) {
        finish();
        desktop = nextDesktop;
        if (desktop) closeMenu();
        syncMenu();
        compact = y > SETTINGS.compactAfter;
        applyLayout();
        moveHero(compact, true);
        return;
      }
      if (!desktop) return;
      change(compact ? y > SETTINGS.expandBefore : y > SETTINGS.compactAfter, immediate);
    }
    window.JKHeader = {
      beginMediaTransition() {
        update();
      },
      endMediaTransition() {
        locked = false;
        requestAnimationFrame(syncPosition);
      },
      update: update,
      syncPosition: syncPosition,
      refreshHero() {
        moveHero(compact, true);
      }
    };
    applyLayout();
    // Every page shares one total; the sitemap only counts public case studies.
    const extra = window.JKPrivateProjectCount || 0;
    const initial = nav.querySelector('[data-count-display="projects"]')?.textContent;
    let projectCount = (parseInt(initial?.replace(/\D/g, ""),10) || 0) + extra;
    function renderProjectCount(scope) {
      if (projectCount == null) return;
      scope.querySelectorAll('[data-count-display="projects"]').forEach(el => { el.textContent = "(" + projectCount + ")"; });
    }
    renderProjectCount(document);
    window.barba?.hooks.beforeEnter(({next}) => renderProjectCount(next.container));
    async function updateProjectCount() {
      const displays = nav.querySelectorAll('[data-count-display="projects"]');
      if (!displays.length) return;
      try {
        const response = await fetch("/sitemap.xml", {priority: "low"});
        if (!response.ok) return;
        const sitemap = new DOMParser().parseFromString(await response.text(), "application/xml");
        if (sitemap.documentElement.localName !== "urlset") return;
        const paths = new Set();
        for (const item of sitemap.getElementsByTagNameNS("*", "loc")) {
          const path = new URL(item.textContent.trim(), location.href).pathname.replace(/\/$/, "");
          if (/^\/project\/[^/]+$/.test(path)) paths.add(path);
        }
        if (!paths.size) return;
        projectCount = paths.size + extra;
        renderProjectCount(document);
      } catch {

      }
    }
    updateProjectCount();
    nav.querySelectorAll("[data-theme-toggle]").forEach((button => button.addEventListener("click", (event => {
      event.preventDefault();
      const value = root.dataset.themeStatus === "dark" ? "light" : "dark";

      theme = value;
      applyTheme(value);

      try {
        sessionStorage.setItem(SETTINGS.storageKey, lastSystem + ":" + value);
        refreshSafariFrame();
      } catch {}
    }))));
    nav.querySelectorAll("[data-theme-toggle]").forEach((button => button.addEventListener("keydown", (event => {
      if (event.key === " " && button.tagName !== "BUTTON") {
        event.preventDefault();
        button.click();
      }
    }))));
    window.addEventListener("scroll", (() => update()), {
      passive: true
    });
    window.addEventListener("resize", (() => update(true)), {
      passive: true
    });
    window.addEventListener("pageshow", (() => {
      syncMenu();
      applyTheme(root.dataset.themeStatus);
      update(true);
    }));
    document.addEventListener("jk:page-intro", (() => {
      if (window.CustomEase) CustomEase.create(SETTINGS.layoutEase, SETTINGS.layoutCurve);
      moveHero(compact, true);
    }));


        const freeze = window.freezeContainer;
    if (freeze) window.freezeContainer = function(page) {
      routeY = typeof getCurrentScroll === "function" ? getCurrentScroll() : scrollY;
      heroTween?.kill();
      heroTween = null;
      heroPage = null;
      return freeze(page);
    };
    if (window.barba) {
      barba.hooks.beforeEnter((d => {
        heroPage = d.next.container;
        let saved;
        try {
          saved = JSON.parse(sessionStorage.getItem("jk-project-origin"));
        } catch {}
        routeY = d.current.container?.matches("[data-case-page]") && d.next.url.path === saved?.path ? saved.path === "/about" ? 0 : saved.y : 0;
        update(false);
        moveHero(compact, true);
      }));
      barba.hooks.afterEnter((() => {
        applyTheme(root.dataset.themeStatus);
      }));
      barba.hooks.after((() => requestAnimationFrame(syncPosition)));
      barba.hooks.afterOnce((() => requestAnimationFrame(syncPosition)));
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {
    once: true
  }); else init();
})();
