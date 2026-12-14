const initWorkSlider = (() => {

  const mq = window.matchMedia("(max-width: 61.9375rem)");
  let instance = null;
  function destroy() {
    if (instance) instance.teardown();
  }

  let transitioning = false;
  function onTransitionStart() {
    transitioning = true;
    if (instance) instance.freeze();
  }
  function onTransitionEnd() {
    transitioning = false;
    instance?.resume();
  }
  let hooksReady = false;
  function connectHooks() {
    if (hooksReady || !window.barba) return;
    hooksReady = true;
    barba.hooks.before(onTransitionStart);
    barba.hooks.afterEnter(onTransitionEnd);
    barba.hooks.afterOnce(onTransitionEnd);
    barba.hooks.after(onTransitionEnd);
    barba.hooks.afterLeave((d => {
      if (instance?.page === d.current.container) destroy();
    }));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", connectHooks, {
    once: true
  }); else connectHooks();
  function create(container) {
    var scope = container || document;
    var root = scope.querySelector(".projects_wrap");
    if (!root || !window.gsap) return;
    if (instance?.root === root) return window.JKWork;
    destroy();
    connectHooks();
    let frozen = transitioning || document.documentElement.hasAttribute("data-transitioning");
    let modeTween = null, modeGhost = null, modeContext = null;
    const visualLayers = el => el ? [ ...el.children ].filter((n => !n.matches(".work_card_meta"))) : [];
    var abort = new AbortController;
    var sig = {
      signal: abort.signal
    };
    const DRAG_THRESHOLD = 5;
    const DRAG_RATE = 9;
    const SNAP_DEBOUNCE = 145;
    var STORAGE_KEY = "work-view-mode";
    var $ = function(s, c) {
      return (c || root).querySelector(s);
    };
    var $$ = function(s, c) {
      return [].slice.call((c || root).querySelectorAll(s));
    };
    var clamp = gsap.utils.clamp;
    var pad = function(n) {
      return (n < 10 ? "0" : "") + n;
    };
    var setStatus = function(s) {
      if (root.dataset.workStatus !== s) root.setAttribute("data-work-status", s);
    };
    var isMobile = function() {
      return mq.matches;
    };

    var locked = function() {
      return frozen || transitioning || document.documentElement.hasAttribute("data-transitioning") || document.documentElement.style.overflow === "hidden";
    };
    var track = $("[data-work-track]");
    for (const poster of track?.querySelectorAll('.project_preview_poster[srcset]') || []) {
      poster.sizes = '(max-width: 61.9375rem) 198vw, calc(56.44vw - 3.38rem)';
    }
    const firstPoster=track?.querySelector(".work_card_image");
    if(firstPoster){firstPoster.fetchPriority="high";firstPoster.loading="eager"}
    var listEl = $("[data-work-list]");
    var listLeft = $('[data-work-list-track="left"]');
    var listRight = $('[data-work-list-track="right"]');
    var listCenter = $("[data-work-list-center]");
    var numLeft = $('[data-work-list-num="left"]');
    var numRight = $('[data-work-list-num="right"]');
    var viewBtns = $$("[data-work-view]");
    if (!track || !listEl || !listLeft || !listRight || !listCenter) return;

        numLeft ||= document.createElement("div");
    numRight ||= document.createElement("div");
    var originals = $$("[data-work-item]:not([data-work-clone])", track);
    var N = originals.length;
    if (!N) return;

    const galleryBuffer = 5;
    const listCopies = Math.min(4, Math.max(2, Math.ceil(12 / N)));


    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const currentNumber = $("[data-work-counter-current]");
    const totalNumber = $("[data-work-counter-total]");
    const numberValue = document.createElement("span");
    const numberReel = document.createElement("span");
    let paintedNumberStep;
    const galleryNumber = { position: 0 };
    function rollNumber(step) {
      if (!currentNumber) return;
      gsap.killTweensOf(galleryNumber);
      if (markedSlideStep === undefined || reducedMotion.matches || frozen || fading) {
        galleryNumber.position = step;
        drawNumber(step);
        return;
      }
      gsap.to(galleryNumber, {
        position: step,
        duration: 1,
        ease: "expo.out",
        onUpdate: () => drawNumber(galleryNumber.position)
      });
    }
    if (totalNumber) totalNumber.textContent = pad(N);
    if (currentNumber) {
      numberValue.className = "work_counter_value";
      numberValue.textContent = pad(1);
      numberReel.className = "work_counter_reel";
      numberReel.setAttribute("aria-hidden", "true");
      currentNumber.replaceChildren(numberValue, numberReel);
      drawNumber(0);
    }
    function drawNumber(position) {
      if (!currentNumber) return;
      if (reducedMotion.matches) position = Math.round(position);
      const step = Math.floor(position);
      if (step !== paintedNumberStep) {
        const index = ((step % N) + N) % N;
        numberReel.dataset.first = pad(index + 1);
        numberReel.dataset.second = pad((index + 1) % N + 1);
        paintedNumberStep = step;
      }
      numberReel.style.transform = "translateY(" + ((step - position) * 100) + "%)";
    }
    originals.forEach((function(item, i) {
      item.setAttribute("data-work-index", i);
    }));
         root.addEventListener("dragstart", (function(event) {
      event.preventDefault();
    }), sig);
    function readStored() {
      try {
        return localStorage.getItem(STORAGE_KEY);
      } catch (_) {
        return null;
      }
    }
    function writeStored(value) {
      try {
        localStorage.setItem(STORAGE_KEY, value);
      } catch (_) {}
    }
    var userMode = readStored() === "list" ? "list" : "slide";
    var mode = userMode;
    var activeIdx = 0;
    root.addEventListener("click", (function(event) {
      var link = event.target.closest("a[href]");
      if (!event.defaultPrevented && !locked() && link && /\/project\//.test(link.getAttribute("href") || "")) {
        try {
          sessionStorage.setItem("work-return-project", link.getAttribute("href"));
          api.capture(link);
        } catch (_) {}
      }
    }), sig);
    var fading = false;
    function advance(axis, deltaTime, rate) {
      const remaining = axis.tgt - axis.cur;
      if (!remaining) return;
      if (reducedMotion.matches || Math.abs(remaining) < .1) axis.cur = axis.tgt;
      else axis.cur += remaining * (1 - Math.exp(-rate * Math.min(deltaTime, 100) / 1000));
    }
    function snapList(steps = 0) {
      clearTimeout(L.snapTimer);
      if (L.rowH) L.tgt = (Math.round(L.tgt / L.rowH) + steps) * L.rowH;
    }
    function clearPointerFocus() {
      const focused = document.activeElement;
      if (track.contains(focused) || listCenter.contains(focused)) focused.blur();
    }
    const api = window.JKWork = {
      root: root,
      freeze: freeze,
      resume: resume,
      destroy: teardown,
      capture(link) {
        if (sDrag && sMoved) return null;
        freeze();
        const href = new URL(link.href, location.href).pathname;
        const thumb = link.querySelector(".work_card_thumb") || link.querySelector('[data-work-state="active"]') || link;
        const saved = {
          href: href,
          mode: mode,
          phase: S.pitch ? S.cur / S.pitch : 0,
          listPhase: L.rowH ? L.cur / L.rowH : 0,
          left: thumb.getBoundingClientRect().left / innerWidth
        };
        try {
          sessionStorage.setItem("work-return-project", href);
          sessionStorage.setItem("work-return-state", JSON.stringify(saved));
        } catch (_) {}
        return saved;
      },
      restore(href) {
        let saved;
        try {
          saved = JSON.parse(sessionStorage.getItem("work-return-state"));
        } catch (_) {}
        const index = originals.findIndex((item => new URL(item.querySelector("a[href]").href, location.href).pathname === href));
        if (index < 0) return null;
        root.removeAttribute("data-work-restoring");
        activeIdx = index;
        if (isMobile()) return originals[index].querySelector("a[href]");
        if (saved?.href === href && saved.mode !== mode) applyMode(saved.mode);
        if (mode === "list") {
          setupList();
          if (saved?.href === href && saved.mode === "list" && Number.isFinite(saved.listPhase)) L.cur = L.tgt = saved.listPhase * L.rowH;

          alignListFrame();
          applyList(L.cur);
          return $('[data-work-state="active"]', listCenter);
        }
        setupSlide();
        if (saved?.href === href && saved.mode === "slide" && Number.isFinite(saved.phase)) S.cur = S.tgt = saved.phase * S.pitch;
        renderSlide();
        const desired = saved?.href === href ? saved.left * innerWidth : parseFloat(getComputedStyle(track).paddingLeft) || 0;
        return $$(".work_card_link", track).filter((a => new URL(a.href).pathname === href)).sort(((a, b) => Math.abs(a.getBoundingClientRect().left - desired) - Math.abs(b.getBoundingClientRect().left - desired)))[0];
      }
    };
    var dead = false;
    function teardown() {
      if (dead) return;
      dead = true;
      cancelModeFlip();
      if (currentNumber) currentNumber.textContent = numberValue.textContent;
      if (window.JKWork === api) delete window.JKWork;
      killSlide();
      killList();
      listLeft.replaceChildren(...listSources.left);
      listRight.replaceChildren(...listSources.right);
      listCenter.replaceChildren(...listSources.center);
      clearTimeout(wheelIdle);
      cancelAnimationFrame(resizeRaf);
      abort.abort();
      if (instance && instance.teardown === teardown) instance = null;
    }

    var S = {
      cur: 0,
      tgt: 0,
      pitch: 0,
      arrowStep: null,
      wrap: null,
      paintedPosition: null
    };
    var sDrag = false;
    var sMoved = false;
    var sStartX = 0;
    var sLastX = 0;
    var sPid = null;
    var markedSlideIdx = -1;
    let markedSlideStep;
    function exposeSlide(card, exposed) {
      const link = card.querySelector("a[href]");
      if (exposed) {
        card.removeAttribute("aria-hidden");
        link?.removeAttribute("tabindex");
      } else {
        card.setAttribute("aria-hidden", "true");
        if (link) link.tabIndex = -1;
      }
    }
    function markCurrentSlide(index, step) {
      const current = step === undefined ? null : track.children[Math.round(-S.paintedPosition / S.pitch)];
      if (index === markedSlideIdx && step === markedSlideStep && (!current || current.hasAttribute("data-work-current"))) return;
      markedSlideIdx = index;
      markedSlideStep = step;
      if (step !== undefined) {
        const previous = track.querySelector("[data-work-current]");
        if (current && current !== previous) {
          exposeSlide(current, true);
          current.setAttribute("data-work-current", "true");
          if (previous) {
            if (previous.contains(document.activeElement)) current.querySelector("a[href]")?.focus({preventScroll: true});
            previous.removeAttribute("data-work-current");
            exposeSlide(previous, false);
          }
        }
      }
      if (currentNumber) numberValue.textContent = pad(index + 1);
    }
    function cloneItem(el) {
      var clone = el.cloneNode(true);
      clone.setAttribute("data-work-clone", "");
      const priorityImage = clone.querySelector('img[fetchpriority="high"]');
      if (priorityImage) {
        priorityImage.removeAttribute("fetchpriority");
        priorityImage.loading = "lazy";
      }
      [ clone, ...clone.querySelectorAll("[id]") ].forEach((node => node.removeAttribute("id")));
      clone.querySelectorAll("[data-flip-id]").forEach((node => node.removeAttribute("data-flip-id")));
      return clone;
    }
    function buildSlide() {
      track.innerHTML = "";
      var frag = document.createDocumentFragment();
      for (let offset = galleryBuffer; offset > 0; offset--) {
        frag.appendChild(cloneItem(originals[(N - offset % N) % N]));
      }
      frag.append(...originals);
      for (let offset = 0; offset < galleryBuffer; offset++) {
        frag.appendChild(cloneItem(originals[offset % N]));
      }
      for (const card of frag.children) {
        card.removeAttribute("data-work-current");
        exposeSlide(card, false);
      }
      track.appendChild(frag);
      markedSlideIdx = -1;
    }
    function setupSlide() {
      killSlide();
      S.paintedPosition = null;
      markedSlideStep = undefined;
      if (dead || isMobile()) return;
      var cards = $$(".work_card_wrap", track);
      if (cards.length < 2) return;
      S.pitch = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
      if (!S.pitch) return;
      S.faces = cards;
      S.viewport = root.clientWidth;
      var span = S.pitch * N;
      const wrap = gsap.utils.wrap(-span, 0);
      S.wrap = position => wrap(position) - galleryBuffer * S.pitch;
      S.cur = S.tgt = -activeIdx * S.pitch;
      if (!frozen && !fading) gsap.ticker.add(slideTick);
    }
    // Keep the track available for pointer capture, without firing each passing preview.
    function coast(active) {
      if (active !== track.hasAttribute("data-coasting")) track.toggleAttribute("data-coasting", active);
    }
    function slideTick(time, deltaTime = 16.667) {
      if (!root.isConnected) {
        teardown();
        return;
      }
      if (frozen || fading || !S.pitch) return;
      if (S.cur === S.tgt && S.cur === S.lastPosition && !S.bending) {
        if (!sDrag) coast(false);
        return;
      }
      advance(S, deltaTime, sDrag ? DRAG_RATE : 9.9);
      const velocity = (S.cur - (S.lastPosition ?? S.cur)) / Math.max(deltaTime, 1);
      const remaining = Math.abs(S.tgt - S.cur);
      coast((sDrag && sMoved) || Math.abs(velocity) > .45 ||
        (track.hasAttribute("data-coasting") && (remaining > 2 || Math.abs(S.wave) > .03)));
      S.lastPosition = S.cur;
      renderSlide();
      // Wheel input moves the track only; never deform each passing card.
      if (S.faces && S.elastic && (velocity || S.bending)) {
        // A screen-space wave keeps the loop seamless when clones wrap.
        const previous = S.wave || 0;
        const target = Math.tanh(velocity * 150 / S.pitch);
        const tau = Math.abs(target) > Math.abs(previous) ? 55 : 115;
        const wave = previous + (target - previous) * -Math.expm1(-deltaTime / tau);
        S.bending = !reducedMotion.matches && Math.abs(wave) > .0003;
        S.wave = S.bending ? wave : 0;
        // Limit extension on narrow screens. No per-frame element measurements.
        const reach = Math.min(S.viewport * .24, S.pitch * .88);
        const start = Math.max(0, Math.floor(-S.paintedPosition / S.pitch) - 2);
        const end = Math.min(S.faces.length, Math.ceil((S.viewport - S.paintedPosition) / S.pitch) + 2);
        for (let i = S.firstFace; i < S.lastFace; i++) {
          if (!S.bending || i < start || i >= end) S.faces[i].style.translate = S.faces[i].style.scale = "";
        }
        S.firstFace = start;
        S.lastFace = S.bending ? end : start;
        for (let i = start; i < S.lastFace; i++) {
          const face = S.faces[i];
          const centre = S.paintedPosition + (i + .5) * S.pitch;
          const fraction = Math.max(0, Math.min(1, centre / S.viewport));
          const trail = wave < 0 ? fraction : 1 - fraction;
          const lag = trail * trail * (3 - 2 * trail);
          face.style.translate = (-wave * reach * lag).toFixed(3) + "px";
          face.style.scale = (1 - Math.abs(wave) * .15 * lag).toFixed(5);
        }
      }
    }
    function renderSlide() {
      if (!S.wrap) return;
      const position = S.wrap(S.cur);
      if (position === S.paintedPosition) return;
      S.paintedPosition = position;
      track.style.transform = "translate3d(" + position + "px,0,0)";
      const phase = -S.cur / S.pitch;
      activeIdx = ((Math.round(phase) % N) + N) % N;
      const step = Math.round(phase);
      if (step !== markedSlideStep) rollNumber(step);
      markCurrentSlide(activeIdx, step);
    }
    function clearElastic() {
      if (!S.elastic) return;
      for (let i = S.firstFace; i < S.lastFace; i++) {
        S.faces[i].style.translate = S.faces[i].style.scale = "";
      }
      S.firstFace = S.lastFace = S.wave = 0;
      S.bending = S.elastic = false;
    }
    function snapSlideStep(direction) {
      if (!S.pitch) return;
      const step = S.arrowStep ?? Math.round(-S.cur / S.pitch);
      S.elastic = true;
      S.arrowStep = step - direction;
      S.tgt = -S.arrowStep * S.pitch;
    }
    function killSlide() {
      coast(false);
      S.arrowStep = null;
      gsap.killTweensOf(galleryNumber);
      if (markedSlideStep !== undefined) drawNumber(markedSlideStep);
      gsap.ticker.remove(slideTick);
      clearElastic();
      S.lastPosition = null;
      S.firstFace = S.lastFace = 0;
      S.wave = 0;
      S.bending = false;
    }
    root.addEventListener("keydown", event => {
      if (isMobile() || locked() || fading || !["ArrowLeft","ArrowRight"].includes(event.key)) return;
      if (!track.contains(event.target) && !listCenter.contains(event.target)) return;
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      if (mode === "slide") snapSlideStep(-direction);
      else if (L.rowH) snapList(direction);
    }, sig);
    track.addEventListener("pointerdown", (function(event) {
      if (mode !== "slide" || isMobile() || locked() || fading || event.button !== 0) return;
      S.arrowStep = null;
      sDrag = true;
      sMoved = false;
      sStartX = sLastX = event.clientX;
      sPid = event.pointerId;
      S.tgt = S.cur;
      setStatus("dragging");
    }), sig);
    track.addEventListener("pointermove", (function(event) {
      if (!sDrag || mode !== "slide" || isMobile()) return;

      if (!sMoved && Math.abs(event.clientX - sStartX) > DRAG_THRESHOLD) {
        sMoved = true;
        S.elastic = true;
        clearPointerFocus();
        try {
          track.setPointerCapture(sPid);
        } catch (_) {}
      }
      if (sMoved) {
        S.tgt += event.clientX - sLastX;
        sLastX = event.clientX;
      }
    }), sig);
    function endSlideDrag() {
      if (!sDrag) return;
      sDrag = false;
      if (Math.abs(S.tgt-S.cur)<=2 && Math.abs(S.wave) < .03) coast(false);
      setStatus("idle");
      try {
        track.releasePointerCapture(sPid);
      } catch (_) {}
      sPid = null;
    }
    [ "pointerup", "pointercancel" ].forEach((function(type) {
      track.addEventListener(type, endSlideDrag, sig);
    }));
    window.addEventListener("pointerup", endSlideDrag, sig);
    window.addEventListener("pointercancel", endSlideDrag, sig);
    window.addEventListener("blur", endSlideDrag, sig);
    track.addEventListener("click", (function(event) {
      if (mode === "slide" && !isMobile() && sMoved && event.detail) {
        event.preventDefault();
        event.stopPropagation();
      }
    }), {
      capture: true,
      signal: abort.signal
    });
    $$("[data-work-arrow]").forEach((function(button) {
      button.addEventListener("click", (function(event) {
        event.preventDefault();
        if (locked() || fading) return;
        if (mode === "list") {
          if (L.rowH) snapList(button.dataset.workArrow === "prev" ? -1 : 1);
          return;
        }
        snapSlideStep(button.getAttribute("data-work-arrow") === "prev" ? 1 : -1);
      }), sig);
    }));

    var L = {
      cur: 0,
      tgt: 0,
      snapTimer: null,
      rowH: 0,
      span: 0,
      off0: 0,
      align: 0,
      paintedValue: null,
      paintedAlign: null,
      prevIdx: -1
    };
    let listMedia = [];
    function showListThumbnail() {
      listMedia.forEach((item, index) => {
        item.style.visibility = index === activeIdx ? "visible" : "hidden";
      });
    }

    const listSources = { left: [...listLeft.children], right: [...listRight.children], center: [...listCenter.children] };
    const listVisual = listCenter.querySelector('.project_card_visual');
    const listTemplates = {
      left: $$(".w-dyn-item > .work_list_row", listLeft),
      right: $$(".w-dyn-item > .work_list_row", listRight)
    };
    var lDrag = false;
    var lLastY = 0, lStartY = 0, lStartX = 0, lMoved = false;
    var leftRows = null;
    var rightRows = null;
    let highlighted = [];
    function shadeLabels(position) {
      const lower = Math.floor(position);
      const fraction = position - lower;
      const right = (2 * listCopies + 1) * N - 1 - lower;
      const labels = [leftRows[lower], rightRows[right], leftRows[lower + 1], rightRows[right - 1]];
      for (const row of highlighted) {
        if (row && !labels.includes(row)) row.style.removeProperty("--work-emphasis");
      }
      labels.forEach((row, i) => row?.style.setProperty("--work-emphasis", (i < 2 ? 1 - fraction : fraction) * 100 + "%"));
      highlighted = labels;
    }
    function row(side, index, galleryText) {
      const source = listTemplates[side][index];
      const element = source?.cloneNode(true) || document.createElement("div");
      let label = element.querySelector(".work_list_label");
      if (!label) {

        label = document.createElement("span");
        label.className = "work_list_label";
        label.append(...element.childNodes);
        if (!label.textContent) label.textContent = galleryText;
        element.append(label);
      }
      element.classList.add("work_list_row", "work_list_row_" + side);
      element.setAttribute("data-work-row-" + side, index);
      return element.outerHTML;
    }
    function repeat(string, amount) {
      var out = "";
      while (amount--) out += string;
      return out;
    }
    function buildList() {
      [ listLeft, listRight, numLeft, numRight, listCenter ].forEach((function(el) {
        el.innerHTML = "";
      }));
      var mediaFrag = document.createDocumentFragment();
      originals.forEach((function(item, index) {
        var sourceThumb = $(".work_card_thumb", item);
        if (!sourceThumb) return;
        const visual = listVisual?.cloneNode(true);
        const thumb = sourceThumb.cloneNode(!visual);
        if (visual) {

          for (const selector of ['.work_card_image', '.project_preview_poster', '.media_preview_poster', 'video']) {
            const source = sourceThumb.querySelector(selector);
            const target = visual.querySelector(selector);
            if (!source || !target) continue;
            const attributes = selector === 'video' ? ['data-src', 'data-media-project', 'data-media-slug'] : ['srcset', 'sizes', 'src', 'alt'];
            for (const name of attributes) {
              if (source.hasAttribute(name)) target.setAttribute(name, source.getAttribute(name));
              else target.removeAttribute(name);
            }
          }
          thumb.append(visual);
        } else {

          thumb.querySelectorAll('.work_card_meta').forEach(meta => meta.remove());
        }
        thumb.classList.add("work_list_media");
        thumb.removeAttribute("data-video-ignore");
        thumb.querySelectorAll('[id],[data-flip-id]').forEach(el=>{el.removeAttribute('id');el.removeAttribute('data-flip-id');});
        thumb.setAttribute("data-work-list-media", index);


        thumb.querySelector(".project_preview_poster")?.classList.add("work_list_thumbnail");
        thumb.querySelectorAll("video").forEach(video => {
          video.pause();
          video.removeAttribute("autoplay");
          video.setAttribute("data-video-mode", "active-hover");
        });
        mediaFrag.appendChild(thumb);
      }));
      listCenter.appendChild(mediaFrag);
      listMedia = $$("[data-work-list-media]", listCenter);
      var leftMarkup = "";
      var rightMarkup = "";
      var numberMarkup = "";
      originals.forEach((function(item, index) {
        leftMarkup += row("left", index, $("[data-work-name]", item).textContent);
        numberMarkup += '<div class="work_list_num_item">' + pad(index + 1) + "</div>";
      }));

            for (var index = N - 1; index >= 0; index--) {
        rightMarkup += row("right", index, $("[data-work-client]", originals[index]).textContent);
      }
      var repetitions = 2 * listCopies + 1;
      listLeft.innerHTML = repeat(leftMarkup, repetitions);
      listRight.innerHTML = repeat(rightMarkup, repetitions);
      numLeft.innerHTML = repeat(numberMarkup, repetitions);
      numRight.innerHTML = repeat(numberMarkup, repetitions);
      leftRows = $$(".work_list_row", listLeft);
      rightRows = $$(".work_list_row", listRight);
    }
    function setupList() {
      killList();
      L.paintedValue = L.paintedAlign = null;
      if (dead || isMobile() || !leftRows || !leftRows.length) return;
      L.rowH = leftRows[0].offsetHeight;
      if (!L.rowH) return;
      leftRows.concat(rightRows, $$(".work_list_num_item"), $$(".work_list_num_clip")).forEach((function(el) {
        el.style.height = L.rowH + "px";
      }));
      L.span = L.rowH * N;
      L.off0 = listCopies * L.span;
             L.align = (parseFloat(listEl.style.getPropertyValue('--list-midpoint'))||listEl.clientHeight/2)-L.rowH/2;
      L.cur = L.tgt = L.off0 + activeIdx * L.rowH;
      L.prevIdx = -1;
      highlighted = [];
      if (!frozen && !fading) gsap.ticker.add(listTick);
    }
    function listTick(time, deltaTime = 16.667) {
      if (!root.isConnected) {
        teardown();
        return;
      }
      if (frozen || fading || !L.rowH) return;
      advance(L, deltaTime, lDrag ? DRAG_RATE : 9.9);
      while (L.cur > L.off0 + L.span) {
        L.cur -= L.span;
        L.tgt -= L.span;
      }
      while (L.cur < L.off0 - L.span) {
        L.cur += L.span;
        L.tgt += L.span;
      }
      if (L.cur === L.paintedValue && L.align === L.paintedAlign) return;
      applyList(L.cur);
    }
    function applyList(value) {
      L.paintedValue = value;
      L.paintedAlign = L.align;
      var leftY = -value + L.align;
      var rightY = value - 2 * L.off0 - (N - 1) * L.rowH + L.align;
      listLeft.style.transform = "translate3d(0," + leftY + "px,0)";
      listRight.style.transform = "translate3d(0," + rightY + "px,0)";
      numLeft.style.transform = "translate3d(0," + -value + "px,0)";
      numRight.style.transform = "translate3d(0," + -value + "px,0)";
      const position = value / L.rowH;
      const index = ((Math.round(position) % N) + N) % N;
      drawNumber(position);
      shadeLabels(reducedMotion.matches ? Math.round(position) : position);
      if (index === L.prevIdx) return;
      L.prevIdx = index;
      activeIdx = index;
      showListThumbnail();
      markCurrentSlide(index);
      var currentMedia = $('[data-work-list-media][data-work-state="active"]', listCenter);
      if (currentMedia) {
        currentMedia.removeAttribute("data-work-state");
        currentMedia.classList.remove("work_list_media_active");
      }
      var nextMedia = $('[data-work-list-media="' + index + '"]', listCenter);
      if (nextMedia) {
        nextMedia.setAttribute("data-work-state", "active");
        nextMedia.classList.add("work_list_media_active");
      }
      var link = originals[index] && originals[index].querySelector("a[href]");
      if (link) {
        listCenter.setAttribute("href", link.getAttribute("href"));
        const title = link.querySelector("[data-work-name]")?.textContent.trim();
        const client = link.querySelector("[data-work-client]")?.textContent.trim();
        const label = [title, client].filter(Boolean).join(" ");
        if (label) listCenter.setAttribute("aria-label", label);
      }
    }
    function killList() {
      clearTimeout(L.snapTimer);
      gsap.ticker.remove(listTick);
    }
    listEl.addEventListener("pointerdown", function(event) {
      if (mode !== "list" || isMobile() || locked() || fading || event.button!==0) return;
      if (event.target.closest(".work_list_arrow")) return;
      clearTimeout(L.snapTimer);
      L.tgt = L.cur;
      lDrag=true;lMoved=false;lLastY=lStartY=event.clientY;lStartX=event.clientX;
    },sig);
    listEl.addEventListener("pointermove", function(event) {
      if(!lDrag||mode!=="list")return;
      if(!lMoved&&Math.hypot(event.clientX-lStartX,event.clientY-lStartY)<DRAG_THRESHOLD)return;
      if (!lMoved) {
        lMoved = true;
        clearPointerFocus();
        try { listEl.setPointerCapture(event.pointerId); } catch (_) {}
        setStatus("dragging");
      }
      event.preventDefault();
      const deltaY=event.clientY-lLastY;lLastY=event.clientY;
      L.tgt -= deltaY;
    },sig);
    function endListDrag() {
      if(!lDrag)return;
      lDrag=false;setStatus("idle");
      snapList();
    }
    ["pointerup","pointercancel","blur"].forEach(type=>window.addEventListener(type,endListDrag,sig));
    listEl.addEventListener("click",event=>{
      if(lMoved && event.detail){event.preventDefault();event.stopImmediatePropagation();lMoved=false;}
    },{capture:true,signal:abort.signal});
    $$("[data-work-list-arrow]").forEach((function(button) {
      button.addEventListener("click", (function(event) {
        event.preventDefault();
        if (mode !== "list" || !L.rowH || locked()) return;
        var direction = button.getAttribute("data-work-list-arrow") === "up" ? -1 : 1;
        snapList(direction);
      }), sig);
    }));

    var wheelIdle = null;
    function onWheel(event) {
      if (!root.isConnected) {
        teardown();
        return;
      }
      if (isMobile() || fading || locked() || document.querySelector(".private_notice[open]")) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
      var delta = (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * unit;
      if (!delta || event.ctrlKey || lDrag || sDrag) return;
      event.preventDefault();
      clearPointerFocus();
      if (mode === "slide") {
        S.arrowStep = null;
        clearElastic();
        S.tgt -= delta * 1.25;
        if (Math.abs(S.tgt-S.cur)>45) coast(true);
      } else {
        L.tgt += delta * 1.25;
        clearTimeout(L.snapTimer);
        L.snapTimer = setTimeout(snapList, SNAP_DEBOUNCE);
      }
      setStatus("scrolling");
      clearTimeout(wheelIdle);
      wheelIdle = setTimeout((function() {
        setStatus("idle");
      }), 200);
    }
    document.addEventListener("wheel", onWheel, {
      passive: false,
      signal: abort.signal
    });

    function rebuild() {
      if (mode === "slide") {
        buildSlide();
        setupSlide();
        renderSlide();
      } else {
        buildList();
        setupList();
        alignListFrame();
        applyList(L.cur);
      }
    }
    function setViewLayout(next) {
      root.setAttribute("data-work-mode", next);
    }
    function applyMode(next) {
      mode = next;
      setViewLayout(next);
      const gallery = track.closest(".work_gallery_wrap");
      if (gallery) gallery.inert = next !== "slide";
      listEl.inert = next !== "list";

      [listLeft, listRight, numLeft, numRight].forEach(el => el.setAttribute("aria-hidden", "true"));
      root.setAttribute("data-work-initialized", "");
      viewBtns.forEach((function(button) {
        button.setAttribute("aria-pressed", String(button.dataset.workView === next));
      }));
      killSlide();
      killList();
      if (isMobile()) {


        track.innerHTML = "";
        originals.forEach((function(el) {
          el.style.transform = "";el.style.removeProperty("translate");
          el.removeAttribute("data-work-current");
          exposeSlide(el, true);
          track.appendChild(el);
        }));
        track.style.transform = "";
        return;
      }
      rebuild();
    }
    function alignListFrame() {


      const gallery=track.closest('.work_gallery_wrap'),saved=gallery.getAttribute('style');
      const host=listEl.getBoundingClientRect(),savedMode=root.getAttribute('data-work-mode');
      setViewLayout('slide');
      gallery.style.visibility='hidden';gallery.style.pointerEvents='none';
      const card=track.querySelector('.work_card_thumb'),r=card?.getBoundingClientRect();
      if(r?.width&&r.height){
        listCenter.style.width=r.width+'px';listCenter.style.height=r.height+'px';
        const midpoint=r.top-host.top+r.height/2;
        listCenter.style.top=midpoint+'px';
        listEl.style.setProperty('--list-midpoint',midpoint+'px');
        listEl.style.setProperty('--list-thumb-half',r.height/2+'px');
        L.align=midpoint-L.rowH/2;
      }
      if(saved===null)gallery.removeAttribute('style');else gallery.setAttribute('style',saved);
      setViewLayout(savedMode);
      gsap.set(listCenter,{x:0,y:0,xPercent:-50,yPercent:-50});listCenter.style.rotate="0deg";
    }
    function currentMedia(index = activeIdx) {
      if (mode === "list") return $('[data-work-state="active"]', listCenter);
      return $$(".work_card_wrap", track).filter((el => +el.dataset.workIndex === index)).sort(((a, b) => Math.abs(a.getBoundingClientRect().left - parseFloat(getComputedStyle(track).paddingLeft)) - Math.abs(b.getBoundingClientRect().left - parseFloat(getComputedStyle(track).paddingLeft))))[0]?.querySelector(".work_card_thumb");
    }
    function cancelModeFlip() {
      modeTween?.kill();
      modeContext?.revert();
      modeGhost?.remove();
      modeTween = modeContext = modeGhost = null;
      root.removeAttribute("data-work-switching");
      fading = false;
    }
    function freeze() {
      if (fading) {
        modeTween?.progress(mode === "list" ? 1 : 0);
        if (fading) cancelModeFlip();
      }
      frozen = true;

      killSlide();
      killList();
      S.tgt = S.cur;
      L.tgt = L.cur;
      sDrag = false;
      lDrag = false;
    }
    function resume() {
      if (dead || !root.isConnected || transitioning) return;
      frozen = false;
      root.removeAttribute("data-work-restoring");
      if (!isMobile() && !fading) gsap.ticker.add(mode === "list" ? listTick : slideTick);
    }
    function switchMode(next) {
      if (fading || next === mode) return;
      if (!window.Flip || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        applyMode(next);
        return;
      }

      if (mode === "list" && L.rowH) {
        L.cur = L.tgt = Math.round(L.cur / L.rowH) * L.rowH;
        applyList(L.cur);
      }
      const selected = activeIdx, source = currentMedia(selected);
      if (!source) {
        applyMode(next);
        return;
      }
      const image = source.querySelector(".work_card_image,.project_preview_poster");
      const panel = source.querySelector(".private_panel");
      if (!image && !panel) {
        applyMode(next);
        return;
      }
      const rect = source.getBoundingClientRect();
      fading = true;
      killSlide();
      killList();
      root.setAttribute("data-work-switching", "");
      const ghost = modeGhost = document.createElement("div");
      ghost.className = "work_mode_flip";
      ghost.setAttribute("aria-hidden", "true");
      if (panel) {
        ghost.append(panel.cloneNode(true));
      } else {
        const poster = image.cloneNode(false);
        poster.removeAttribute("id");
        poster.removeAttribute("style");
        poster.className = "work_mode_flip_image";
        ghost.append(poster);
      }
      document.body.append(ghost);
      gsap.set(ghost, {
        position: "fixed",
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        zIndex: 30,
        overflow: "hidden",
        borderRadius: getComputedStyle(source).borderRadius,
        pointerEvents: "none"
      });
      const forward = next === "list";
      applyMode(next);
      killSlide();
      killList();
      const target = currentMedia(selected);
      if (!target) { cancelModeFlip(); resume(); return; }
      const to = target.getBoundingClientRect();
      const galleryRect = forward ? rect : to, listRect = forward ? to : rect;
      const galleryCard = (forward ? source : target).closest(".work_card_wrap");
      function finishSwitch() { cancelModeFlip(); resume(); }
      modeContext = gsap.context(() => {
        gsap.set(track.closest(".work_gallery_wrap"),{display:"flex"});
        gsap.set(listEl,{display:"block"});
        gsap.set([...visualLayers(forward ? target : source), ...visualLayers(forward ? source : target)],{visibility:"hidden"});
        const peers = $$(".work_card_wrap",track).filter(el=>{
          const box=el.getBoundingClientRect();
          return el!==galleryCard && box.right>0 && box.left<innerWidth;
        });
        const motion=window.JKGalleryPeers, offset=motion.offsets(peers,galleryRect.left+galleryRect.width/2);
        modeTween=gsap.timeline({paused:true,onComplete:finishSwitch,onReverseComplete:finishSwitch});
        if(peers.length) modeTween.fromTo(peers,{x:0,autoAlpha:1},{x:(_,el)=>offset(el),autoAlpha:0,duration:motion.duration,ease:motion.ease},0);
        const caption=galleryCard?.querySelector(".work_card_meta");
        if(caption) modeTween.fromTo(caption,{autoAlpha:1},{autoAlpha:0,duration:motion.duration,ease:motion.ease},0);
        const bounds=r=>({left:r.left,top:r.top,width:r.width,height:r.height});
        modeTween.fromTo(ghost,bounds(galleryRect),{...bounds(listRect),duration:1,ease:"case-two-step"},0);
        modeTween.fromTo([listLeft,listRight,numLeft,numRight],{autoAlpha:0},{autoAlpha:1,duration:.5,ease:"sine.inOut"},.50);
      });
      if (forward) modeTween.play(0);
      else modeTween.reverse(modeTween.duration());

    }
    viewBtns.forEach((function(button) {
      const label = button.querySelector(".nav_link_text");
      if (label && !label.querySelector(".button_text")) {
        const text = document.createElement("span");
        text.className = "button_text";
        text.textContent = label.textContent;
        const repeat = text.cloneNode(true);
        repeat.classList.add("is-alternate-text");
        repeat.setAttribute("aria-hidden", "true");
        label.classList.add("button_text_mask");
        label.replaceChildren(text, repeat);
      }
      button.addEventListener("click", (function(event) {
        event.preventDefault();
        if (isMobile() || fading || locked()) return;
        var next = button.getAttribute("data-work-view");
        if (next === mode) return;
        userMode = next;
        writeStored(next);
        switchMode(next);
      }), sig);
    }));

    var resizeRaf = null;
    reducedMotion.addEventListener("change", onResize, sig);
    function onResize() {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame((function() {
        if (dead || frozen) return;
        cancelModeFlip();
        if (!isMobile()) rebuild();
      }));
    }
    window.addEventListener("resize", onResize, sig);
    applyMode(isMobile() ? "slide" : userMode);
    instance = {
      root: root,
      page: root.closest('[data-barba="container"]'),
      teardown: teardown,
      freeze: freeze,
      resume: resume,
      onBreakpoint: function(matches) {
        cancelModeFlip();
        applyMode(matches ? "slide" : userMode);
      },
      isConnected: function() {
        return root.isConnected;
      }
    };
  }

  function handleBreakpoint(event) {
    if (!instance) return;
    if (!instance.isConnected()) {
      destroy();
      return;
    }
    instance.onBreakpoint(event.matches);
  }
  if (mq.addEventListener) mq.addEventListener("change", handleBreakpoint); else mq.addListener(handleBreakpoint);
  create.destroy = destroy;
  create.version = "2026-11-17.9";
  return create;
})();
