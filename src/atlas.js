import './atlas.css';
import { stops } from './clinch.js';

function initial(title) {
  const letter = title.charCodeAt(0) - 65;
  const position = `${(letter % 7) * 100 / 6}% ${Math.floor(letter / 7) * 100 / 3}%`;
  return `<span class="atlas-initial" style="background-position:${position}">${title[0]}</span>${title.slice(1)}`;
}

export async function openAtlas(lesson) {
  document.body.className = lesson ? 'atlas settlement' : 'atlas title-screen';
  const url = new URL(location.href);
  const link = (era) => {
    const query = new URLSearchParams();
    if (era) query.set('era', era);
    if (url.searchParams.has('q')) query.set('q', url.searchParams.get('q'));
    return url.pathname + (query.size ? '?' + query : '');
  };
  const home = link(''), granite = link('granite');
  if (!lesson) {
    document.body.innerHTML = `<main class="cover">
      <canvas class="cover-world" aria-hidden="true"></canvas>
      <section class="cover-menu" aria-labelledby="game-title">
        <p class="cover-place">The Magaguadavic River</p>
        <h1 id="game-title">St. George</h1>
        <nav class="era-list" aria-label="Choose an era">
          <a class="plaque era-tile" href="${link('clinch')}"><small>1783–1790</small><strong>Clinch and the lower falls</strong></a>
          <a class="plaque era-tile" href="${granite}"><small>1874–1876</small><strong>The Granite Town years</strong></a>
        </nav>
      </section></main>`;
    const canvas = document.querySelector('.cover-world');
    try {
      const { buildSettlement } = await import('./settlement.js');
      await buildSettlement(canvas, { cover:true });
      canvas.classList.add('ready');
    } catch (error) { console.error(error); }
    return;
  }
  document.body.innerHTML = `<main class="atlas-layout">
    <section class="journal" id="journal" aria-label="Field guide"><div class="atlas-copy"></div></section>
    <figure class="river-plate"><canvas aria-hidden="true"></canvas><figcaption></figcaption></figure></main>`;
  const copy = document.querySelector('.atlas-copy');
  const canvas = document.querySelector('.river-plate canvas');
  const caption = document.querySelector('figcaption');
  let stage, index = 0;
  const answers = new Map();
  let checking = false;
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
  tools.innerHTML = `<a class="plaque home-link" href="${home}">Title menu</a><button class="plaque" data-pause></button><button class="plaque" data-replay>Replay scene</button><button class="plaque" data-journal aria-controls="journal" aria-expanded="true">Hide guide</button>
    <span class="falls-sites" hidden><button class="plaque" data-site="gorge">Inside the Gorge</button><button class="plaque" data-site="mill">Early sawmill</button></span>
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
      world.reframe();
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
      tools.querySelector('.falls-sites').hidden = stage !== 'return';
      if (stage === 'towns') visit('peninsula');
      if (stage === 'return') visit('gorge');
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
