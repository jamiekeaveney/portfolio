/* Enhancements use the current Webflow collection, including its project links and responsive images. */
(() => {
  function photograph(source, className) {
    const img = document.createElement('img');
    img.className = className;
    img.alt = '';
    img.sizes = '100vw';
    img.decoding = 'async';
    if (source.srcset) img.srcset = source.srcset;
    img.src = source.currentSrc || source.src;
    return img;
  }

  function buildCover(page) {
    const hero = page.querySelector('.home_hero_text');
    if (!hero || hero.querySelector('.cinema-cover')) return;
    const entries = Array.from(page.querySelectorAll('.home_card_wrap')).map(card => ({
      link: card.querySelector('.home_card_visual'),
      image: card.querySelector('.home_card_visual img'),
      name: card.querySelector('.project_card_name')?.textContent.trim(),
      client: card.querySelector('.project_card_client')?.textContent.trim()
    })).filter(entry => entry.link && entry.image && entry.name);
    if (!entries.length) return;
    const cover = document.createElement('div');
    cover.className = 'cinema-cover';
    const bar = document.createElement('div');
    bar.className = 'cinema-strip';
    const label = document.createElement('span');
    label.className = 'cinema-label';
    label.textContent = 'Featured work';
    const group = document.createElement('div');
    group.className = 'cinema-choices';
    group.setAttribute('role','group');
    group.setAttribute('aria-label','Choose featured artwork');
    const project = document.createElement('a');
    project.className = 'cinema-project';
    const selects = [];
    let frame;
    function select(index) {
      const entry = entries[index];
      const next = photograph(entry.image, 'cinema-frame');
      if (frame) frame.replaceWith(next); else cover.append(next);
      frame = next;
      project.textContent = entry.name + ' ↗';
      project.href = entry.link.href;
      project.setAttribute('aria-label','View ' + entry.name);
      selects.forEach((button, i) => button.setAttribute('aria-pressed',String(i === index)));
    }
    entries.forEach((entry,index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = String(index+1).padStart(2,'0');
      button.setAttribute('aria-label','Show ' + entry.name);
      button.addEventListener('click',() => select(index));
      selects.push(button);
      group.append(button);
    });
    bar.append(label, group, project);
    select(0);
    hero.prepend(cover);
    hero.append(bar);
  }

  function mount(page) {
    buildCover(page);
    const header = page.querySelector('.is-editorial-header');
    const portrait = header?.querySelector('.editorial_hero_media img');
    if (portrait && !header.querySelector('.cinema-editorial-image')) {
      header.prepend(photograph(portrait,'cinema-editorial-image'));
    }
    const hero = page.querySelector('.project_hero_wrap');
    const photo = page.querySelector('.case_media_rail img, [data-case-media-rail] img');
    if (hero && photo && !hero.querySelector('.cinema-case-image')) {
      hero.prepend(photograph(photo,'cinema-case-image'));
    }
  }

  function init() {
    document.querySelectorAll('[data-barba="container"]').forEach(mount);
    const wrapper = document.querySelector('[data-barba="wrapper"]') || document.body;
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node.nodeType === 1 && node.matches('[data-barba="container"]')) mount(node);
      }
    }).observe(wrapper,{childList:true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
