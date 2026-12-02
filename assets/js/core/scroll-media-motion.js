/* Shared scroll response for the showreel and portrait. Placement stays with each section. */
(() => {
  function edgeRamp(distance, span) {
    const t = Math.max(0, Math.min(1, distance / span));
    return t * t * (3 - 2 * t);
  }

  function mix(from, to, progress) {
    return from + (to - from) * progress;
  }

  // Red is neutral. Green samples the pixels along an S-shaped vertical path.
  // A larger displacement near the lower edge gives the trailing corner more travel.
  let mapURL, defs, serial = 0;
  const filters = new WeakMap();
  const ns = 'http://www.w3.org/2000/svg';
  function svg(name, attributes) {
    const node = document.createElementNS(ns, name);
    for (const [key,value] of Object.entries(attributes)) node.setAttribute(key,value);
    return node;
  }
  function rise(element, progress, direction, height) {
    const wave = Math.sin(Math.PI * progress);
    let entry = filters.get(element);
    if (wave < .001 || !height) {
      if (entry) {
        element.style.filter = entry.previous;
        entry.filter.remove();
        filters.delete(element);
      }
      return;
    }
    if (!entry) {
      if (!defs) {
        defs = svg('svg',{width:0,height:0,'aria-hidden':'true'});
        defs.style.position='absolute';
        document.body.append(defs);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 65;
        const ctx = canvas.getContext('2d'), data = ctx.createImageData(65,65);
        for (let y=0;y<65;y++) for (let x=0;x<65;x++) {
          const index = 4*(y*65+x);
          data.data[index] = 128;
          data.data[index+1] = 128 + 126*Math.cos(Math.PI*x/64)*(.35+.65*y/64);
          data.data[index+3] = 255;
        }
        ctx.putImageData(data,0,0);
        mapURL = canvas.toDataURL();
      }
      const id = 'jk-media-rise-'+(++serial);
      const filter = svg('filter',{id,x:'-2%',y:'-25%',width:'104%',height:'150%','color-interpolation-filters':'sRGB'});
      const map = svg('feImage',{href:mapURL,x:0,y:'-25%',width:'100%',height:'150%',preserveAspectRatio:'none',result:'offset'});
      const displacement = svg('feDisplacementMap',{in:'SourceGraphic',in2:'offset',xChannelSelector:'R',yChannelSelector:'G'});
      filter.append(map,displacement);defs.append(filter);
      entry = {filter,displacement,previous:element.style.filter};
      filters.set(element,entry);
      element.style.filter='url(#'+id+')';
    }
    entry.displacement.setAttribute('scale',(direction*wave*height*.34).toFixed(2));
  }
  function animateFlight(element, duration, direction) {
    if (!element || !duration || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const clock = {progress:0}, height=element.offsetHeight;
    const restore = () => rise(element,0,direction,height);
    return gsap.to(clock,{progress:1,duration,ease:'none',onUpdate(){
      rise(element,clock.progress,direction,height);
    },onComplete:restore,onInterrupt:restore});
  }

  // Both anchors and the containing block are measured in the same viewport frame.
  function place(element, from, to, container, progress, media = element) {
    const style = element.style;
    rise(media,progress,from.width < to.width ? 1 : -1,mix(from.height,to.height,progress));
    style.left = (mix(from.left, to.left, progress) - container.left) + 'px';
    style.top = (mix(from.top, to.top, progress) - container.top) + 'px';
    style.width = mix(from.width, to.width, progress) + 'px';
    style.height = mix(from.height, to.height, progress) + 'px';
  }

  window.JKScrollMediaMotion = Object.freeze({edgeRamp, mix, place, rise, animateFlight});
})();
