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
  const flights = new WeakMap();
  const peakScale = 1.4;

  // Stretch along the flight vector and compress across it. A small signed shear
  // lets the trailing edge follow the leading edge without rotating the caption.
  function pose(dx, dy, sign) {
    const length = Math.hypot(dx, dy) || 1;
    const x = dx / length, y = dy / length;
    const cross = 1 / peakScale, difference = peakScale - cross;
    const lean = sign * .18;
    return 'matrix(' + [
      cross + difference*x*x - lean*x*y, difference*x*y - lean*y*y,
      difference*x*y + lean*x*x, cross + difference*y*y + lean*x*y, 0, 0
    ].join(',') + ')';
  }
  function reset(element) {
    const spring = springs.get(element);
    if (!spring) return;
    cancelAnimationFrame(spring.frame);
    spring.effect.cancel();
    springs.delete(element);
  }

  function stretch(element, progress, velocity, dx, dy) {
    if (progress <= 0 || progress >= 1) return reset(element);
    const target = Math.min(1, Math.abs(velocity) / 2800) * Math.sign(velocity);
    let spring = springs.get(element);
    if (!spring) {
      if (Math.abs(target) < .001) return;
      // Add to the existing FLIP transform without changing layout or duplicating video.
      const effect = element.animate([
        {transform:pose(dx, dy, -1)}, {transform:'matrix(1,0,0,1,0,0)'},
        {transform:pose(dx, dy, 1)}
      ], {duration:2000,fill:'both',composite:'add'});
      effect.pause(); effect.currentTime = 1000;
      spring = {amount:0, effect, last:performance.now()};
      springs.set(element, spring);
      function tick(now) {
        const dt = Math.min(50, Math.max(0, now - spring.last));
        spring.last = now;
        const goal = now - spring.updated < 65 ? spring.target : 0;
        spring.amount += (goal - spring.amount) * (1 - Math.exp(-dt / (goal ? 35 : 85)));
        if (!goal && Math.abs(spring.amount) < .001) return reset(element);
        spring.effect.currentTime = 1000 * (1 + spring.amount * spring.envelope);
        spring.frame = requestAnimationFrame(tick);
      }
      spring.frame = requestAnimationFrame(tick);
    }
    spring.envelope = Math.sin(Math.PI * progress) ** 2;
    spring.target = target;
    spring.updated = performance.now();
  }
  function animateFlight(element, duration, direction, dx = .75, dy = 1) {
    if (!element || !duration || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    flights.get(element)?.kill();
    const clock = {progress:0};
    const finish = () => {reset(element);flights.delete(element);};
    const tween = gsap.to(clock,{progress:1,duration,ease:'none',onUpdate(){
      stretch(element,clock.progress,direction * 2800,dx,dy);
    },onComplete:finish,onInterrupt:finish});
    flights.set(element,tween);
    return tween;
  }

  // Both anchors and the containing block are measured in the same viewport frame.
  function place(element, from, to, container, progress, media = element, velocity = 0) {
    const style = element.style;
    const dx = to.left - from.left + (to.width - from.width) / 2;
    const dy = to.top - from.top + (to.height - from.height) / 2;
    stretch(media, progress, velocity, dx, dx || dy ? dy : 1);
    style.left = (mix(from.left, to.left, progress) - container.left) + 'px';
    style.top = (mix(from.top, to.top, progress) - container.top) + 'px';
    style.width = mix(from.width, to.width, progress) + 'px';
    style.height = mix(from.height, to.height, progress) + 'px';
  }

  window.JKScrollMediaMotion = Object.freeze({edgeRamp, mix, place, reset, animateFlight});
})();
