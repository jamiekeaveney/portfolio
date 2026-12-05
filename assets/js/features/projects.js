const initWorkSlider = (() => {
  /* Matches the 61.9375rem breakpoint used in the CSS. */
  const mq = window.matchMedia("(max-width: 61.9375rem)");
  let instance = null;
  function destroy() {
    if (instance) instance.teardown();
  }
  /* ------------------------------------------------------------
	   TRANSITION LOCK — driven by Barba itself.
	   `before` fires the instant any transition starts; with
	   sync:true the leave AND enter animations both run inside
	   that window. `afterEnter`/`after` fire once the new page
	   has settled at "pageReady". No DOM heuristics, no shared
	   variables — barba is a global from its own CDN script, and
	   hooks can be registered before barba.init runs, so this
	   works regardless of file order in the bundle.
	   ------------------------------------------------------------ */  let transitioning = false;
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
    let modeTween = null, modeGhost = null, modeContentTween = null, modeTarget = null;
    const visualLayers = el => el ? [ ...el.children ].filter((n => !n.matches(".work_card_meta"))) : [];
    var abort = new AbortController;
    var sig = {
      signal: abort.signal
    };
    var EASE = "expo.out";
    var DUR = 1;
    var DRAG_THRESHOLD = 5;
    /* px before a pointerdown counts as a drag */    var SNAP_DEBOUNCE = 80;
    var FADE_MS = 400;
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
    /* Inert while Barba is mid-transition (module flag set by
		   Barba's own hooks above) or while the first-load loader
		   has the document locked (inline overflow the boilerplate
		   sets from the loader's first step until it fades). */    var locked = function() {
      return frozen || transitioning || document.documentElement.hasAttribute("data-transitioning") || document.documentElement.style.overflow === "hidden";
    };
    var track = $("[data-work-track]");
    const galleryMotion = matchMedia("(prefers-reduced-motion:no-preference)");
    var listEl = $("[data-work-list]");
    var listLeft = $('[data-work-list-track="left"]');
    var listRight = $('[data-work-list-track="right"]');
    var listCenter = $("[data-work-list-center]");
    var numLeft = $('[data-work-list-num="left"]');
    var numRight = $('[data-work-list-num="right"]');
    var viewBtns = $$("[data-work-view]");
    if (!track || !listEl || !listLeft || !listRight || !listCenter) return;
    // Hidden pager tracks are optional; the bottom counter is the primary UI.
        numLeft ||= document.createElement("div");
    numRight ||= document.createElement("div");
    var originals = $$("[data-work-item]:not([data-work-clone])", track);
    var N = originals.length;
    if (!N) return;
    // Preserve the small gallery's loop runway without cloning an entire long collection.
    const galleryBuffer = 5;
    const listCopies = Math.min(4, Math.max(2, Math.ceil(12 / N)));
    // The real text exposes one current number. The clipped visual reel can reverse
    // from its existing position even when another project is selected mid-tween.
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const currentNumber = $("[data-work-counter-current]");
    const totalNumber = $("[data-work-counter-total]");
    const numberValue = document.createElement("span");
    const numberReel = document.createElement("span");
    const numberMotion = { position: 0 };
    let numberIndex = null, numberTarget = 0, paintedNumberStep;
    if (totalNumber) totalNumber.textContent = pad(N);
    if (currentNumber) {
      numberValue.className = "work_counter_value";
      numberValue.textContent = pad(1);
      numberReel.className = "work_counter_reel";
      numberReel.setAttribute("aria-hidden", "true");
      currentNumber.replaceChildren(numberValue, numberReel);
      drawNumber();
    }
    function drawNumber() {
      const step = Math.floor(numberMotion.position);
      if (step !== paintedNumberStep) {
        const index = ((step % N) + N) % N;
        numberReel.dataset.first = pad(index + 1);
        numberReel.dataset.second = pad((index + 1) % N + 1);
        paintedNumberStep = step;
      }
      numberReel.style.transform = "translateY(" + ((step - numberMotion.position) * 100) + "%)";
    }
    function settleNumber() {
      gsap.killTweensOf(numberMotion);
      numberMotion.position = numberTarget;
      if (currentNumber) drawNumber();
    }
    function updateNumber(index, direction) {
      if (!currentNumber || index === numberIndex) return;
      numberValue.textContent = pad(index + 1);
      if (numberIndex === null || !direction || reducedMotion.matches || frozen) {
        numberTarget = index;
        settleNumber();
      } else {
        const steps = ((direction * (index - numberIndex)) % N + N) % N;
        numberTarget += direction * steps;
        gsap.to(numberMotion, {
          position: numberTarget, duration: DUR, ease: EASE, overwrite: true, onUpdate: drawNumber
        });
      }
      numberIndex = index;
    }
    reducedMotion.addEventListener("change", event => {
      if (event.matches) settleNumber();
    }, sig);
    originals.forEach((function(item, i) {
      item.setAttribute("data-work-index", i);
    }));
    /* Block native image/link ghost-drag in both modes. */    root.addEventListener("dragstart", (function(event) {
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
    function killSnap(ref) {
      if (ref.t) {
        ref.t.kill();
        ref.t = null;
      }
    }
    function snapTween(setCurrent, target, ref) {
      killSnap(ref);
      var state = {
        c: ref.from()
      };
      ref.t = gsap.to(state, {
        c: target,
        duration: DUR,
        ease: EASE,
        onUpdate: function() {
          setCurrent(state.c);
        },
        onComplete: function() {
          setCurrent(target);
          ref.t = null;
        }
      });
    }
    /* ------------------------------------------------------------
		   TEARDOWN — idempotent; removes everything that could
		   outlive the Barba container.
		   ------------------------------------------------------------ */    const api = window.JKWork = {
      root: root,
      freeze: freeze,
      resume: resume,
      destroy: teardown,
      capture(link) {
        if (sMoved) return null;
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

          alignListFrame();applyList(L.cur);showListThumbnail();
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
      settleNumber();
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
    /* ------------------------------------------------------------
		   SLIDE
		   ------------------------------------------------------------ */    var S = {
      cur: 0,
      tgt: 0,
      pitch: 0,
      wrap: null,
      paintedPosition: null,
      snap: {
        t: null,
        from: function() {
          return S.cur;
        }
      }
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
    function markCurrentSlide(index, step, direction = 0) {
      if (index === markedSlideIdx && step === markedSlideStep) return;
      if (step !== undefined && markedSlideStep !== undefined) {
        direction = Math.sign(step - markedSlideStep);
      }
      markedSlideIdx = index;
      markedSlideStep = step;
      if (step !== undefined) {
        const previous = track.querySelector("[data-work-current]");
        const current = track.children[Math.round(-S.wrap(S.cur) / S.pitch)];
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
      updateNumber(index, direction);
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
      S.faces = cards.map(card => card.querySelector(".work_card_thumb"));
      S.viewport = root.clientWidth;
      var span = S.pitch * N;
      const wrap = gsap.utils.wrap(-span, 0);
      S.wrap = position => wrap(position) - galleryBuffer * S.pitch;
      S.cur = S.tgt = -activeIdx * S.pitch;
      if (!frozen && !fading) gsap.ticker.add(slideTick);
    }
    function slideTick(time, deltaTime = 16.667) {
      if (!root.isConnected) {
        teardown();
        return;
      }
      if (frozen || fading) return;
      if (!S.snap.t) {
        S.cur += (S.tgt - S.cur) * (1 - Math.exp(-8 * Math.min(deltaTime, 50) / 1000));
        if (Math.abs(S.tgt - S.cur) < .02) S.cur = S.tgt;
      }
      const velocity = (S.cur - (S.lastPosition ?? S.cur)) / Math.max(deltaTime, 1);
      S.lastPosition = S.cur;
      renderSlide();
      if (galleryMotion.matches && S.faces && (velocity || S.bending)) {
        const strength = Math.min(.065, Math.abs(velocity) * .014);
        S.bending = strength > .0001;
        const half = S.viewport / 2;
        S.faces.forEach((face, i) => {
          if (!face) return;
          const centre = S.paintedPosition + (i + .5) * S.pitch;
          const x = (centre - half) / half;
          const value = S.bending && Math.abs(centre-half) < half+S.pitch
            ? '1 ' + (1 - strength * Math.max(0, 1-x*x)).toFixed(4) : '';
          if (face.style.scale !== value) face.style.scale = value;
        });
      }
    }
    function renderSlide() {
      if (!S.wrap) return;
      const position = S.wrap(S.cur);
      if (position === S.paintedPosition) return;
      S.paintedPosition = position;
      track.style.transform = "translate3d(" + position + "px,0,0)";
      var span = S.pitch * N;
      var offset = (-S.cur % span + span) % span;
      activeIdx = Math.round(offset / span * N) % N;
      markCurrentSlide(activeIdx, Math.round(-S.cur / S.pitch));
    }
    function snapSlideStep(direction) {
      if (!S.pitch) return;
      var aligned = Math.round(S.tgt / S.pitch) * S.pitch;
      snapTween((function(v) {
        S.cur = S.tgt = v;
      }), aligned + direction * S.pitch, S.snap);
    }
    function killSlide() {
      killSnap(S.snap);
      gsap.ticker.remove(slideTick);
      S.faces?.forEach(face => { if (face) face.style.scale = ""; });
      S.lastPosition = null;
      S.bending = false;
    }
    root.addEventListener("keydown", event => {
      if (isMobile() || locked() || fading || !["ArrowLeft","ArrowRight"].includes(event.key)) return;
      if (!track.contains(event.target) && !listCenter.contains(event.target)) return;
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      if (mode === "slide") snapSlideStep(-direction);
      else if (L.rowH) listSnapTo((Math.round(L.tgt / L.rowH) + direction) * L.rowH);
    }, sig);
    track.addEventListener("pointerdown", (function(event) {
      if (mode !== "slide" || isMobile() || locked()) return;
      sDrag = true;
      sMoved = false;
      sStartX = sLastX = event.clientX;
      sPid = event.pointerId;
      killSnap(S.snap);
      setStatus("dragging");
    }), sig);
    track.addEventListener("pointermove", (function(event) {
      if (!sDrag || mode !== "slide" || isMobile()) return;
      var deltaX = event.clientX - sLastX;
      sLastX = event.clientX;
      if (!sMoved && Math.abs(event.clientX - sStartX) > DRAG_THRESHOLD) {
        sMoved = true;
        try {
          track.setPointerCapture(sPid);
        } catch (_) {}
      }
      if (sMoved) S.tgt += deltaX;
    }), sig);
    function endSlideDrag() {
      if (!sDrag) return;
      sDrag = false;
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
    track.addEventListener("click", (function(event) {
      if (mode === "slide" && !isMobile() && sMoved) {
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
        if (locked()) return;
        if (mode === "list") {
          if (L.rowH) listSnapTo((Math.round(L.tgt / L.rowH) + (button.getAttribute("data-work-arrow") === "prev" ? -1 : 1)) * L.rowH);
          return;
        }
        snapSlideStep(button.getAttribute("data-work-arrow") === "prev" ? 1 : -1);
      }), sig);
    }));
    /* ------------------------------------------------------------
		   LIST
		   ------------------------------------------------------------ */    var L = {
      cur: 0,
      tgt: 0,
      snapTimer: null,
      rowH: 0,
      span: 0,
      off0: 0,
      align: 0,
      paintedValue: null,
      paintedAlign: null,
      prevIdx: -1,
      snap: {
        t: null,
        from: function() {
          return L.cur;
        }
      }
    };
    let listMedia = [];
    function showListThumbnail() {
      listMedia.forEach((item, index) => {
        item.style.visibility = index === activeIdx ? "visible" : "hidden";
      });
    }
    // Keep the CMS collections available when changing views or remounting this page.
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
    var prevLeftLabel = null;
    var prevRightLabel = null;
    function row(side, index, galleryText) {
      const source = listTemplates[side][index];
      const element = source?.cloneNode(true) || document.createElement("div");
      let label = element.querySelector(".work_list_label");
      if (!label) {
        // Earlier Webflow collections contain bare CMS text, without a label wrapper.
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
          // Apply the current project's media to the native List variant.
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
          // Cached Webflow pages may have no List variant. Reuse their gallery frame.
          thumb.querySelectorAll('.work_card_meta').forEach(meta => meta.remove());
        }
        thumb.classList.add("work_list_media");
        thumb.removeAttribute("data-video-ignore");
        thumb.querySelectorAll('[id],[data-flip-id]').forEach(el=>{el.removeAttribute('id');el.removeAttribute('data-flip-id');});
        thumb.setAttribute("data-work-list-media", index);
        // Preserve the same inset 16:9 media frame as the gallery. The shared
        // inline-video owner plays only the active, hovered/focused list item.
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
      // Opposing tracks meet on the same project/client at the centre.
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
      /* Centre one row vertically; computed once per setup, not per frame. */      L.align = (parseFloat(listEl.style.getPropertyValue('--list-midpoint'))||listEl.clientHeight/2)-L.rowH/2;
      L.cur = L.tgt = L.off0 + activeIdx * L.rowH;
      L.prevIdx = -1;
      prevLeftLabel?.classList.remove("work_list_label_active");
      prevRightLabel?.classList.remove("work_list_label_active");
      prevLeftLabel = null;
      prevRightLabel = null;
      if (!frozen && !fading) gsap.ticker.add(listTick);
    }
    function listTick(time, deltaTime = 16.667) {
      if (!root.isConnected) {
        teardown();
        return;
      }
      if (frozen || fading) return;
      if (!L.snap.t) {
        L.cur += (L.tgt - L.cur) * (1 - Math.exp(-10.8 * Math.min(deltaTime, 50) / 1e3));
        if (Math.abs(L.tgt - L.cur) < .5) L.cur = L.tgt;
      }
      const movement=L.cur - (L.paintedValue ?? L.cur);
      const direction = Math.sign(movement);
      while (L.cur > L.off0 + L.span) {
        L.cur -= L.span;
        L.tgt -= L.span;
      }
      while (L.cur < L.off0 - L.span) {
        L.cur += L.span;
        L.tgt += L.span;
      }
      if (L.cur === L.paintedValue && L.align === L.paintedAlign) return;
      applyList(L.cur, direction);
      showListThumbnail();
    }
    function applyList(value, direction = 0) {
      L.paintedValue = value;
      L.paintedAlign = L.align;
      var leftY = -value + L.align;
      var rightY = value - 2 * L.off0 - (N - 1) * L.rowH + L.align;
      listLeft.style.transform = "translate3d(0," + leftY + "px,0)";
      listRight.style.transform = "translate3d(0," + rightY + "px,0)";
      numLeft.style.transform = "translate3d(0," + -value + "px,0)";
      numRight.style.transform = "translate3d(0," + -value + "px,0)";
      var leftAt = clamp(0, leftRows.length - 1, Math.round(value / L.rowH));
      var rightAt = clamp(0, rightRows.length - 1, Math.round((2 * L.off0 + (N - 1) * L.rowH - value) / L.rowH));
      var index = parseInt(leftRows[leftAt].getAttribute("data-work-row-left"), 10);
      var nextLeftLabel = $(".work_list_label", leftRows[leftAt]);
      var nextRightLabel = $(".work_list_label", rightRows[rightAt]);
      /* Visible repeated labels update independently of the logical
			   project index so infinite wrapping remains seamless. */      if (nextLeftLabel !== prevLeftLabel) {
        prevLeftLabel?.classList.remove("work_list_label_active");
        prevLeftLabel = nextLeftLabel;
        prevLeftLabel.classList.add("work_list_label_active");
      }
      if (nextRightLabel !== prevRightLabel) {
        prevRightLabel?.classList.remove("work_list_label_active");
        prevRightLabel = nextRightLabel;
        prevRightLabel.classList.add("work_list_label_active");
      }
      if (index === L.prevIdx) return;
      L.prevIdx = index;
      activeIdx = index;
      markCurrentSlide(index, undefined, direction);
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
    function listSnapTo(target) {
      snapTween((function(v) {
        L.cur = L.tgt = v;
      }), target, L.snap);
    }
    function scheduleListSnap() {
      clearTimeout(L.snapTimer);
      L.snapTimer = setTimeout((function() {
        if (!L.rowH) return;
        listSnapTo(Math.round(L.tgt / L.rowH) * L.rowH);
      }), SNAP_DEBOUNCE);
    }
    function killList() {
      clearTimeout(L.snapTimer);
      L.snapTimer = null;
      killSnap(L.snap);
      gsap.ticker.remove(listTick);
    }
    listEl.addEventListener("pointerdown", function(event) {
      if (mode !== "list" || isMobile() || locked() || event.button!==0) return;
      if (event.target.closest(".work_list_arrow")) return;
      killSnap(L.snap);clearTimeout(L.snapTimer);
      lDrag=true;lMoved=false;lLastY=lStartY=event.clientY;lStartX=event.clientX;
    },sig);
    listEl.addEventListener("pointermove", function(event) {
      if(!lDrag||mode!=="list")return;
      if(!lMoved&&Math.hypot(event.clientX-lStartX,event.clientY-lStartY)<DRAG_THRESHOLD)return;
      if(!lMoved){lMoved=true;try{listEl.setPointerCapture(event.pointerId);}catch(_){}setStatus("dragging");}
      event.preventDefault();
      const deltaY=event.clientY-lLastY;lLastY=event.clientY;
      L.tgt-=deltaY;L.cur-=deltaY*.5;
    },sig);
    function endListDrag() {
      if(!lDrag)return;
      lDrag=false;setStatus("idle");
      if(lMoved){L.tgt=L.cur;scheduleListSnap();}
    }
    ["pointerup","pointercancel"].forEach(type=>window.addEventListener(type,endListDrag,sig));
    listEl.addEventListener("click",event=>{
      if(lMoved){event.preventDefault();event.stopImmediatePropagation();lMoved=false;}
    },{capture:true,signal:abort.signal});
    $$("[data-work-list-arrow]").forEach((function(button) {
      button.addEventListener("click", (function(event) {
        event.preventDefault();
        if (mode !== "list" || !L.rowH || locked()) return;
        var direction = button.getAttribute("data-work-list-arrow") === "up" ? -1 : 1;
        listSnapTo((Math.round(L.tgt / L.rowH) + direction) * L.rowH);
      }), sig);
    }));
    /* ------------------------------------------------------------
		   WHEEL — on document so scrolling anywhere drives the
		   slider. Self-neutralising via the isConnected check, and
		   inert while the boilerplate has the site scroll-locked.
		   ------------------------------------------------------------ */    var wheelIdle = null;
    function onWheel(event) {
      if (!root.isConnected) {
        teardown();
        return;
      }
      if (isMobile() || fading || locked()) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
      var delta = (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * unit;
      delta *= 1.25;
      if (mode === "slide") {
        event.preventDefault();
        killSnap(S.snap);
        S.tgt -= delta;
      } else if (mode === "list") {
        event.preventDefault();
        killSnap(L.snap);
        L.tgt += delta;
        scheduleListSnap();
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
    /* ------------------------------------------------------------
		   MODE
		   ------------------------------------------------------------ */    function rebuild() {
      if (mode === "slide") {
        buildSlide();
        setupSlide();
        renderSlide();
      } else {
        buildList();
        setupList();
        alignListFrame();
        applyList(L.cur);
        showListThumbnail();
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
      // The opposing text strips are visual copies. The active link carries the title and client.
      [listLeft, listRight, numLeft, numRight].forEach(el => el.setAttribute("aria-hidden", "true"));
      root.setAttribute("data-work-initialized", "");
      viewBtns.forEach((function(button) {
        button.setAttribute("aria-pressed", String(button.dataset.workView === next));
      }));
      killSlide();
      killList();
      if (isMobile()) {
        /* Restore the clean static layout: remove clones
				   and any inline transforms the scroller applied. */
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
      // Measure the real gallery layout even when landing directly in list mode.
      // Visibility keeps this synchronous measurement out of the painted frame.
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
      modeContentTween?.kill();
      modeGhost?.remove();
      if (modeTarget) gsap.set(visualLayers(modeTarget), {
        clearProps: "visibility,opacity"
      });
      modeTween = modeContentTween = modeGhost = modeTarget = null;
      root.removeAttribute("data-work-switching");
      fading = false;
    }
    function freeze() {
      if (fading) {
        modeTween?.progress(1);
        modeContentTween?.progress(1);
      }
      frozen = true;
      settleNumber();

      killSlide();
      killList();
      clearTimeout(L.snapTimer);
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

      const selected = activeIdx, source = currentMedia(selected);
      if (!source) {
        applyMode(next);
        return;
      }
      const image = source.querySelector(".work_card_image,.project_preview_poster");
      if (!image) {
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
      const poster = image.cloneNode(false);
      poster.removeAttribute("id");
      poster.removeAttribute("style");
      poster.className = "work_mode_flip_image";
      ghost.append(poster);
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
      const galleryOut = mode === "slide";
      const peers = galleryOut ? $$(".work_card_wrap", track).filter(el => !el.contains(source)) : [];
      function peerShift(el, anchor) {
        const r = el.getBoundingClientRect();
        return Math.sign((r.left + r.width / 2) - (anchor.left + anchor.width / 2)) * r.width * .32;
      }
      const outgoing = mode === "list" ? [ listLeft, listRight, numLeft, numRight ] : $$(".work_card_wrap", track);
      gsap.set(visualLayers(source), {
        visibility: "hidden"
      });
      modeTarget = source;
      modeTween = gsap.timeline();
      if (peers.length) modeTween.to(peers, {x:(_,el)=>peerShift(el,rect),duration:.3,ease:"power2.in"},0);
      modeTween.to(outgoing, {
        autoAlpha: 0,
        duration: .3,
        ease: "power1.out"
      },0).call((() => {
        gsap.set([ ...visualLayers(source), ...outgoing ], {
          clearProps: "opacity,visibility"
        });
        if (peers.length) gsap.set(peers,{clearProps:"transform"});
        applyMode(next);
        killSlide();
        killList();
        const target = currentMedia(selected);
        modeTarget = target;
        if (!target) {
          cancelModeFlip();
          resume();
          return;
        }
        const to = target.getBoundingClientRect();
        gsap.set(visualLayers(target), {
          visibility: "hidden"
        });
        const content = mode === "list" ? [ listLeft, listRight, numLeft, numRight ] : [ ...$$(".work_card_wrap", track).filter((el => !el.contains(target))), ...$$(".work_card_meta", target.closest(".work_card_wrap")) ];
        const entering = mode === "slide" ? content.filter(el=>el.matches(".work_card_wrap")) : [];
        if (entering.length) gsap.set(entering,{x:(_,el)=>peerShift(el,to)});
        gsap.set(content, {
          autoAlpha: 0
        });
        // Animate the frame's dimensions. Natural media remains object-fit:cover,
        // so no non-uniform image scale or stretched canvas dissolve is needed.
                modeContentTween = gsap.timeline({
          onComplete() {
            gsap.set(content, {
              clearProps: "opacity,visibility"
            });
            if (entering.length) gsap.set(entering,{clearProps:"transform"});
            cancelModeFlip();
            resume();
          }
        }).to(ghost, {
          left: to.left,
          top: to.top,
          width: to.width,
          height: to.height,
          duration: 1,
          ease: "case-two-step"
        }, 0).to(content, {
          autoAlpha: 1,
          duration: .65,
          ease: "expo.out"
        }, .3);
        if (entering.length) modeContentTween.to(entering,{x:0,duration:.7,ease:"expo.out"},.3);
        modeContentTween.set(visualLayers(target),{clearProps:'visibility'},1);
      }));
    }
    viewBtns.forEach((function(button) {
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
    /* ------------------------------------------------------------
		   RESIZE — breakpoint crossing is handled at module level;
		   same-breakpoint desktop resizes re-measure, because card
		   pitch and row heights are viewport-relative.
		   ------------------------------------------------------------ */    var resizeRaf = null;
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
  /* Breakpoint cross — module level, so it lives for the life of
	   the site and always acts on whichever instance is current. */  function handleBreakpoint(event) {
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
