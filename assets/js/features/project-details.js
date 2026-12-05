JKProject.register((s => {

  const SETTINGS = {
    followDuration: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--motion-cursor-duration")) || .35,
    ease: "expo.out",
    label: "View full width"
  };
  const {page: page, abort: abort, cleanups: cleanups} = s;
  if (!matchMedia("(pointer:fine)").matches || JKProject.reduced()) return;
  const cursor = document.createElement("div");
  cursor.className = "case_cursor";
  cursor.setAttribute("aria-hidden", "true");
  document.body.append(cursor);

    gsap.set(cursor, {
    position: "fixed",
    left: 0,
    top: 0,
    pointerEvents: "none"
  });
  const text = document.createElement("span");
  cursor.append(text);
  const x = gsap.quickTo(cursor, "x", {
    duration: SETTINGS.followDuration,
    ease: SETTINGS.ease
  }), y = gsap.quickTo(cursor, "y", {
    duration: SETTINGS.followDuration,
    ease: SETTINGS.ease
  });
  let frame = 0, pointer = JKProject.pointer, activeMedia = null, lastLabel;
  function paint() {
    frame = 0;
    const hit = pointer?.known ? document.elementFromPoint(pointer.x, pointer.y)?.closest(".case_media_wrap") : null;
    const target = hit && (s.rail.contains(hit) || hit === s.featured) && s.ready && s.toggleMedia &&
      !JKProject.transitioning && !document.querySelector('[data-mini-showreel-status="active"][data-mini-showreel-player]') &&
      !document.documentElement.hasAttribute("data-transitioning") ? hit : null;
    if (activeMedia !== target) {
      if (activeMedia) activeMedia.style.cursor = previousCursor;
      activeMedia = target;
      if (target) { previousCursor = target.style.cursor; target.style.cursor = "pointer"; }
      gsap.set(cursor, {autoAlpha: target ? 1 : 0});
    }
    if (!target) return;
    const label = s.cursorLabel?.() || SETTINGS.label;
    if (lastLabel !== label) { text.textContent = label; lastLabel = label; }
    x(pointer.x + 18);
    y(pointer.y + 22);
  }
  let previousCursor;
  function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
  function move(event) {
    pointer = JKProject.pointer = {x:event.clientX, y:event.clientY, known:true};
    schedule();
  }
  gsap.set(cursor, {autoAlpha:0});
  window.addEventListener("pointermove", move, {passive:true, signal:abort.signal});
  window.addEventListener("pointerout", event => {
    if (!event.relatedTarget) { pointer = JKProject.pointer = {known:false}; schedule(); }
  }, {signal:abort.signal});
  for (const event of ["scroll", "resize", "click", "jk:nav-layout"]) {
    window.addEventListener(event, schedule, {capture:true, passive:true, signal:abort.signal});
  }
  const stateChanges = new MutationObserver(schedule);
  stateChanges.observe(document.documentElement, {attributes:true, attributeFilter:["data-transitioning"]});
  stateChanges.observe(page, {attributes:true, subtree:true, attributeFilter:["data-mini-showreel-status","data-list-grid-view"]});
  schedule();
  cleanups.push(() => {
    cancelAnimationFrame(frame);
    stateChanges.disconnect();
    if (activeMedia) activeMedia.style.cursor = previousCursor;
    cursor.remove(); x.tween.kill(); y.tween.kill();
  });
}));
