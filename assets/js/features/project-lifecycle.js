/* Project lifecycle and CMS navigation. */
(() => {
  /* TUNE HERE — durations/delays in seconds unless labelled Ms; distances in rem or %. */
  const SETTINGS = {
    resizeDebounceMs: 220
  };
  if (window.JKProject) return;
  const modules = [], states = new WeakMap;
  const api = window.JKProject = {
    modules: modules,
    states: states,
    reduced: () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    rem: n => n / parseFloat(getComputedStyle(document.documentElement).fontSize) + "rem",
    lenis: () => {
      try {
        return typeof lenis !== "undefined" ? lenis : null;
      } catch {
        return null;
      }
    },
    register: fn => modules.push(fn)
  };
  function dispose(page) {
    const s = states.get(page);
    if (!s) return;
    s.abort.abort();
    s.observer?.disconnect();
    cancelAnimationFrame(s.layoutFrame);
    s.context?.revert();
    s.cleanups.reverse().forEach((f => f()));
    states.delete(page);
  }
  function init(page) {
    if (!page?.matches("[data-case-page]")) return;
    dispose(page);
    const s = {
      page: page,
      abort: new AbortController,
      cleanups: [],
      expanded: false,
      ready: false
    };
    states.set(page, s);
    page.querySelectorAll(".case_details_row").forEach((row => {
      const v = row.querySelector(".case_meta_value");
      row.style.display = v && !v.textContent.trim() ? "none" : "";
    }));
    const source = page.querySelector("[data-case-next-source]");
    const records = [ ...source?.querySelectorAll(".case_next_item") || [] ].map((item => ({
      item: item,
      link: item.querySelector("[data-scroll-next-link]")
    }))).filter((r => r.link));
    const currentPath = new URL(page.querySelector('.case_index_card[aria-current="page"]')?.href || location.href).pathname;
    const index = records.findIndex(record => new URL(record.link.href).pathname === currentPath);
    s.related = index < 0 ? records : records.slice(index + 1).concat(records.slice(0, index + 1));
    const alternatives = s.related.filter(record => new URL(record.link.href).pathname !== currentPath);
    if (index >= 0) {
      s.next = alternatives[0];
      s.prev = alternatives[alternatives.length - 1];
    }
    records.forEach((r => r.item.style.display = ""));
    page.querySelectorAll("[data-case-native-nav]").forEach((a => {
      const dest = a.dataset.caseDirection === "prev" ? s.prev : s.next;
      if (dest) {
        a.href = dest.link.href;
        a.setAttribute("aria-label", (a.dataset.caseDirection === "prev" ? "Previous project: " : "Next project: ") + dest.link.querySelector(".case_index_title").textContent.trim());
      }
    }));
    s.context = gsap.context((() => modules.forEach((fn => fn(s)))), page);
    api.lenis()?.resize();
    ScrollTrigger.refresh();
    let measuredHeight = page.offsetHeight, forceRefresh = false;
    s.refreshLayout = (force = false) => {
      forceRefresh ||= force;
      if (s.layoutFrame) return;
      s.layoutFrame = requestAnimationFrame(() => {
        s.layoutFrame = 0;
        if (!page.isConnected || s.busy || s.resizingHero || document.documentElement.hasAttribute("data-transitioning")) return;
        const height = page.offsetHeight;
        if (!forceRefresh && measuredHeight === height) return;
        measuredHeight = height;
        forceRefresh = false;
        api.lenis()?.resize();
        ScrollTrigger.refresh();
      });
    };
    // Metadata and CMS media can settle after the outgoing Barba container is gone.
    s.observer = new ResizeObserver(() => s.refreshLayout());
    s.observer.observe(page);
  }
  api.init = init;
  api.dispose = dispose;
  function boot() {
    if (!window.gsap || !window.ScrollTrigger || !window.barba) return;
    gsap.registerPlugin(ScrollTrigger, Flip);
    init(document.querySelector("[data-case-page]"));
    barba.hooks.afterOnce((d => {if(!states.has(d.next.container))init(d.next.container);}));
    barba.hooks.beforeEnter(d => {
      if (!['back','forward','popstate'].includes(d.trigger)) return;
      d.next.container.dataset.historyArrival = '';
      const grid=d.next.container.querySelector('.case_index_grid');
      if (!grid) return;
      const items=Array.from(grid.children);
      const index=items.findIndex(item=>item.querySelector('a')?.pathname===d.next.url.path);
      if (index >= 0) grid.append(...items.slice(index+1),...items.slice(0,index+1));
    });
    barba.hooks.afterEnter((d => init(d.next.container)));
    barba.hooks.after(d => {
      dispose(d.current.container);
      states.get(d.next.container)?.refreshLayout(true);
    });
    let width = innerWidth, timer;
    window.addEventListener("resize", (() => {
      clearTimeout(timer);
      timer = setTimeout((() => {
        if (width !== innerWidth && !document.documentElement.hasAttribute("data-transitioning")) {
          width = innerWidth;
          init(document.querySelector("[data-case-page]"));
        }
      }), SETTINGS.resizeDebounceMs);
    }));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, {
    once: true
  }); else setTimeout(boot, 0);
})();
