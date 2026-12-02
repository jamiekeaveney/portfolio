/* A viewport-sized distortion pass. The backdrop is sampled only during fast wheel input. */
(() => {
  const desktop = matchMedia('(min-width:62rem) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const ns = 'http://www.w3.org/2000/svg';
  let overlay, filterNode, mapImage, displacement, frame, lastWheel = -Infinity, previous, measuredAt = 0, lastY = scrollY, edgePath, strength = 0, target = 0;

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
    const sides = svgNode('svg', {viewBox:'0 0 1000 1000',preserveAspectRatio:'none','aria-hidden':'true'});
    sides.classList.add('scroll_pinch_edges');
    edgePath = svgNode('path', {fill:'#242424'});
    sides.append(edgePath);
    overlay.append(svg,sides);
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
    const dt = Math.max(0, Math.min(now - previous, 60));
    previous = now;
    if (now - measuredAt > 70) target = 0;
    strength += (target - strength) * (1 - Math.exp(-dt / (target > strength ? 95 : 135)));
    if (!target && strength < .012) return stop();
    const scale = document.documentElement.clientWidth * .23 * strength;
    displacement.setAttribute('scale', scale.toFixed(2));
    // Cover reflected backdrop samples beyond the real viewport with the transition grey.
    const width = document.documentElement.clientWidth;
    const left = [], right = [];
    for (let step = 0; step <= 24; step++) {
      const t = step / 24;
      const offset = scale * 4 * t * (1 - t);
      const inset = 500 * offset / (width + offset);
      left.push(inset.toFixed(2) + ' ' + 1000*t);
      right.push((1000-inset).toFixed(2) + ' ' + 1000*t);
    }
    edgePath.setAttribute('d','M0 0 L'+left.join(' L')+' L0 1000Z M1000 0 L'+right.join(' L')+' L1000 1000Z');
    frame = requestAnimationFrame(paint);
  }
  function moved(distance) {
    const now = performance.now();
    if (!Number.isFinite(distance) || Math.abs(distance) < .01 || !desktop.matches || now-lastWheel > 450 || document.documentElement.matches('[data-loader-active],[data-transitioning]')) return;
    const dt = Math.max(8, Math.min(42,now-measuredAt));
    measuredAt = now;
    const speed = Math.abs(distance)/dt;
    target = Math.min(1,Math.max(0,(speed-2.15)/5.5));
    if (!target || frame) return;
    if (!overlay) build();
    for (const node of [filterNode, mapImage]) {
      node.setAttribute('width', document.documentElement.clientWidth);
      node.setAttribute('height', innerHeight);
    }
    overlay.hidden = false;
    previous = now;
    frame = requestAnimationFrame(paint);
  }
  if (!CSS.supports('backdrop-filter','url("#jk-scroll-pinch")')) return;
  window.addEventListener('wheel',event=>{if (!event.ctrlKey) lastWheel=performance.now()}, {passive:true,capture:true});
  window.addEventListener('scroll',()=>{
    const y = Math.max(0,Math.min(scrollY,document.documentElement.scrollHeight-innerHeight));
    const distance = y-lastY;
    lastY = y;
    if (distance) moved(distance);
  }, {passive:true});
  window.JKScrollPinch = {moved};
  desktop.addEventListener('change',stop);
  document.addEventListener('visibilitychange',stop);
})();
