/* Mini-lab plugin contract
   AuraLabs.register(type, (el, lab, api) => optionalCleanup)
   api = { t({en,hi}), complete(points, maxPoints), notify(message) }
   The shared host (title, subject tag, instructions, reset, score) lives in app.js. */
(function () {
  const types = {};
  window.AuraLabs = { register(type, mount) { types[type] = mount; }, get(type) { return types[type]; } };
  const h = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tx = (en, hi) => ({ en, hi });

  window.AuraLabs.register('ohm', (el, lab, api) => {
    let next = 0, tries = 0;
    el.innerHTML = `
      <svg class="svg-lab" viewBox="0 0 320 180" role="img" aria-label="Circuit">
        <path d="M135 140H60V60H135M185 60H260V140H185" fill="none" stroke="currentColor" stroke-width="4"/>
        <circle id="glow" cx="160" cy="60" r="46" fill="#fbbf24" opacity="0"/>
        <circle id="bulb" cx="160" cy="60" r="25" fill="#64748b" stroke="currentColor" stroke-width="3"/>
        <path d="M135 124V156M150 132V148M170 124V156M185 132V148" stroke="currentColor" stroke-width="4"/>
        <text id="amp" x="160" y="108" text-anchor="middle" fill="currentColor" font-size="20" font-weight="700"></text>
      </svg>
      <label>V = <b id="vv"></b> V<input type="range" id="v" min="1" max="12" value="6"></label>
      <label>R = <b id="rv"></b> Ω<input type="range" id="r" min="1" max="24" value="6"></label>
      <p id="goal" class="feedback"></p>
      <button class="btn primary block" id="check" type="button">${h(api.t(tx('Check target', 'लक्ष्य जाँचें')))}</button>`;
    const q = (s) => el.querySelector(s);
    const current = () => q('#v').value / q('#r').value;
    function draw() {
      const i = current(), power = Math.min(1, i / 3);
      q('#vv').textContent = q('#v').value; q('#rv').textContent = q('#r').value;
      q('#amp').textContent = 'I = V/R = ' + i.toFixed(2) + ' A';
      q('#glow').setAttribute('opacity', (power * 0.6).toFixed(2));
      q('#bulb').setAttribute('fill', power > 0.6 ? '#fde047' : power > 0.3 ? '#fbbf24' : power > 0.1 ? '#b45309' : '#64748b');
    }
    function goal() {
      const n = lab.targets.length;
      q('#goal').textContent = next < n
        ? api.t(tx(`Target ${next + 1}/${n}: make I = ${lab.targets[next]} A`, `लक्ष्य ${next + 1}/${n}: I = ${lab.targets[next]} A बनाएँ`))
        : api.t(tx('All targets reached!', 'सभी लक्ष्य पूरे!'));
      q('#check').disabled = next >= n;
    }
    el.oninput = draw;
    q('#check').onclick = () => {
      tries++;
      if (Math.abs(current() - lab.targets[next]) > 0.001) { api.notify(api.t(tx('Not yet. I = V ÷ R', 'अभी नहीं। I = V ÷ R'))); return; }
      next++; api.notify(api.t(tx('Correct!', 'सही!'))); goal();
      if (next === lab.targets.length) api.complete(Math.max(10, 30 - 2 * (tries - next)), 30);
    };
    draw(); goal();
  });

  window.AuraLabs.register('ph', (el, lab, api) => {
    const colours = ['#b91c1c', '#dc2626', '#ef4444', '#f97316', '#fb923c', '#facc15', '#bef264', '#22c55e', '#14b8a6', '#0ea5e9', '#2563eb', '#4f46e5', '#6d28d9', '#7e22ce', '#581c87'];
    const kinds = [tx('Acid', 'अम्ल'), tx('Neutral', 'उदासीन'), tx('Base', 'क्षार')];
    const kindOf = (ph) => (ph < 7 ? 0 : ph > 7 ? 2 : 1);
    const done = {};
    let current = -1, score = 0;
    el.innerHTML = `
      <div class="row">${lab.samples.map((s, i) => `<button type="button" class="btn" data-s="${i}">${h(api.t(s[0]))}</button>`).join('')}</div>
      <div class="strip"><i></i></div>
      <div class="ph-scale">${colours.map((c, i) => `<span style="background:${c}">${i}</span>`).join('')}</div>
      <div class="row" id="kinds" hidden>${kinds.map((k, i) => `<button type="button" class="btn" data-k="${i}">${h(api.t(k))}</button>`).join('')}</div>
      <p class="feedback" id="out">${h(api.t(tx('Choose a sample.', 'नमूना चुनें।')))}</p>`;
    const strip = el.querySelector('.strip'), out = el.querySelector('#out'), row = el.querySelector('#kinds');
    el.onclick = (e) => {
      const s = e.target.closest('[data-s]'), k = e.target.closest('[data-k]');
      if (s) {
        current = +s.dataset.s;
        strip.classList.remove('dip'); void strip.offsetWidth;
        strip.firstElementChild.style.background = colours[lab.samples[current][1]];
        strip.classList.add('dip');
        row.hidden = !!done[current];
        out.className = 'feedback';
        out.textContent = done[current] || api.t(tx('Acid, neutral or base?', 'अम्ल, उदासीन या क्षार?'));
      } else if (k && current >= 0 && !done[current]) {
        const [name, ph] = lab.samples[current], ok = +k.dataset.k === kindOf(ph);
        if (ok) score++;
        done[current] = `${ok ? '✅' : '❌'} ${api.t(name)}: pH ≈ ${ph}, ${api.t(kinds[kindOf(ph)])}`;
        out.textContent = done[current]; out.className = 'feedback' + (ok ? '' : ' no'); row.hidden = true;
        el.querySelector(`[data-s="${current}"]`).classList.add('primary');
        if (Object.keys(done).length === lab.samples.length) api.complete(score * 5, lab.samples.length * 5);
      }
    };
  });

  window.AuraLabs.register('scenario', (el, lab, api) => {
    let index = 0, score = 0;
    const max = lab.scenarios.length * 20;
    const button = (attr, i, text) => `<button type="button" class="btn opt block" ${attr}="${i}">${h(api.t(text))}</button>`;
    function render() {
      const sc = lab.scenarios[index];
      if (!sc) { el.innerHTML = `<p>${h(api.t(tx('Drill complete.', 'अभ्यास पूरा।')))}</p>`; api.complete(score, max); return; }
      const order = sc.steps.map((_, i) => i).sort(() => Math.random() - 0.5);
      let step = 0, mistakes = 0;
      el.innerHTML = `<h3>${index + 1}/${lab.scenarios.length}: ${h(api.t(sc.title))}</h3><ol></ol>
        <div id="pool">${order.map((i) => button('data-i', i, sc.steps[i])).join('')}</div>
        <div id="decide" hidden><p><b>${h(api.t(sc.question))}</b></p>${sc.options.map((o, i) => button('data-o', i, o)).join('')}</div>
        <div id="fb" aria-live="polite"></div>`;
      const fb = el.querySelector('#fb');
      const say = (ok, msg) => { fb.className = 'feedback' + (ok ? '' : ' no'); fb.textContent = msg; };
      el.querySelector('#pool').onclick = (e) => {
        const b = e.target.closest('[data-i]');
        if (!b) return;
        if (+b.dataset.i !== step) { mistakes++; say(false, api.t(tx('Another step comes first.', 'पहले कोई और चरण आता है।'))); return; }
        el.querySelector('ol').insertAdjacentHTML('beforeend', `<li>${b.innerHTML}</li>`);
        b.remove(); step++; say(true, api.t(tx('Correct step.', 'सही चरण।')));
        if (step === sc.steps.length) { score += Math.max(0, 10 - 2 * mistakes); el.querySelector('#decide').hidden = false; }
      };
      el.querySelector('#decide').onclick = (e) => {
        const b = e.target.closest('[data-o]');
        if (!b || b.disabled) return;
        const ok = +b.dataset.o === sc.answer;
        if (ok) score += 10; else b.classList.add('wrong');
        el.querySelectorAll('[data-o]').forEach((o) => { o.disabled = true; if (+o.dataset.o === sc.answer) o.classList.add('right'); });
        say(ok, api.t(sc.explain));
        fb.insertAdjacentHTML('afterend', `<button type="button" class="btn primary block" id="next">${h(api.t(tx('Continue', 'आगे बढ़ें')))}</button>`);
        el.querySelector('#next').onclick = () => { index++; render(); };
      };
    }
    render();
  });
})();
