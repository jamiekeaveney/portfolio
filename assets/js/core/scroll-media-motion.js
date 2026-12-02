/* Shared scroll response for the showreel and portrait. Placement stays with each section. */
(() => {
  function edgeRamp(distance, span) {
    const t = Math.max(0, Math.min(1, distance / span));
    return t * t * (3 - 2 * t);
  }

  function mix(from, to, progress) {
    return from + (to - from) * progress;
  }

  function bend(progress, height, direction = 1) {
    const wave = Math.sin(Math.PI * progress);
    if (wave < .001 || height <= 0) return '';
    const depth = direction * wave * .19 / height;
    return 'matrix3d(1,0,0,0,0,1,0,' + depth + ',0,0,1,0,0,0,0,1)';
  }

  function animateFlight(element, duration, direction) {
    if (!element || !duration || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const previous = element.style.transform;
    const height = element.offsetHeight;
    const clock = {progress:0};
    const restore = () => {element.style.transform = previous};
    return gsap.to(clock,{progress:1,duration,ease:'none',onUpdate(){
      element.style.transform = [previous === 'none' ? '' : previous, bend(clock.progress,height,direction)].join(' ').trim();
    },onComplete:restore,onInterrupt:restore});
  }

  // Both anchors and the containing block are measured in the same viewport frame.
  function place(element, from, to, container, progress) {
    const style = element.style;
    style.transform = bend(progress, mix(from.height,to.height,progress), from.width < to.width ? 1 : -1);
    style.left = (mix(from.left, to.left, progress) - container.left) + 'px';
    style.top = (mix(from.top, to.top, progress) - container.top) + 'px';
    style.width = mix(from.width, to.width, progress) + 'px';
    style.height = mix(from.height, to.height, progress) + 'px';
  }

  window.JKScrollMediaMotion = Object.freeze({edgeRamp, mix, place, animateFlight});
})();
