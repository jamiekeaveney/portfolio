/* Shared scroll response for the showreel and portrait. Placement stays with each section. */
(() => {
  function edgeRamp(distance, span) {
    const t = Math.max(0, Math.min(1, distance / span));
    return t * t * (3 - 2 * t);
  }

  function mix(from, to, progress) {
    return from + (to - from) * progress;
  }

  const springs = new WeakMap();
  function reset(element) {
    const spring = springs.get(element);
    if (!spring) return;
    cancelAnimationFrame(spring.frame);
    element.style.scale = spring.original;
    springs.delete(element);
  }

  // A fast move stretches the single media face along its travel axis.
  // Relax once input stops. Its reciprocal cross-axis scale preserves area.
  function stretch(element, progress, velocity) {
    if (progress <= 0 || progress >= 1) return reset(element);
    const target = Math.min(.045, Math.abs(velocity) / 80000) * Math.sin(Math.PI * progress);
    let spring = springs.get(element);
    if (!spring) {
      if (target < .0005) return;
      spring = {amount:0, original:element.style.scale, last:performance.now()};
      springs.set(element, spring);
      function tick(now) {
        const dt = Math.min(50, Math.max(0, now - spring.last));
        spring.last = now;
        const goal = now - spring.updated < 50 ? spring.target : 0;
        spring.amount += (goal - spring.amount) * (1 - Math.exp(-dt / (goal ? 40 : 85)));
        if (!goal && spring.amount < .0002) return reset(element);
        const y = 1 + spring.amount;
        element.style.scale = (1/y).toFixed(5) + ' ' + y.toFixed(5);
        spring.frame = requestAnimationFrame(tick);
      }
      spring.frame = requestAnimationFrame(tick);
    }
    spring.target = target;
    spring.updated = performance.now();
  }
  function animateFlight(element, duration, direction) {
    if (!element || !duration || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const clock = {progress:0};
    return gsap.to(clock,{progress:1,duration,ease:'none',onUpdate(){
      stretch(element,clock.progress,direction * 1600 / duration);
    },onComplete:()=>reset(element),onInterrupt:()=>reset(element)});
  }

  // Both anchors and the containing block are measured in the same viewport frame.
  function place(element, from, to, container, progress, media = element, velocity = 0) {
    const style = element.style;
    stretch(media, progress, velocity);
    style.left = (mix(from.left, to.left, progress) - container.left) + 'px';
    style.top = (mix(from.top, to.top, progress) - container.top) + 'px';
    style.width = mix(from.width, to.width, progress) + 'px';
    style.height = mix(from.height, to.height, progress) + 'px';
  }

  window.JKScrollMediaMotion = Object.freeze({edgeRamp, mix, place, reset, animateFlight});
})();
