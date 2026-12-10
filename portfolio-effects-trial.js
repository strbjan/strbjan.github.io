(() => {
  const params=new URLSearchParams(location.search);
  if (['studio','heat'].includes(params.get('background')) || params.get('effects') !== 'trial') return;
  const tabs = [...document.querySelectorAll('.desk-choices [data-case]')];
  const work = document.querySelector('.home-projects .section-bar');
  if (!tabs.length || !work) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = 'portfolio-effects-trial.css?v=2';
  css.addEventListener('load',init,{once:true});
  document.head.append(css);
  function init(){
    document.documentElement.dataset.effects = 'trial';
    const de = document.documentElement.lang === 'de';
    const strip = document.createElement('div');
    strip.className = 'trial-strip';
    strip.innerHTML = '<div class="trial-label"><strong>EFFECTS TRIAL</strong><span></span></div><div class="trial-trace" aria-hidden="true"></div><button type="button"></button>';
    const trace = strip.querySelector('.trial-trace');
    const replay = strip.querySelector('button');
    strip.querySelector('.trial-label span').textContent = de ? 'Projekt wählen oder Puls wiederholen.' : 'Pick a project or replay the pulse.';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const replayLabel = () => {
      replay.disabled = reduced.matches;
      replay.textContent = reduced.matches ? (de?'Statisch':'Static') : (de?'Puls wiederholen':'Replay pulse');
    };
    reduced.addEventListener('change',replayLabel);
    replayLabel();
    tabs[0].parentElement.after(strip);
    replay.addEventListener('click',()=>{initial=false;show();});
    const ns = 'http://www.w3.org/2000/svg';
    const motifs = new Map([
      ['labrelay', ['M3 19H18V9H31V29H45V19H69', [[3,19],[31,9],[45,29],[69,19]]]],
      ['linienlage', ['M4 28H20L32 16H49L59 6H69', [[4,28],[20,28],[32,16],[49,16],[59,6],[69,6]]]],
      ['applydesk', ['M4 7H20V31H4ZM28 7H44V31H28ZM52 7H68V31H52ZM11 15H35L59 23', [[11,15],[35,15],[59,23]]]]
    ]);
    let last = '', initial = true;
    function show() {
      const key = tabs.find(tab => tab.getAttribute('aria-selected') === 'true')?.dataset.case;
      if (!motifs.has(key)) return;
      if (!document.querySelector('#desk-' + key)) return;
      const [line, points] = motifs.get(key);
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('class', 'trial-pulse trial-pulse-' + key);
      svg.setAttribute('viewBox', '0 0 74 38');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d',line); path.setAttribute('pathLength','1');
      svg.append(path);
      for(const [x,y] of points){
        const dot = document.createElementNS(ns,'circle');
        dot.setAttribute('cx',x);dot.setAttribute('cy',y);dot.setAttribute('r','2');
        svg.append(dot);
      }
      trace.replaceChildren(svg); last = key;
    }
    const getCurrent = () => tabs.find(tab => tab.getAttribute('aria-selected') === 'true')?.dataset.case;
    const tabObserver = new MutationObserver(() => {
      if(getCurrent() !== last){ initial=false;show(); }
    });
    tabs.forEach(tab => {
      tabObserver.observe(tab,{attributes:true,attributeFilter:['aria-selected']});
      tab.addEventListener('click', event=>{
        if(!event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && getCurrent()===last){ initial=false;show(); }
      });
    });
    const first = new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){first.disconnect();if(initial){initial=false;show();}}
    },{threshold:.18});
    first.observe(tabs[0].closest('.case-desk'));
    const ember = new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){work.classList.add('trial-ember');ember.disconnect();}
    },{threshold:.3});
    work.classList.add('trial-ember-edge');
    ember.observe(work);
  }
})();
