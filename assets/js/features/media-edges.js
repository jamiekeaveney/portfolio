/* A viewport-sized distortion pass. The backdrop is sampled only during fast wheel input. */
(() => {
  const desktop = matchMedia('(min-width:62rem) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const ns = 'http://www.w3.org/2000/svg';
  let overlay, filterNode, mapImage, displacement, frame, lastWheel, previous, strength = 0, target = 0;

  function svgNode(name, attributes) {
    const node = document.createElementNS(ns, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  }

  function build() {
    // Red encodes the horizontal sample offset. Green is neutral throughout.
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 65;
    const context = canvas.getContext('2d');
    const map = context.createImageData(65, 65);
    for (let y = 0; y < 65; y++) {
      const curve = 1 - ((y - 32) / 32) ** 2;
      for (let x = 0; x < 65; x++) {
        const offset = (65 * y + x) * 4;
        map.data[offset] = 128 + 127 * (x - 32) / 32 * curve;
        map.data[offset + 1] = 128;
        map.data[offset + 3] = 255;
      }
    }
    context.putImageData(map, 0, 0);
    const svg = svgNode('svg', {width:0,height:0,'aria-hidden':'true'});
    filterNode = svgNode('filter', {id:'jk-scroll-pinch',x:0,y:0,width:innerWidth,height:innerHeight,filterUnits:'userSpaceOnUse',primitiveUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'});
    mapImage = svgNode('feImage', {href:canvas.toDataURL(),x:0,y:0,width:innerWidth,height:innerHeight,preserveAspectRatio:'none',result:'offset'});
    displacement = svgNode('feDisplacementMap', {in:'SourceGraphic',in2:'offset',xChannelSelector:'R',yChannelSelector:'G',scale:0});
    filterNode.append(mapImage, displacement);
    svg.append(filterNode);
    overlay = document.createElement('div');
    overlay.className = 'scroll_pinch';
    overlay.setAttribute('aria-hidden','true');
    overlay.hidden = true;
    overlay.append(svg);
    document.body.append(overlay);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    strength = target = 0;
    if (overlay) overlay.hidden = true;
  }
  function paint(now) {
    if (document.hidden || document.documentElement.hasAttribute('data-transitioning')) return stop();
    const dt = Math.min(now - previous, 60);
    previous = now;
    if (now - lastWheel > 52) target = 0;
    strength += (target - strength) * (1 - Math.exp(-dt / (target ? 45 : 55)));
    if (!target && strength < .012) return stop();
    displacement.setAttribute('scale', (Math.min(innerWidth * .135, 165) * strength).toFixed(2));
    frame = requestAnimationFrame(paint);
  }
  function wheel(event) {
    if (event.ctrlKey || !desktop.matches || document.documentElement.matches('[data-loader-active],[data-transitioning]')) return;
    const now = performance.now();
    const pixels = Math.max(Math.abs(event.deltaX), Math.abs(event.deltaY)) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    const speed = pixels / Math.max(12, Math.min(32, now - (lastWheel || 0)));
    lastWheel = now;
    target = Math.min(1, Math.max(0, (speed - 2.4) / 8));
    if (!target || frame) return;
    if (!overlay) build();
    for (const node of [filterNode, mapImage]) {
      node.setAttribute('width', innerWidth);
      node.setAttribute('height', innerHeight);
    }
    overlay.hidden = false;
    previous = now;
    frame = requestAnimationFrame(paint);
  }
  if (!CSS.supports('backdrop-filter','url("#jk-scroll-pinch")')) return;
  window.addEventListener('wheel',wheel,{passive:true});
  desktop.addEventListener('change',stop);
  document.addEventListener('visibilitychange',stop);
})();
