/* Shared Lenis anchor owner. Uses the boilerplate's existing Lenis instance; survives Barba swaps. */
(() => {
  if (window.JKAnchors) return;
  function scrollToY(y, duration = .75) {
    const engine = window.JKProject?.lenis() || window.lenis;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      if (engine) engine.scrollTo(y, {immediate:true, force:true});
      else window.scrollTo({top:y, behavior:"instant"});
      return;
    }
    const ease = t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
    if (engine) engine.scrollTo(y, {duration, easing:ease, lerp:0, force:true});
    else if (window.gsap) {
      const cursor = {y:scrollY};
      gsap.to(cursor,{y,duration,ease,onUpdate:()=>window.scrollTo(0,cursor.y)});
    } else window.scrollTo({top:y,behavior:"smooth"});
  }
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
    scrollToY(y, selector === "top" ? 1.25 : .75);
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
