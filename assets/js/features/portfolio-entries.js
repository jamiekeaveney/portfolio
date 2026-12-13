(() => {
  // The outer link owns routing and the accessible name; reuse the site's label mask.
  function mountAction(center) {
    if (
      !center ||
      center.querySelector(":scope > .list_action") ||
      !center.querySelector("[data-work-list-media]")
    )
      return;
    const view = document.createElement("span");
    view.className = "button_wrap list_action";
    view.dataset.wfButtonStyle = "list-preview";
    view.setAttribute("aria-hidden", "true");
    view.innerHTML =
      '<span class="button_text_mask"><span class="button_text">View project</span><span class="button_text is-alternate-text" aria-hidden="true">View project</span></span>';
    center.append(view);
  }
  document.querySelectorAll(".work_list_center").forEach(mountAction);

  const titles = ["Visual Intelligence", "Motion Studies"];
  const names = ["xAI", "SpaceX"];
  const paths = [
    "M6.469 8.776L16.512 23h-4.464L2.005 8.776H6.47zm-.004 7.9l2.233 3.164L6.467 23H2l4.465-6.324zM22 2.582V23h-3.659V7.764L22 2.582zM22 1l-9.952 14.095-2.233-3.163L17.533 1H22z",
    "M37.5 30.5H10.9v-6.6h34.3c-.9-2.8-3.8-5.4-8.9-5.4H11.4c-5.7 0-9 2.1-9 6.7v4.9c0 4 3.4 6.3 8.4 6.3h26.9v7H1.5c.9 3.8 3.8 5.8 9 5.8h27.1c5.7 0 8.5-2.2 8.5-6.9v-4.9c0-4.3-3.3-6.6-8.6-6.9z M91.8 18.6H59v30.7h9.3V37.5h24.2c6.7 0 10.4-2.3 10.4-7.7v-3.4c-.1-5-4.3-7.8-11.1-7.8zm3 9.8c0 2.2-.4 3.4-4 3.4H68.3l.1-8h22c4 0 4.5 1.2 4.5 3.3v1.3z M129.9,17.3 124.3,24.2 133.8,37.3 114,37.3 109.1,42.5 137.7,42.5 142.6,49.3 153.6,49.3Z M171.4 23.9h34.8c-.9-3.6-4.4-5.4-9.4-5.4h-26c-4.5 0-8.8 1.8-8.8 6.7v17.2c0 4.9 4.3 6.7 8.8 6.7h26.3c6 0 8.1-1.7 9.1-5.8h-34.8V23.9z M228.3,43.5 228.3,34.1 247,34.1 247,28.9 218.9,28.9 218.9,49.3 260.4,49.3 260.4,43.5Z M219.9 18.6h41.9V24h-41.9Z M287.6 18.6H273l17.2 12.6c2.5-1.7 5.4-3.5 8-5l-10.6-7.6zm21.2 15.7c-2.5 1.7-5 3.6-7.4 5.4l13 9.5h14.7l-20.3-14.9z M399 .7c-80 4.6-117 38.8-125.3 46.9l-1.7 1.6h14.8C326.8 9.1 384.3 2 399 .7z",
  ];
  const logos = {};
  function remember(page) {
    for (const el of page.querySelectorAll(".marquee_logo[aria-label] svg")) {
      const name = el.closest(".marquee_logo").getAttribute("aria-label");
      if (logos[name]) continue;
      const clean = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg",
      );
      clean.setAttribute("viewBox", el.getAttribute("viewBox"));
      for (const path of el.querySelectorAll("path")) {
        const p = document.createElementNS(clean.namespaceURI, "path");
        p.setAttribute("d", path.getAttribute("d"));
        clean.append(p);
      }
      logos[name] = clean.outerHTML;
    }
  }
  let loadingMarks;
  function getMarks() {
    if (logos.Disney || loadingMarks) return;
    loadingMarks = fetch("/", { priority: "low" })
      .then((r) => r.text())
      .then((s) => remember(new DOMParser().parseFromString(s, "text/html")))
      .catch(() => {
        loadingMarks = null;
      });
  }
  names.forEach(
    (name, i) =>
      (logos[name] =
        '<svg aria-hidden="true" fill="currentColor" class="marquee_logo_glyph" viewBox="' +
        (i ? "0 0 400 50" : "0 0 24 24") +
        '"><path fill-rule="evenodd" d="' +
        paths[i] +
        '"/></svg>'),
  );
  const lock =
    '<span class="seal"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M7 10V7a5 5 0 0 1 10 0v3M5 10h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1ZM12 14v3"/></svg></span>';
  function plate(name) {
    const panel = document.createElement("span"),
      conf = names.includes(name);
    panel.className = "private_panel" + (conf ? " is-locked" : "");
    panel.dataset.mark = name;
    panel.setAttribute("aria-hidden", "true");
    const key =
      { "BBC Production Music": "BBC", "ODEON Cinemas": "ODEON" }[name] || name;
    panel.innerHTML =
      '<span class="brand_art">' +
      (logos[key] || "") +
      "</span>" +
      (conf ? lock : "");
    if (!logos[key]) panel.firstChild.textContent = name;
    return panel;
  }
  function credits(page) {
    const group = page.querySelector(".clients_list");
    if (!group) return;
    const existing = [...group.querySelectorAll(".clients_name")].find(
      (x) => x.textContent.trim() === "SpaceXAI / xAI",
    );
    if (existing) {
      existing.textContent = "xAI";
      const row = existing.closest(".w-dyn-item"),
        other = row.cloneNode(true);
      other.querySelector(".clients_name").textContent = "SpaceX";
      row.after(other);
    }
    for (const a of group.querySelectorAll("a.clients_credit")) {
      if (
        a.querySelector("[data-client-project-slug]")?.textContent.trim() ||
        a.querySelector("[data-client-video-url]")?.textContent.trim() ||
        a.querySelector("[data-client-poster]")?.getAttribute("src")
      )
        continue;
      const name = a.querySelector(".clients_name").textContent.trim();
      const el = document.createElement("span");
      el.className = "clients_credit";
      el.dataset.still = name;
      el.tabIndex = 0;
      if (names.includes(name)) {
        el.dataset.private = "";
        el.setAttribute("aria-label", name + ", work under NDA");
      }
      const label = document.createElement("span");
      label.className = "clients_name";
      label.textContent = name;
      el.append(label);
      a.replaceWith(el);
    }
  }
  let floater;
  function hide() {
    floater?.remove();
    floater = null;
  }
  function follow(e) {
    const el = e.target.closest?.("[data-still]");
    if (!el || !matchMedia("(hover:hover) and (min-width:768px)").matches)
      return;
    const r = el.getBoundingClientRect();
    const x = e.clientX || r.right,
      y = e.clientY || r.top;
    if (!floater || floater.dataset.key !== el.dataset.still) {
      hide();
      floater = document.createElement("div");
      floater.className = "still_follow";
      floater.dataset.key = el.dataset.still;
      floater.append(plate(el.dataset.still));
      document.body.append(floater);
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        floater.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    }
    floater.style.transform =
      "translate3d(" +
      Math.min(innerWidth - floater.offsetWidth - 16, x + 24) +
      "px," +
      Math.min(innerHeight - floater.offsetHeight - 16, y + 18) +
      "px,0)";
  }
  for (const type of ["pointerover", "pointermove", "focusin"])
    document.addEventListener(type, follow, { passive: true });
  for (const type of ["pointerout", "focusout"])
    document.addEventListener(type, (e) => {
      if (floater && !e.relatedTarget?.closest?.("[data-still]")) hide();
    });
  function addProjects(page) {
    const track = page.querySelector("[data-work-track]"),
      sample = track?.querySelector("[data-work-item]");
    if (!sample || track.querySelector("[data-private-card]")) return;
    const count = track.children.length;
    for (const [i, name] of names.entries()) {
      const at = Math.round(((i + 1) * count) / 3) + i;
      const item = sample.cloneNode(true),
        a = item.querySelector("a");
      item.dataset.privateCard = name;
      a.setAttribute("href", "#nda-" + i);
      a.dataset.barbaPrevent = "all";
      a.setAttribute("aria-disabled", "true");
      a.setAttribute("aria-label", name + ", private work under NDA");
      item.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
      item.querySelector("[data-work-name]").textContent = titles[i];
      item.querySelector("[data-work-client]").textContent = name;
      item.querySelectorAll("img").forEach((img) => {
        for (const k of ["sizes", "srcset", "fetchpriority"])
          img.removeAttribute(k);
        img.alt = "";
        img.src =
          "data:image/svg+xml," +
          encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 250"><path fill="' +
              (document.documentElement.dataset.themeStatus === "light"
                ? "#141618"
                : "#e8ebed") +
              '" d="M0 0H400V250H0Z"/></svg>',
          );
      });
      item
        .querySelectorAll("video,.project_card_action")
        .forEach((x) => x.remove());
      item.querySelector(".project_card_visual").append(plate(name));
      track.insertBefore(item, track.children[at] || null);
      for (const rows of page.querySelectorAll(
        "[data-work-list-track] .w-dyn-items",
      )) {
        const row = rows.firstElementChild.cloneNode(true);
        row.querySelector("[data-work-name]").textContent = titles[i];
        row.querySelector("[data-work-client]").textContent = name;
        rows.insertBefore(row, rows.children[at] || null);
      }
    }
  }
  function panels(center) {
    mountAction(center);
    for (const m of center.querySelectorAll("[data-work-list-media]")) {
      const a = center
        .closest(".projects_wrap")
        .querySelector(
          "[data-work-track] [data-work-item]:not([data-work-clone])[data-private-card]",
        );
      if (!a) continue;
      const id = m.getAttribute("data-work-list-media");
      const name = center
        .closest(".projects_wrap")
        .querySelectorAll(
          "[data-work-track] [data-work-item]:not([data-work-clone])",
        )[id]?.dataset.privateCard;
      if (!name || m.querySelector(".private_panel")) continue;
      m.querySelectorAll("video,.project_card_action").forEach((x) =>
        x.remove(),
      );
      m.querySelector(".project_card_visual")?.append(plate(name));
    }
  }
  document.addEventListener(
    "click",
    (e) => {
      if (e.target.closest('a[href^="#nda-"]')) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );

  function mount(page) {
    if (!page || page.hasAttribute("data-jk-mounted")) return;
    page.setAttribute("data-jk-mounted", "");
    for (const row of page.querySelectorAll(
      ".marquee_collection.is-logo-row:not([data-marquee-clone])",
    )) {
      for (const name of names) {
        if (
          [...row.children].some((el) => el.getAttribute("aria-label") === name)
        )
          continue;
        const el = document.createElement("div");
        el.className = "marquee_logo";
        el.dataset.mark = name;
        el.setAttribute("aria-label", name);
        el.setAttribute("role", "img");
        el.innerHTML =
          '<span class="marquee_logo_graphic">' + logos[name] + "</span>";
        row.append(el);
      }
      const order = [
        "Disney+",
        "Universal",
        "xAI",
        "Paramount+",
        "ODEON",
        "Marvel",
        "Disney",
        "Ford",
        "BBC",
        "SpaceX",
        "Altitude",
        "Pixar",
        "Sony",
      ];
      const slots = new Map(
        [...row.children].map((el) => [el.getAttribute("aria-label"), el]),
      );
      for (const key of order) if (slots.has(key)) row.append(slots.get(key));
    }
    remember(page);
    credits(page);
    addProjects(page);
    const clients = page.querySelector(".clients_list");
    if (clients && !logos.Disney) {
      const near = new IntersectionObserver(
        (events) => {
          if (events.some((e) => e.isIntersecting)) {
            near.disconnect();
            getMarks();
          }
        },
        { rootMargin: "750px" },
      );
      near.observe(clients);
    }
    const center = page.querySelector("[data-work-list-center]");
    if (center) {
      const sync = () => {
        if (center.getAttribute("href")?.startsWith("#nda-"))
          center.setAttribute("aria-disabled", "true");
        else center.removeAttribute("aria-disabled");
      };
      new MutationObserver((records) => {
        if (records.some((r) => r.type === "childList")) panels(center);
        sync();
      }).observe(center, {
        childList: true,
        attributes: true,
        attributeFilter: ["href"],
      });
      panels(center);
      sync();
    }
    for (const counter of document.querySelectorAll(
      '[data-count-display="projects"]',
    )) {
      if (counter.hasAttribute("data-private-count")) continue;
      counter.dataset.privateCount = "";
      const update = () => {
        if (counter.textContent === counter.dataset.lastCount) return;
        const n = Number(counter.textContent.replace(/\D/g, ""));
        if (!n) return;
        counter.dataset.lastCount = "(" + (n + names.length) + ")";
        counter.textContent = counter.dataset.lastCount;
      };
      new MutationObserver(update).observe(counter, { childList: true });
      update();
    }
  }
  mount(document.querySelector('[data-barba="container"]'));
  window.barba?.hooks.before(({ next }) => {
    hide();
    mount(next.container);
  });
})();
