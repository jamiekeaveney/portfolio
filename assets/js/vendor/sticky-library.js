(() => {




  const EXPO = 1 - 2 ** -10
   ;
  const eases = {
    power1: t => 1 - (1 - t) ** 2,
    power2: t => 1 - (1 - t) ** 3,
    power3: t => 1 - (1 - t) ** 4,
    expo: t => (1 - 2 ** (-10 * t)) / EXPO
  }
   ;
  const SLOPES = {
    power1: 2,
    power2: 3,
    power3: 4,
    expo: 10 * Math.LN2 / EXPO
  }

;
  const slope = E => {
    const d = h => (E(h) - E(0)) / h;
    return 2 * d(5e-5) - d(1e-4);
  }

;
  const curve = ({travel: travel, span: span, ease: ease = "power2", lead: lead = Infinity}) => {
    const E = typeof ease === "function" ? ease : eases[ease];
    const m = typeof ease === "function" ? slope(ease) : SLOPES[ease];
    const rounds = m > 1;
    let land = rounds ? Math.min(span / m, Math.max(0, lead)) : 0;
    let lift = rounds ? span / m : 0

;
    const past = rounds ? m - 1 : 0;
    const need = past * (land + lift);
    if (need > travel) {
      land *= travel / need;
      lift *= travel / need;
    }
    const into = [ -land, past * land ];
    const outof = [ travel - past * lift, travel + lift ];
    const bump = t => Math.min(m * t, 1) - E(t);
    const at = x => {
      if (x > into[0] && x < into[1]) return land * bump((x - into[0]) / (into[1] - into[0]));
      if (x > outof[0] && x < outof[1]) return -lift * bump((outof[1] - x) / (outof[1] - outof[0]));
      return 0;
    };
    return {
      travel: travel,
      into: into,
      outof: outof,
      at: at,
      clamp: x => Math.min(Math.max(x, 0), travel) + at(x)
    };
  }
   ;
  const ViewTimeline = typeof window === "undefined" ? undefined : window.ViewTimeline
   ;
  const supported = !!ViewTimeline && CSS.supports("(animation-timeline: view()) and (animation-range: entry)")

;
  const POINTER = "(hover: hover) and (pointer: fine)"
   ;
  const SAMPLES = 48

;
  const keyframes = ({into: into, outof: outof, travel: travel, at: at}) => {
    const [a, b] = [ into[0], outof[1] ];
    const xs = new Set([ a, 0, into[1], outof[0], travel, b ]);
    for (const [from, to] of [ into, outof ]) {
      for (let i = 1; i < SAMPLES; i++) xs.add(from + (to - from) * i / SAMPLES);
    }
    return [ ...xs ].filter((x => x >= a && x <= b)).sort(((u, v) => u - v)).map((x => ({
      offset: (x - a) / (b - a),
      translate: `0 ${at(x)}px`
    })));
  };
  const raf = fn => {
    let id = requestAnimationFrame((function loop() {
      id = requestAnimationFrame(loop);
      fn();
    }));
    return () => cancelAnimationFrame(id)

;
  };
  const scrolls = from => {
    const root = document.documentElement;
    for (let a = from; a && a !== root; a = a.parentElement) {
      if (a === document.body && getComputedStyle(root).overflowY === "visible") continue;
      const overflow = getComputedStyle(a).overflowY;
      if (overflow !== "visible" && overflow !== "clip") return true;
    }
    return false;
  }

;
  const one = (el, {distance: distance = .4, ease: ease = "power2", media: media = POINTER, engine: engine = "auto", ticker: ticker = raf} = {}) => {
    const parent = el.parentElement;
    if (!parent) throw new Error("sticky: the element has no parent to stick within");
    const gate = matchMedia(media);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const timeline = engine !== "main" && supported && ViewTimeline ? new ViewTimeline({
      subject: parent,
      axis: "block"
    }) : null;
    let c = null;
    let engage = 0;
    let anim = null;
    let untick = null;
    let frozen = false

;
    let built = null;
    const stop = () => {
      anim?.cancel();
      anim = null;
      untick?.();
      untick = null;
      built = null;
      el.style.translate = "";
    }

;
    const offset = () => parseFloat(getComputedStyle(el).translate.split(" ")[1] ?? "") || 0

;
    const measure = shift => {
      const s = getComputedStyle(el);
      const top = parseFloat(s.top);
      if (s.position !== "sticky" || !Number.isFinite(top) || scrolls(parent)) return null;
      const position = el.style.position;
      el.style.position = "static";
      const r = el.getBoundingClientRect();
      const p = parent.getBoundingClientRect();
      el.style.position = position;
      const ps = getComputedStyle(parent);
      const floor = p.bottom - parseFloat(ps.borderBottomWidth) - parseFloat(ps.paddingBottom)

;
      const flow = {
        top: r.top - shift,
        bottom: r.bottom - shift
      };
      const engage = flow.top - p.top - top;
      const travel = Math.max(0, floor - flow.bottom - parseFloat(s.marginBottom))
       ;
      const span = distance * document.documentElement.clientHeight;
      const lead = scrollY + flow.top - top;
      return {
        engage: engage,
        span: span,
        curve: curve({
          travel: travel,
          span: span,
          ease: ease,
          lead: lead
        }),
        from: [ engage, travel, span, lead ]
      };
    }

;
    const refresh = () => {
      if (frozen) return;
      const running = !!(anim || untick);
      const runs = gate.matches && !reduced.matches

;
      if (!runs || !running) stop()

;
      const next = runs ? measure(running ? offset() : 0) : null;
      if (next && built && next.from.every(((v, i) => Math.abs(v - (built?.[i] ?? NaN)) < .01))) return;
      stop();
      c = next?.curve ?? null;
      if (!next) return;
      engage = next.engage;
      const {into: into, outof: outof} = next.curve;
      const at = x => el.closest("[data-scroll-next-wrap]") && x >= next.curve.into[1] ? 0 : next.curve.at(x);
      if (into[1] - into[0] + (outof[1] - outof[0]) <= 0) return;
      built = next.from;
      if (timeline) {
        const options = {
          timeline: timeline,


          rangeStart: `exit-crossing ${engage + into[0]}px`,
          rangeEnd: `exit-crossing ${engage + outof[1]}px`,
          fill: "none"
        };
        anim = el.animate(keyframes(next.curve), options);
        return;
      }
      let last = 0;
      const tick = () => {
        const y = at(-parent.getBoundingClientRect().top - engage);
        if (y === last) return;
        last = y;
        el.style.translate = y ? `0 ${y}px` : "";
      }

;
      let off = ticker(tick);
      const near = new IntersectionObserver((entries => {
        if (entries[entries.length - 1]?.isIntersecting) off ??= ticker(tick); else {
          off?.();
          off = null;
        }
      }), {
        rootMargin: `${Math.ceil(next.span)}px 0px`
      });
      near.observe(parent);
      tick();
      untick = () => {
        near.disconnect();
        off?.();
        off = null;
      };
    };
    const freeze = () => {
      if (frozen) return;
      frozen = true

;
      if (anim) {
        try {
          anim.commitStyles();
        } catch {}
        anim.cancel();
        anim = null;
      }
      untick?.();
      untick = null;
    }

;
    const ro = new ResizeObserver((() => refresh()));
    ro.observe(el);
    ro.observe(parent);
    addEventListener("resize", refresh);
    gate.addEventListener("change", refresh);
    reduced.addEventListener("change", refresh)

;
    if (document.readyState !== "complete") addEventListener("load", refresh, {
      once: true
    });
    refresh();
    return {
      get curve() {
        return c;
      },
      get engine() {
        return anim ? "compositor" : untick ? "main" : null;
      },
      refresh: refresh,
      freeze: freeze,
      destroy() {
        ro.disconnect();
        removeEventListener("load", refresh);
        removeEventListener("resize", refresh);
        gate.removeEventListener("change", refresh);
        reduced.removeEventListener("change", refresh)
         ;
        if (frozen) return;
        stop();
      }
    };
  }

;
  const stickySelectors = sheets => {
    const selectors = [];
    let unread = 0;
    const walk = rules => {
      for (const rule of rules) {
        if (rule.selectorText && rule.style?.position === "sticky") selectors.push(rule.selectorText);
        if (rule.cssRules) walk(rule.cssRules);
        if (rule.styleSheet) open(rule.styleSheet);
      }
    };
    const open = sheet => {
      try {
        walk(sheet.cssRules);
      } catch {
        unread++;
      }
    };
    for (const sheet of sheets) open(sheet);
    return {
      selectors: selectors,
      unread: unread
    };
  }

;
  const findSticky = (root = document) => {
    const {selectors: selectors, unread: unread} = stickySelectors([ ...root.styleSheets, ...root.adoptedStyleSheets ]);
    const found = new Set

;
    for (const selector of [ ...selectors, '[style*="sticky"]' ]) {
      try {
        for (const el of root.querySelectorAll(selector)) found.add(el);
      } catch {}
    }

    if (unread) {
      for (const el of root.querySelectorAll("*")) {
        if (getComputedStyle(el).position === "sticky") found.add(el);
      }
    }
    return [ ...found ];
  }

;
  const own = (el, options) => {
    const {stickyEase: ease, stickyDistance: stickyDistance} = el.dataset;
    if (ease === "off") return null;
    const distance = Number(stickyDistance);
    return {
      ...options,
      ...ease && Object.hasOwn(eases, ease) ? {
        ease: ease
      } : null,
      ...stickyDistance && Number.isFinite(distance) ? {
        distance: distance
      } : null
    };
  }

;
  function all(first, second = {}) {
    const selector = typeof first === "string" ? first : null;
    const options = (typeof first === "string" ? second : first) ?? {};
    const sticks = new Map;
    let frozen = false;
    const scan = () => {
      if (frozen) return;
      for (const [el, stick] of sticks) {
        if (el.isConnected) continue;
        stick.destroy();
        sticks.delete(el);
      }
      const found = selector ? document.querySelectorAll(selector) : findSticky();
      for (const el of found) {
        if (sticks.has(el) || !el.parentElement) continue;
        const mine = own(el, options);
        if (mine) sticks.set(el, one(el, mine));
      }
    };
    scan()

;
    const loaded = () => scan();
    if (document.readyState !== "complete") addEventListener("load", loaded, {
      once: true
    });
    return {
      sticks: sticks,
      scan: scan,
      refresh: () => sticks.forEach((stick => stick.refresh())),
      freeze() {
        frozen = true;
        sticks.forEach((stick => stick.freeze()));
      },
      destroy() {
        removeEventListener("load", loaded);
        sticks.forEach((stick => stick.destroy()));
        sticks.clear();
      }
    };
  }

  const sticky = Object.assign(one, {
    all: all
  });
  window.JKStickyLibrary = {
    sticky: sticky,
    eases: eases,
    findSticky: findSticky,
    curve: curve
  };
})();
