(() => {
  if (window.__jkLiveFilm) return;
  window.__jkLiveFilm = true;
  const films = ".media_preview video,.client_preview_visual video",
    active = '.work_list_media[data-work-state="active"]';

  // Keep the outgoing controls at their old coordinates until fully transparent.
  document.addEventListener(
    "click",
    (e) => {
      const button = e.target.closest("[data-work-view]"),
        root = button?.closest(".projects_wrap");
      if (
        !root ||
        root.hasAttribute("data-work-switching") ||
        matchMedia("(prefers-reduced-motion:reduce)").matches
      )
        return;
      const from = root.dataset.workMode,
        to = button.dataset.workView;
      if (from === to) return;
      const track = root.querySelector('[data-work-list-track="left"]');
      if (!track) return;
      const watcher = new MutationObserver(() => {
        watcher.disconnect();
        if (!root.hasAttribute("data-work-switching")) return;
        root.dataset.controlPosition = from;
        const start = performance.now();
        function tick() {
          if (!root.isConnected || !root.hasAttribute("data-work-switching")) {
            delete root.dataset.controlPosition;
            root.style.removeProperty("--mode-nav-alpha");
            root.style.removeProperty("--mode-cta-alpha");
            return;
          }
          const t = (performance.now() - start) / 1000;
          const alpha = Number(getComputedStyle(track).opacity);
          const fade = (x) =>
            0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
          const list = to === "list";
          const incoming = list ? alpha > 0 : alpha < 0.001;
          if (incoming || t > 0.5) root.dataset.controlPosition = to;
          const isList = root.dataset.controlPosition === "list";
          const nav = isList
            ? alpha
            : list
              ? 1 - fade(t / 0.38)
              : fade((t - 0.5) / 0.5);
          root.style.setProperty("--mode-nav-alpha", nav);
          root.style.setProperty("--mode-cta-alpha", alpha);
          requestAnimationFrame(tick);
        }
        tick();
      });
      watcher.observe(root, {
        attributes: true,
        attributeFilter: ["data-work-switching"],
      });
      requestAnimationFrame(() => watcher.disconnect());
    },
    true,
  );

  // Arm the upcoming project without starting offscreen playback.
  const warm = new IntersectionObserver(
    (rows) => {
      for (const row of rows) {
        const v = row.target;
        if (!row.isIntersecting) continue;
        warm.unobserve(v);
        if (
          !v.isConnected ||
          navigator.connection?.saveData ||
          matchMedia("(prefers-reduced-motion:reduce)").matches
        )
          continue;
        const slug = v.dataset.mediaProject;
        if (
          !v.getAttribute("src") &&
          slug &&
          [
            "28-years-later",
            "sonic-the-hedgehog-3",
            "ford-x-universal",
          ].includes(slug)
        ) {
          v.preload = v.closest("[data-case-suggested]") ? "auto" : "metadata";
          v.src =
            "https://jamie-keaveney-portfolio-videos.b-cdn.net/projects/" +
            slug +
            "/" +
            slug +
            "-01.mp4";
        }
      }
    },
    { rootMargin: "150px" },
  );
  const armed = new WeakSet();
  function arm(root) {
    root
      .querySelectorAll(".case_index_card .media_preview video")
      .forEach((v) => {
        if (!armed.has(v)) {
          armed.add(v);
          warm.observe(v);
        }
      });
  }
  let click, flight;

  // Browser history has no clicked anchor. Supply the visible origin for the media transition only.
  function historyFilms() {
    if (!window.barba?.hooks) return;
    const restore = new WeakMap();
    barba.hooks.before((d) => {
      if (
        !["forward", "back", "popstate"].includes(d.trigger) ||
        !d.next.container?.matches("[data-case-page]") ||
        !matchMedia("(min-width:992px)").matches ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;
      const page = d.current.container;
      if (!page || page.matches("[data-case-page]")) return;
      const link = [
        ...page.querySelectorAll(".home_card_visual,.work_card_link"),
      ].find((a) => {
        const r = a.getBoundingClientRect();
        return (
          a.pathname === d.next.url.path &&
          r.width > 0 &&
          r.height > 0 &&
          r.left < innerWidth &&
          r.right > 0 &&
          r.top < innerHeight &&
          r.bottom > 0 &&
          !a.closest("[inert]")
        );
      });
      if (!link) return;
      const v = link.querySelector(films);
      if (!v || v.readyState < 2) return;
      click = v;
      restore.set(d, d.trigger);
      d.trigger = link;
    });
    barba.hooks.beforeLeave((d) => {
      if (restore.has(d)) {
        d.trigger = restore.get(d);
        restore.delete(d);
      }
    });
  }
  if (window.barba) historyFilms();
  else
    document.addEventListener(
      "load",
      function ready(e) {
        if (e.target.tagName === "SCRIPT" && window.barba) {
          document.removeEventListener("load", ready, true);
          historyFilms();
        }
      },
      true,
    );

  function prepare(root) {
    arm(root);
    root
      .querySelectorAll(".project_card_visual video[data-media-slug]")
      .forEach((v) => {
        if (
          ["sonic-the-hedgehog-3-03", "ford-x-universal-03"].includes(
            v.dataset.mediaSlug,
          )
        )
          v.dataset.mediaSlug = v.dataset.mediaSlug.replace(/03$/, "01");
      });
  }
  prepare(document);
  // On small screens reveal the supporting statement as a block, not individual words.
  function lightIntro(page) {
    if (matchMedia("(max-width:767px)").matches)
      page
        .querySelectorAll(
          '.home_intro_heading[data-reveal="scroll"][data-split="words"]',
        )
        .forEach((el) => {
          el.removeAttribute("data-split");
          el.dataset.revealEffect = "fade";
        });
  }
  document.addEventListener("DOMContentLoaded", () => lightIntro(document), {
    once: true,
  });
  document.addEventListener(
    "click",
    (e) => {
      const c = e.target.closest(
        ".work_list_center,.work_card_link,.home_card_wrap,.case_index_card,.clients_credit",
      );
      click = (
        c?.querySelector(active) ||
        c
          ?.closest(".clients_credits")
          ?.querySelector('[data-preview-position="current"]') ||
        c
      )?.querySelector(films);
    },
    true,
  );
  const play = (v) => {
    if (!document.hidden && v.paused) v.play().catch(() => {});
  };
  function move(v, el) {
    if (el.moveBefore && v.isConnected && el.isConnected)
      el.moveBefore(v, null);
    else el.append(v);
  }
  function start(stage, sourceVideo) {
    if (
      flight ||
      matchMedia("(prefers-reduced-motion:reduce)").matches ||
      navigator.connection?.saveData
    )
      return;
    const back = stage.matches(".case_return_media");
    const box = back ? stage : stage.querySelector("[data-next-media]");
    const host = back
      ? document.querySelector("[data-jk-return-hover]")
      : document.querySelector(
          "[data-media-handoff] .case_featured .case_media_wrap",
        );
    const end = (host?.querySelector(active) || host)?.querySelector(films);
    if (!box || !end) return;
    if (back && host.closest(".work_list_center")) {
      const root = host.closest(".projects_wrap");
      for (const track of root.querySelectorAll("[data-work-list-track]")) {
        const rows = [
          ...track.querySelectorAll('.work_list_row[style*="--work-emphasis"]'),
        ];
        if (rows.length > 2) {
          const center = host.getBoundingClientRect();
          for (const row of rows) {
            const r = row.getBoundingClientRect();
            if (
              Math.abs(r.y + r.height / 2 - center.y - center.height / 2) >=
              r.height - 0.25
            )
              row.style.removeProperty("--work-emphasis");
          }
        }
      }
    }
    const slug = end.dataset.mediaProject;
    const score = (x) => {
      const r = x.getBoundingClientRect();
      return (
        (Math.max(0, Math.min(innerHeight, r.bottom) - Math.max(0, r.top)) *
          Math.max(0, Math.min(innerWidth, r.right) - Math.max(0, r.left))) /
        (1 +
          Math.abs(
            (Math.max(0, r.top) +
              Math.min(innerHeight, r.bottom) -
              innerHeight) /
              2,
          ) /
            innerHeight)
      );
    };
    const reverse = back
      ? [...document.querySelectorAll(".case_media_wrap,.case_index_media")]
          .filter(
            (x) =>
              x.style.visibility === "hidden" &&
              x.style.opacity === "0" &&
              score(x) > 0,
          )
          .sort((a, b) => score(b) - score(a))[0]
      : null;
    const related = [
      ...document.querySelectorAll(".case_index_card .media_preview video"),
    ].find((v) => v.dataset.mediaProject === slug && score(v) > 0);
    const selected =
      click?.isConnected && (!slug || click.dataset.mediaProject === slug)
        ? click
        : null;
    const v =
      sourceVideo ||
      (back ? reverse?.querySelector(films) : related || selected);
    click = null;
    if (!v || v === end || (!v.isConnected && !sourceVideo) || !v.muted) return;
    if (
      !back &&
      v.dataset.mediaProject &&
      slug &&
      v.dataset.mediaProject !== slug
    )
      return;
    if (v.readyState < 2) {
      if (!back && end.getAttribute("src")) {
        const reveal = () => {
          if (!stage.isConnected || flight || !end.isConnected) return;
          const fresh = end.cloneNode(false);
          fresh.removeAttribute("src");
          fresh.removeAttribute("data-preview-frame");
          end.before(fresh);
          transfer(stage, box, end, fresh, back, host);
        };
        if (end.requestVideoFrameCallback)
          end.requestVideoFrameCallback(reveal);
        else if (end.readyState >= 2) reveal();
        else end.addEventListener("playing", reveal, { once: true });
      }
      return;
    }
    transfer(stage, box, v, end, back, host);
  }
  function transfer(stage, box, v, end, back, host) {
    const dest =
      end.closest(".case_media_wrap,.work_card_poster") || end.parentElement;
    flight = { stage, v, end, dest, back, host };
    end.pause();
    box.setAttribute("data-jk-film", "");
    v.setAttribute("data-live-flip", "");
    move(v, box);
    v.addEventListener("pause", resume);
    play(v);
  }
  function resume(e) {
    if (flight?.v === e.target && flight.stage.isConnected) play(e.target);
  }
  function finish() {
    const { v, end, dest, back, host } = flight;
    flight = null;
    v.removeEventListener("pause", resume);
    if (!end.isConnected) {
      v.pause();
      return;
    }
    end.pause();
    v.removeAttribute("data-live-flip");
    if (back) {
      const reset = () => host.removeAttribute("data-return-idle");
      host.setAttribute("data-return-idle", "");
      v.setAttribute("data-video-ignore", "");
      v.setAttribute("data-return-film", "");
      v.className = "";
      dest.append(v);
      play(v);
      const fade = v.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: host.matches(".work_list_center") ? 200 : 300,
        easing: host.matches(".work_list_center")
          ? "ease"
          : "cubic-bezier(.19,1,.22,1)",
        fill: "forwards",
      });
      const dispose = () => {
        v.pause();
        v.remove();
        if (!host.matches(":hover,:focus-visible,:has(:focus-visible)")) reset();
      };
      fade.finished.then(dispose, dispose);
      host.addEventListener("pointerleave", reset, { once: true });
      host.addEventListener("focusout", reset, { once: true });
      return;
    }
    v.className = end.className;
    if (end.dataset.mediaProject)
      v.dataset.mediaProject = end.dataset.mediaProject;
    if (end.dataset.mediaSlug) v.dataset.mediaSlug = end.dataset.mediaSlug;
    v.removeAttribute("style");
    v.dataset.videoMode =
      end.dataset.videoMode || (back ? "hover" : "viewport");
    v.setAttribute("data-preview-frame", "");
    dest.setAttribute("data-film-landed", "");
    dest.style.setProperty("--project-video-ready", "1");
    move(v, end.parentElement);
    end.remove();
    play(v);
  }
  window.JKFilm = {
    start,
    finish(stage) {
      if (flight?.stage === stage) finish();
    },
  };
  new MutationObserver((records) => {
    if (flight && !flight.stage.isConnected) finish();
    for (const r of records)
      for (const n of r.addedNodes) {
        if (n.nodeType !== 1) continue;
        if (n.matches('[data-barba="container"]')) lightIntro(n);
        if (
          n.childElementCount &&
          n.matches(
            '[data-barba="container"],.work_card_wrap,.work_list_media,.project_card_visual,.case_index_card,.work_card_link',
          )
        )
          prepare(n);
      }
  }).observe(document.body, { childList: true, subtree: true });
})();
