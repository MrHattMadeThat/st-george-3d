import './atlas.css';
import { stops } from './clinch.js';
import { drawRiver } from './river-illustration.js';

function initial(title) {
  const letter = title.charCodeAt(0) - 65;
  const position = `${(letter % 7) * 100 / 6}% ${Math.floor(letter / 7) * 100 / 3}%`;
  return `<span class="atlas-initial" style="background-position:${position}">${title[0]}</span>${title.slice(1)}`;
}

export async function openAtlas(lesson) {
  document.body.className = lesson ? 'atlas settlement' : 'atlas';
  const url = new URL(location.href);
  const link = (era) => {
    const query = new URLSearchParams();
    if (era) query.set('era', era);
    if (url.searchParams.has('q')) query.set('q', url.searchParams.get('q'));
    return url.pathname + (query.size ? '?' + query : '');
  };
  const home = link(''), granite = link('granite');
  document.body.innerHTML = `<header class="atlas-head"><a class="brand" href="${home}"><span class="brand-mark">SG</span><span>ST. GEORGE<small>CHARLOTTE COUNTY · NB</small></span></a>${lesson ? '<a class="plaque home-link" href="'+home+'">← Choose era</a>' : ''}</header>
    <main class="atlas-layout"><section class="journal" id="journal" aria-label="Field guide"><div class="atlas-copy"></div></section>
    <figure class="river-plate"><canvas width="900" height="440" aria-hidden="true"></canvas><figcaption></figcaption></figure></main>`;
  const copy = document.querySelector('.atlas-copy');
  const canvas = document.querySelector('.river-plate canvas');
  const caption = document.querySelector('figcaption');
  let stage = 'menu', start = performance.now(), index = 0;
  const answers = new Map();
  let checking = false;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let last = -Infinity;
  function paint(now) {
    if (!document.hidden && now-last >= 65 && (!motion.matches || last === -Infinity)) {
      drawRiver(canvas, stage, motion.matches ? 10 : (now-start)/1000);
      last = now;
    }
    requestAnimationFrame(paint);
  }
  if (!lesson) {
    requestAnimationFrame(paint);
    copy.innerHTML = `<p class="atlas-date">History of the Magaguadavic</p><h1 aria-label="A river town through time">${initial('A river town')}<br>through time</h1>
      <p class="atlas-intro">Choose an era to explore St. George.</p>
      <a class="plaque era-tile" href="${link('clinch')}"><small>1783–1790 · Settlement</small><strong>Clinch and the lower falls <b>→</b></strong><span>Follow the landing, the first winter and the journey of a town’s name.</span></a>
      <a class="plaque era-tile" href="${granite}"><small>1874–1876 · Industry</small><strong>The Granite Town years <b>→</b></strong><span>Explore the 3D landscape or travel with a block of red granite.</span></a>`;
    caption.textContent = 'The lower Magaguadavic · Illustrated river landscape';
    return;
  }
  document.title = 'Clinch and the lower falls · St. George';
  copy.innerHTML = '<p role="status">Opening the 3D basin…</p>';
  let world;
  try {
    const { buildSettlement } = await import('./settlement.js');
    world = await buildSettlement(canvas);
  } catch (error) {
    console.error(error);
    copy.innerHTML = '<p role="alert">The 3D landscape could not open. Check that WebGL is available, then reload the chapter.</p><button>Try again</button>';
    copy.querySelector('button').onclick = () => location.reload();
    return;
  }
  canvas.setAttribute('aria-label','3D landscape. Drag to orbit, pinch or scroll to zoom.');
  canvas.removeAttribute('aria-hidden');
  const tools = document.createElement('div');
  tools.className = 'scene-tools';
  tools.innerHTML = `<button class="plaque" data-pause></button><button class="plaque" data-replay>Replay scene</button><button class="plaque" data-journal aria-controls="journal" aria-expanded="true">Hide guide</button>
    <span class="settlement-sites" hidden><button class="plaque" data-site="peninsula">St. George · peninsula</button><button class="plaque" data-site="falls">Magaguadavic · falls</button></span>`;
  caption.before(tools);
  const pause = tools.querySelector('[data-pause]');
  const syncPause = () => { pause.textContent = world.paused ? 'Play scene' : 'Pause scene'; };
  syncPause();
  function visit(site) {
    world.visit(site);
    tools.querySelectorAll('[data-site]').forEach(b => b.setAttribute('aria-pressed', b.dataset.site === site));
  }
  tools.onclick = event => {
    if (event.target === pause) world.toggle();
    else if (event.target.hasAttribute('data-replay')) world.replay();
    else if (event.target.hasAttribute('data-journal')) {
      journal.hidden = !journal.hidden;
      document.body.classList.toggle('scene-only',journal.hidden);
      event.target.setAttribute('aria-expanded',String(!journal.hidden));
      event.target.textContent = journal.hidden ? 'Show guide' : 'Hide guide';
    }
    else if (event.target.dataset.site) visit(event.target.dataset.site);
    syncPause();
  };
  const journal = document.querySelector('.journal');
  const tabs = document.createElement('nav');
  tabs.className = 'stop-tabs'; tabs.setAttribute('aria-label','Chapter stops');
  journal.prepend(tabs);
  let reached = 0;
  const stopButtons = stops.map((stop,i) => {
    const b = document.createElement('button');
    b.type='button'; b.textContent=i+1; b.title=stop.title;
    b.setAttribute('aria-label',`Stop ${i+1}. ${stop.title}`);
    b.onclick = () => { index=i; checking=false; render(true); };
    tabs.append(b); return b;
  });
  function render(focus = false) {
    reached = Math.max(reached,index);
    stopButtons.forEach((b,i)=>{
      b.disabled=i>reached;
      if (i===index) b.setAttribute('aria-current','step'); else b.removeAttribute('aria-current');
      b.classList.toggle('completed', answers.get(i) === stops[i].answer);
    });
    const stop = stops[index];
    if (stage !== stop.scene) {
      stage = stop.scene; world.setStage(stage);
      tools.querySelector('.settlement-sites').hidden = stage !== 'towns';
      if (stage === 'towns') visit('peninsula');
    }
    caption.textContent = stop.caption;
    const selected = answers.get(index), correct = selected === stop.answer;
    journal.querySelector('.atlas-actions')?.remove();
    copy.innerHTML = `<p class="atlas-date">${stop.date} <span>· ${index+1} of ${stops.length}</span></p>
      <h1 tabindex="-1" aria-label="${stop.title}">${initial(stop.title)}</h1>
      ${checking ? `<h2 class="atlas-question" tabindex="-1">${stop.question}</h2>
        <div class="atlas-options">${stop.options.map((option,i)=>`<button class="plaque choice" data-choice="${i}" aria-pressed="${selected === i}">${option}</button>`).join('')}</div>
        <p class="answer-note" role="status"></p>` :
        `<p class="atlas-reading">${stop.reading}</p><details><summary>From the archive</summary><p>${stop.source}.</p>${stop.note ? '<p>'+stop.note+'</p>' : ''}</details>`}
      <nav class="atlas-actions" aria-label="Chapter navigation">
        ${checking || index ? '<button class="plaque" data-act="back">← '+(checking?'Reading':'Previous')+'</button>' : ''}
        ${checking && correct && index === stops.length-1 ? '<a class="plaque forward" href="'+granite+'">Enter the granite era →</a>' :
          '<button class="plaque forward" data-act="next" '+(checking && !correct?'disabled':'')+'>'+(checking?'Next reading →':'Check understanding →')+'</button>'}
      </nav>`;
    journal.append(copy.querySelector('.atlas-actions'));
    copy.scrollTop = 0;
    if (checking && selected !== undefined) copy.querySelector('.answer-note').textContent = correct ? stop.why : 'Try again, or return to the reading for a clue.';
    if (focus) copy.querySelector(checking ? '.atlas-question' : 'h1').focus();
  }
  journal.onclick = event => {
    const button = event.target.closest('button');
    if (!button || tabs.contains(button)) return;
    if (button.hasAttribute('data-choice')) {
      const choice = Number(button.dataset.choice);
      answers.set(index, choice);
      copy.querySelectorAll('[data-choice]').forEach((b,i)=>b.setAttribute('aria-pressed', i === choice));
      const correct = choice === stops[index].answer;
      stopButtons[index].classList.toggle('completed',correct);
      copy.querySelector('.answer-note').textContent = correct ? stops[index].why : 'Try again, or return to the reading for a clue.';
      const next = journal.querySelector('.forward');
      if (index === stops.length-1 && correct) {
        const a = document.createElement('a'); a.className='plaque forward'; a.href=granite; a.textContent='Enter the granite era →'; next.replaceWith(a);
      } else if (next.tagName === 'A') {
        render(); copy.querySelectorAll('[data-choice]')[choice].focus();
      } else next.disabled = !correct;
      return;
    }
    if (button.dataset.act === 'back') {
      if (checking) checking = false; else index--;
    } else if (checking) { index++; checking = false; } else checking = true;
    render(true);
  };
  render();
}
