/* Shared scroll response for the showreel and portrait. Placement stays with each section. */
(() => {
  function edgeRamp(distance, span) {
    const t = Math.max(0, Math.min(1, distance / span));
    return t * t * (3 - 2 * t);
  }

  function mix(from, to, progress) {
    return from + (to - from) * progress;
  }

  // Both anchors and the containing block are measured in the same viewport frame.
  function place(element, from, to, container, progress) {
    const style = element.style;
    style.left = (mix(from.left, to.left, progress) - container.left) + 'px';
    style.top = (mix(from.top, to.top, progress) - container.top) + 'px';
    style.width = mix(from.width, to.width, progress) + 'px';
    style.height = mix(from.height, to.height, progress) + 'px';
  }

  window.JKScrollMediaMotion = Object.freeze({edgeRamp, mix, place});
})();
