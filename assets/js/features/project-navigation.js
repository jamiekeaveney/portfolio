(function() {
  const chevron = direction => '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + (direction === "prev" ? "M10 3 5 8l5 5" : "m6 3 5 5-5 5") + '" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  let projectOrder;
  function order() {
    return projectOrder || (projectOrder = fetch("/projects").then((r => r.text())).then((html => {
      const d = (new DOMParser).parseFromString(html, "text/html");
      return [ ...new Set([ ...d.querySelectorAll("[data-work-item] a[href]") ].map((a => a.getAttribute("href")))) ];
    })).catch((() => [])));
  }
  const flights=new WeakMap();
  function bindTitle(page, title, slash) {
    const hero = page.querySelector('.project_hero_title');
    if (!hero) return;
    const desktop = matchMedia('(min-width:62rem)');
    const label = document.createElement('span');
    label.className = 'case_title_line';
    label.textContent = title.textContent;
    title.replaceChildren(label);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let compact = document.querySelector(".nav_wrap")?.dataset.navCompact === "true";
    let moving = [];
    function render(motion) {
      const tucked = desktop.matches && compact;
      page.toggleAttribute('data-title-compact', tucked);
      gsap.killTweensOf(moving, 'yPercent');
      const lines = [...hero.querySelectorAll('.case_title_line')];
      moving = [...lines,label];
      function slide(targets, yPercent, stagger = 0) {
        if (!targets.length) return;
        if (motion) gsap.to(targets,{yPercent,duration:Math.max(0, motion.duration - stagger * (targets.length - 1)),stagger,ease:motion.ease,overwrite:'auto'});
        else gsap.set(targets,{yPercent});
      }
      const offset = motion && lines.length > 1 ? window.JKReveals.lineStagger : 0;
      slide(lines,tucked ? -145 : 0, offset);
      slide([label],tucked || !desktop.matches ? 0 : 100);
      gsap.to(slash,{opacity:tucked || !desktop.matches ? .4 : 0,duration:motion ? .3 : 0,overwrite:'auto'});
    }
    function followHeader({detail}) {
      if (compact === detail.compact) return;
      compact = detail.compact;
      render(detail.duration && !reduced.matches && !document.documentElement.hasAttribute('data-transitioning') ? detail : null);
    }
    const resize = () => render(false);
    render(false);
    document.addEventListener('jk:nav-layout', followHeader);
    desktop.addEventListener('change',resize);
    reduced.addEventListener('change',resize);
    flights.set(page,() => {
      gsap.killTweensOf([...moving,slash]);
      document.removeEventListener('jk:nav-layout',followHeader);
      desktop.removeEventListener('change',resize);
      reduced.removeEventListener('change',resize);
    });
  }
  function mount(page = document.querySelector('[data-barba="container"]')) {
    if (!page) return;
    const nav = page.querySelector("[data-case-nav]");
    if (nav && !nav.hasAttribute("data-jk-nav")) {
      nav.dataset.jkNav = "";
      const row = nav.querySelector(".case_nav_row"), prev = row.querySelector('[data-case-direction="prev"]'), next = row.querySelector('[data-case-direction="next"]');
      const context = document.createElement("div");
      context.className = "case_nav_context";
      const back = document.createElement("a");
      let origin;
      try {
        origin = JSON.parse(sessionStorage.getItem("jk-project-origin"));
      } catch (_) {}
      const labels = {
        "/": "Home",
        "/about": "About",
        "/approach": "Approach",
        "/projects": "All projects"
      };
      const path = Object.hasOwn(labels, origin?.path) ? origin.path : "/projects";
      back.href = path;
      back.className = "case_nav_back";
      back.innerHTML = chevron("prev") + "<span>" + labels[path] + "</span>";
      const slash = document.createElement("span");
      slash.textContent = "/";
      slash.className = "case_nav_separator";
      const title = document.createElement("span");
      title.className = "case_nav_current";
      title.textContent = page.querySelector("h1")?.textContent || "";
      context.append(back, slash, title);
      const controls = document.createElement("div");
      controls.className = "case_nav_controls";
      const count = document.createElement("span");
      count.className = "case_nav_count";
      prev.innerHTML = chevron("prev");
      next.innerHTML = chevron("next");
      controls.append(count, prev, next);
      row.append(context, controls);
      bindTitle(page,title,slash);


      const fade = new MutationObserver(syncFade);
      function syncFade() {
        const alpha = nav.style.opacity || "1";
        if (nav.style.getPropertyValue("--case-nav-alpha") !== alpha)
          nav.style.setProperty("--case-nav-alpha",alpha);
      }
      syncFade();
      fade.observe(nav,{attributes:true,attributeFilter:["style"]});
      const cleanupTitle = flights.get(page);
      flights.set(page,()=>{fade.disconnect();cleanupTitle?.();});

      order().then((paths => {
        const idx = paths.indexOf(location.pathname);
        if (idx >= 0) {
          const current = document.createElement("span"), divider = document.createElement("span"), total = document.createElement("span");
          current.className = total.className = "case_nav_number";
          divider.className = "case_nav_count_divider";
          current.textContent = String(idx + 1).padStart(2, "0");
          divider.textContent = "/";
          total.textContent = String(paths.length).padStart(2, "0");
          count.replaceChildren(current, divider, total);
        }
      }));
    }
  }
  function boot() {
    mount();
    if (window.barba) {
      barba.hooks.beforeLeave(d=>flights.get(d.current.container)?.());
      barba.hooks.beforeEnter((d => mount(d.next.container)));
      barba.hooks.afterEnter((d => mount(d.next.container)));
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, {
    once: true
  }); else boot();
})();
