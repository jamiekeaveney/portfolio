/* A viewport-sized distortion pass. The backdrop is sampled only during fast wheel input. */
(() => {
  const desktop = matchMedia('(min-width:62rem) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const ns = 'http://www.w3.org/2000/svg';
  let overlay, filterNode, mapImage, displacement, frame, lastWheel = -Infinity, previous, measuredAt = 0, lastY = scrollY, flood, gallery, maps, strength = 0, target = 0;

  function svgNode(name, attributes) {
    const node = document.createElementNS(ns, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  }

  function makeMap(horizontal) {
    // Red encodes the horizontal sample offset. Green is neutral throughout.
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 65;
    const context = canvas.getContext('2d');
    const map = context.createImageData(65, 65);
    for (let y = 0; y < 65; y++) {
      const curve = 1 - ((y - 32) / 32) ** 2;
      for (let x = 0; x < 65; x++) {
        const offset = (65 * y + x) * 4;
        map.data[offset] = horizontal ? 128 : 128 + 127 * (x - 32) / 32 * curve;
        map.data[offset + 1] = horizontal ? 128 + 127 * (y-32)/32 * (1-((x-32)/32)**2) : 128;
        map.data[offset + 3] = 255;
      }
    }
    context.putImageData(map, 0, 0);
    return canvas.toDataURL();
  }
  function build() {
    maps = [makeMap(false),makeMap(true)];
    const svg = svgNode('svg', {width:0,height:0,'aria-hidden':'true'});
    filterNode = svgNode('filter', {id:'jk-scroll-pinch',x:0,y:0,width:innerWidth,height:innerHeight,filterUnits:'userSpaceOnUse',primitiveUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'});
    mapImage = svgNode('feImage', {href:maps[0],x:0,y:0,width:innerWidth,height:innerHeight,preserveAspectRatio:'none',result:'offset'});
    displacement = svgNode('feDisplacementMap', {in:'cropped',in2:'offset',xChannelSelector:'R',yChannelSelector:'G',scale:0});
    const crop = svgNode('feComposite',{in:'SourceGraphic',in2:'offset',operator:'in',result:'cropped'});
    displacement.setAttribute('result','warped');
    flood = svgNode('feFlood',{result:'matte'});
    const merge = svgNode('feMerge',{});
    merge.append(svgNode('feMergeNode',{in:'matte'}),svgNode('feMergeNode',{in:'warped'}));
    filterNode.append(mapImage,crop,displacement,flood,merge);
    svg.append(filterNode);
    svg.style.position='absolute';
    svg.style.pointerEvents='none';
    document.body.append(svg);
    overlay = document.createElement('div');
    overlay.className = 'scroll_pinch';
    overlay.setAttribute('aria-hidden','true');
    overlay.hidden = true;
    document.body.append(overlay);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    strength = target = 0;
    if (overlay) overlay.hidden = true;
    if(gallery) gallery.style.removeProperty("filter");
    gallery=null;
  }
  function paint(now) {
    if (document.hidden || document.documentElement.hasAttribute('data-transitioning')) return stop();
    const dt = Math.max(0, Math.min(now - previous, 60));
    previous = now;
    if (now - measuredAt > 70) target = 0;
    strength += (target - strength) * (1 - Math.exp(-dt / (target > strength ? 95 : 135)));
    if (!target && strength < .012) return stop();
    const scale = (gallery ? innerHeight*.21 : document.documentElement.clientWidth*.19) * strength;
    displacement.setAttribute('scale', scale.toFixed(2));
    frame = requestAnimationFrame(paint);
  }
  function moved(distance, gallerySurface = null) {
    const now = performance.now();
    if (!Number.isFinite(distance) || Math.abs(distance) < .01 || !desktop.matches || now-lastWheel > 450 || document.documentElement.matches('[data-loader-active],[data-transitioning]')) return;
    if (frame && gallery !== gallerySurface) stop();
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
    gallery = gallerySurface;
    mapImage.setAttribute('href',maps[gallery ? 1 : 0]);
    flood.setAttribute('flood-color',document.documentElement.dataset.themeStatus === 'light' ? '#e5e5e2' : '#242424');
    flood.setAttribute('flood-opacity',gallery ? 0 : 1);
    overlay.hidden = Boolean(gallery);
    if(gallery) gallery.style.filter = 'url(#jk-scroll-pinch)';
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
