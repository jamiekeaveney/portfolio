// Persistent Webflow navigation. The emoji is live text, outside the blended layer.
(() => {
  const logo = document.querySelector('.nav_brand');
  const face = document.querySelector('[data-detail="accents"] > :first-child');
  if (!logo || !face) return;
  const motion = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let last, follow, tilt, settle, centre;
  function reset() {
    settle?.kill();
    follow?.tween.kill();
    tilt?.tween.kill();
    last = undefined;
    
    face.style.removeProperty('--lean');
  }
  function move({clientX}) {
    if (!motion.matches) return;
    if (last === undefined) {
      const box = logo.getBoundingClientRect();
      centre = box.left + box.width / 2;
      face.style.marginLeft = (clientX - centre) + 'px';
      if (window.gsap) {
        const duration = parseFloat(getComputedStyle(logo).getPropertyValue('--motion-cursor-duration')) || .35;
        follow = gsap.quickTo(face, 'marginLeft', {duration, ease:'expo.out'});
        tilt = gsap.quickTo(face, '--lean', {duration:.24,ease:'power2.out'});
        settle = gsap.delayedCall(.09, () => tilt(0)).pause();
      }
    } else if (follow) {
      follow(clientX - centre);
      tilt(Math.max(-13,Math.min(13,(clientX-last)*1.6)));
      settle.restart(true);
    } else face.style.marginLeft = (clientX - centre) + 'px';
    last = clientX;
  }
  logo.addEventListener('pointerenter',move);
  logo.addEventListener('pointermove',move);
  logo.addEventListener('pointerleave',reset);
  motion.addEventListener('change',reset);
})();