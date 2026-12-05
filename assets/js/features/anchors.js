/* Shared Lenis anchor owner. Uses the boilerplate's existing Lenis instance; survives Barba swaps. */
(() => {
  if (window.JKAnchors) return;
  let frame = 0;
  function cancelFallback() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  for (const event of ["wheel","touchstart","pointerdown","keydown"]) {
    window.addEventListener(event,cancelFallback,{passive:true});
  }
  function scrollToY(y, duration = y === 0 ? 1.25 : .75) {
    cancelFallback();
    const engine = window.JKProject?.lenis() || window.lenis;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = scrollY;
    // Normalise Expo Out so the final frame reaches the endpoint continuously.
    const easing = t => (1 - 2 ** (-10 * t)) / (1 - 2 ** -10);
    if (engine) {
      engine.scrollTo(y,{duration,easing,lerp:0,force:true,immediate:reduced});
      return;
    }
    const start = performance.now();
    function paint(now) {
      const t = reduced ? 1 : Math.min(1,(now - start) / (duration * 1000));
      window.scrollTo({top:from + (y-from)*easing(t),behavior:"instant"});
      frame = t < 1 ? requestAnimationFrame(paint) : 0;
    }
    paint(start);
  }
  window.barba?.hooks.beforeLeave(cancelFallback);
  function go(el, event) {
    const selector = el.getAttribute("data-anchor-target") || (el.getAttribute("href") === "#back-to-top" ? "top" : null);
    let target = null;
    if (selector === "self") target = el;
    else if (selector === "parent") target = el.parentElement;
    else if (selector !== "top") target = document.querySelector(selector);
    if (selector !== "top" && !target) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    let y = 0;
    if (target) {
      const r = target.getBoundingClientRect();
      y = scrollY + r.top;
      const align = el.dataset.anchorAlign;
      if (align === "center") y -= (innerHeight - r.height) / 2;
      if (align === "end") y += r.height - innerHeight;
    }
    y = Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight));
    scrollToY(y);
  }
  document.addEventListener("click", (event => {
    const el = event.target.closest('[data-anchor-target],a[href="#back-to-top"]');
    if (el && !el.matches(".scroll_arrow_mask")) go(el, event);
  }), true);
  document.addEventListener("keydown", (event => {
    if (![ "Enter", " " ].includes(event.key)) return;
    const el = event.target.closest('[data-anchor-target],a[href="#back-to-top"]');
    if (el && !el.matches("a,button")) go(el, event);
  }), true);
  window.JKAnchors = {scrollToY};
})();
