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
    let compact = document.querySelector('.nav_wrap')?.dataset.navCompact === 'true';
    const label = document.createElement('span');
    label.textContent = title.textContent;
    title.replaceChildren(label);
    label.style.display = 'block';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function render(duration = 0, ease = 'expo.out') {
      const narrow = !desktop.matches;
      const options = {duration, ease, overwrite:'auto'};
      gsap.to(hero, {...options, yPercent:compact && !narrow ? -110 : 0});
      gsap.to(label, {...options, yPercent:compact || narrow ? 0 : 110});
      gsap.to(slash, {...options, opacity:compact || narrow ? .4 : 0});
    }
    function change({detail}) {
      compact = detail.compact;
      const instant = reduced.matches || document.documentElement.hasAttribute('data-transitioning');
      render(instant ? 0 : detail.duration, detail.ease);
    }
    const resize = () => render();
    render();
    desktop.addEventListener('change',resize);
    reduced.addEventListener('change',resize);
    document.addEventListener('jk:nav-layout',change);
    flights.set(page,() => {
      gsap.killTweensOf([hero,label,slash]);
      desktop.removeEventListener('change',resize);
      reduced.removeEventListener('change',resize);
      document.removeEventListener('jk:nav-layout',change);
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
