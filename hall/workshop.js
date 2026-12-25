/* Small programs inside the newer project pages. Each one starts when its page first opens. */
window.DEMOS = (() => {
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), num = n => n.toLocaleString('en');
const row = (id, opts, on) => `<div class="row" role="group" id="${id}">` + opts.map((o, i) => `<button type="button" data-i="${i}" aria-pressed="${i === on}">${o}</button>`).join('') + '</div>';
const choose = (box, id, f) => box.querySelector('#' + id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); f(+b.dataset.i); });
/* a picture of a network: nodes [x, y, label, kind, note], links [a, b, label] on a 100 by h grid */
const icon = { r: '<circle r="4.2"/><path d="M-2 0H2M0-2V2"/>', s: '<rect x="-5" y="-2.2" width="10" height="4.4"/><path d="M-3 0H3"/>', p: '<rect x="-3.4" y="-2.6" width="6.8" height="4.4"/><path d="M-2 3.2H2"/>', v: '<rect x="-2.4" y="-3.6" width="4.8" height="7.2"/><path d="M-1.2-1.8H1.2M-1.2 0H1.2"/>' };
const net = (nodes, links, h, label) => `<svg class="net" viewBox="0 0 100 ${h}" role="img" aria-label="${label}">` + links.map(([a, b, t], i) => { const p = nodes[a], q = nodes[b]; return `<line data-l="${i}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>` + (t ? `<text class="d" x="${(p[0] + q[0]) / 2}" y="${(p[1] + q[1]) / 2 - 1.6}">${t}</text>` : ''); }).join('')
  + nodes.map(([x, y, t, k, n], i) => `<g data-n="${i}" transform="translate(${x} ${y})">${icon[k]}<text y="${k === 'v' ? 7.4 : 7}">${t}</text>${n ? `<text class="d" y="${k === 'v' ? 10.6 : 10.2}">${n}</text>` : ''}</g>`).join('') + '</svg>';

return {
api(box) {
  const F = ['name', 'email', 'subject', 'message'], have = { name: true, email: true, subject: true, message: true }; let fault = 0;
  box.innerHTML = `<div class="stack"><p>Fields in the request</p><div class="row" id="apF">${F.map(f => `<button type="button" data-f="${f}" aria-pressed="true">${f}</button>`).join('')}</div><p>What is broken</p>${row('apB', ['Nothing', 'The mail server', 'The database'], 0)}<div class="row"><button type="button" class="go" id="apGo">Send request</button></div><pre id="apOut" aria-live="polite"></pre><ol class="trace" id="apT"></ol></div>`;
  const $ = q => box.querySelector(q);
  const send = () => {
    const bad = !have.name || !have.email || !have.subject, T = [[bad ? 'Name, email or subject is missing' : 'Required fields are there', !bad]]; let s, b;
    if (bad) { s = 400; b = { error: 'Name, Email, and Subject are required' }; }
    else if (fault === 2) { T.push(['Saving to MongoDB failed', false]); s = 500; b = { error: 'Server error' }; }
    else { T.push(['Saved in MongoDB', true]); if (fault === 1) { T.push(['Email could not be sent', false]); s = 502; b = { error: 'Your request was saved, but the notification email could not be sent. Please contact us directly.' }; } else { T.push(['Notification email sent', true]); s = 201; b = { message: 'Request received successfully!' }; } }
    $('#apOut').innerHTML = `<b class="${s === 201 ? 'hi' : 'bad'}">${s}</b> ${esc(JSON.stringify(b, null, 2))}`; $('#apT').innerHTML = T.map(([t, ok]) => `<li class="${ok ? '' : 'bad'}">${t}</li>`).join(''); };
  $('#apF').onclick = e => { const f = e.target.dataset.f; if (!f) return; have[f] = !have[f]; e.target.setAttribute('aria-pressed', have[f]); send(); };
  choose(box, 'apB', i => { fault = i; send(); }); $('#apGo').onclick = send; send();
},
guide(box) {
  box.innerHTML = `<div class="duo"><div class="stack"><label for="gdIn">Notes: # for a heading, - for a point</label><textarea id="gdIn" class="code" spellcheck="false"></textarea></div><div class="paper" id="gdOut" aria-live="polite"></div></div>`;
  const a = box.querySelector('#gdIn'), out = box.querySelector('#gdOut');
  a.value = '# CPU scheduling\nThe scheduler picks which ready process runs next.\n- FCFS: first come, first served\n- SJF: the shortest job goes first\n- Round robin: everyone gets a time slice\n# What to compare\n- Waiting time\n- Turnaround time';
  const draw = () => { let list = false, h = ''; for (const l of a.value.split('\n')) { const li = /^-\s*/.test(l); if (li !== list) { h += li ? '<ul>' : '</ul>'; list = li; } h += li ? `<li>${esc(l.replace(/^-\s*/, ''))}</li>` : /^#/.test(l) ? `<h4>${esc(l.replace(/^#+\s*/, ''))}</h4>` : l.trim() ? `<p>${esc(l)}</p>` : ''; } out.innerHTML = h + (list ? '</ul>' : ''); };
  a.oninput = draw; draw();
},
pharmacy(box) {
  const inv = [['Paracetamol', 12, 25], ['Ibuprofen', 8, 40], ['Aspirin', 15, 18], ['Vitamin C', 20, 55], ['Cough syrup', 5, 62]], sales = ['Aspirin'], q = [['Ibuprofen', 90], ['Vitamin C', 40]], next = [['Aspirin', 75], ['Cough syrup', 30], ['Paracetamol', 95]]; let look = '', k = 0;
  box.innerHTML = `<div class="stack"><div class="scroll"><table class="grid"><thead><tr><th>Medicine</th><th class="n">In stock</th><th class="n">Price, EGP</th><th></th></tr></thead><tbody id="phI"></tbody></table></div><div class="trio"><div><h4>Sales, a stack</h4><p class="dim">Last sale on top</p><ul class="pile" id="phS"></ul></div><div><h4>Customers, a queue</h4><p class="dim">First in, first served</p><ul class="pile" id="phQ"></ul><div class="row"><button type="button" id="phA">Add customer</button><button type="button" id="phD">Serve next</button></div></div></div><div><h4>Medicine names, a search tree</h4><p class="dim" id="phM">Pick a medicine to see how the tree finds it.</p><svg id="phT" class="net" viewBox="0 0 100 50" role="img" aria-label="Binary search tree of medicine names"></svg></div></div>`;
  const $ = s => box.querySelector(s); let root = null; const put = (n, v) => !n ? { v } : (v < n.v ? n.l = put(n.l, v) : n.r = put(n.r, v), n); for (const [n] of inv) root = put(root, n);
  const path = v => { const a = []; let n = root; while (n) { a.push(n.v); if (n.v === v) break; n = v < n.v ? n.l : n.r; } return a; };
  const draw = () => {
    $('#phI').innerHTML = inv.map(([n, c, p], i) => `<tr><td><button type="button" class="plain" data-find="${n}">${n}</button></td><td class="n${c ? '' : ' bad'}">${c}</td><td class="n">${p}</td><td class="n"><button type="button" data-sell="${i}" ${c ? '' : 'disabled'}>Sell one</button></td></tr>`).join('');
    $('#phS').innerHTML = sales.slice(-5).reverse().map((s, i) => `<li${i ? '' : ' class="on"'}>${s}</li>`).join('') || '<li class="dim">No sales yet</li>';
    $('#phQ').innerHTML = q.map(([n, r], i) => `<li${i ? '' : ' class="on"'}>${n}, rated ${r}${r < 50 ? '<span class="bad">asked for feedback</span>' : ''}</li>`).join('') || '<li class="dim">The queue is empty</li>';
    const on = look ? path(look) : []; let o = '', t = ''; const walk = (n, x, y, w, px, py) => { if (!n) return; const h = on.includes(n.v); if (px !== undefined) o += `<line class="${h ? 'on' : ''}" x1="${px}" y1="${py}" x2="${x}" y2="${y}"/>`; t += `<g class="${h ? 'on' : ''}" transform="translate(${x} ${y})"><circle r="2"/><text y="-3.6">${n.v}</text></g>`; walk(n.l, x - w, y + 13, w * .56, x, y); walk(n.r, x + w, y + 13, w * .56, x, y); };
    walk(root, 58, 8, 24); $('#phT').innerHTML = o + t; $('#phM').textContent = look ? `${look} found in ${on.length} ${on.length > 1 ? 'steps' : 'step'}: ${on.join(', then ')}.` : 'Pick a medicine to see how the tree finds it.'; };
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.sell) { const m = inv[b.dataset.sell]; if (m[1]) { m[1]--; sales.push(m[0]); } } else if (b.dataset.find) look = b.dataset.find; else if (b.id === 'phA') q.push(next[k++ % 3]); else if (b.id === 'phD') q.shift(); const s = b.dataset.sell, f = b.dataset.find; draw(); const again = s ? box.querySelector(`[data-sell="${s}"]`) : f ? box.querySelector(`[data-find="${f}"]`) : null; again && again.focus({ preventScroll: true }); });
  look = 'Cough syrup'; draw();
},
admission(box) {
  const C = [['Medicine', 380, 150000, 12], ['Physical Therapy', 370, 100000, 10], ['Engineering', 350, 55000, 10], ['Computer and AI', 320, 55000, 8], ['Languages and Translation', 310, 45000, 8], ['Business Management', 285, 40000, 8]];
  box.innerHTML = `<div class="stack"><div><label for="adA">Age: <b id="adAv"></b></label><input type="range" id="adA" min="14" max="25" value="18"></div><div><label for="adG">Grade: <b id="adGv"></b></label><input type="range" id="adG" min="150" max="410" value="334"></div><p class="verdict" id="adM" aria-live="polite"></p><ul class="bars" id="adC"></ul></div>`;
  const $ = s => box.querySelector(s), draw = () => { const a = +$('#adA').value, g = +$('#adG').value, ok = a >= 17 && g >= 205, n = C.filter(c => g >= c[1]).length; $('#adAv').textContent = a; $('#adGv').textContent = g;
    $('#adM').textContent = a < 17 ? 'Sorry, you are under 17 years old.' : g < 205 ? 'Sorry, you are not qualified. The minimum is 205.' : n ? `Eligible to apply. The grade meets the minimum of ${n} of 6 colleges.` : 'Eligible to apply, but the grade is below every college minimum.'; $('#adM').className = 'verdict' + (ok ? '' : ' bad');
    $('#adC').innerHTML = C.map(([t, m, c, s]) => { const in_ = ok && g >= m; return `<li class="${in_ ? 'on' : ''}"><span><b>${t}</b><i>from ${m}</i></span><em style="width:${(m - 150) / 2.6}%"></em><small>${num(c)} a year, ${s} semesters</small></li>`; }).join(''); };
  $('#adA').oninput = $('#adG').oninput = draw; draw();
},
bill(box) {
  const I = [['days', 'Days', 3, 1, 14], ['rooms', 'Rooms, 500 a day', 2, 0, 20], ['cars', 'Cars, 500 a day', 1, 0, 20], ['breakfast', 'Breakfasts, 50', 4, 0, 40], ['lunch', 'Lunches, 100', 2, 0, 40], ['dinner', 'Dinners, 120', 2, 0, 40]], v = Object.fromEntries(I.map(i => [i[0], i[2]])); let spa = 1; const S = [['No spa', 0], ['Body and mind', 100], ['Blossom spa', 200], ['Massage paradise', 300]];
  box.innerHTML = `<div class="duo"><div class="stack">${I.map(([k, t]) => `<div class="step"><span>${t}</span><button type="button" data-k="${k}" data-d="-1" aria-label="Fewer: ${t}">−</button><output id="bl_${k}"></output><button type="button" data-k="${k}" data-d="1" aria-label="More: ${t}">+</button></div>`).join('')}${row('blS', S.map(s => s[0]), 1)}</div><dl class="facts bill" id="blO" aria-live="polite"></dl></div>`;
  const draw = () => { for (const i of I) box.querySelector('#bl_' + i[0]).textContent = v[i[0]]; const L = [['Rooms', v.rooms * 500 * v.days], ['Cars', v.cars * 500 * v.days], ['Meals', v.breakfast * 50 + v.lunch * 100 + v.dinner * 120], ['Spa', S[spa][1]]]; box.querySelector('#blO').innerHTML = L.map(([a, b]) => `<dt>${a}</dt><dd>${num(b)}</dd>`).join('') + `<dt>Total</dt><dd class="sum">${num(L.reduce((a, b) => a + b[1], 0))}</dd>`; };
  box.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const i = I.find(x => x[0] === b.dataset.k); v[i[0]] = Math.min(i[4], Math.max(i[3], v[i[0]] + +b.dataset.d)); draw(); }); choose(box, 'blS', i => { spa = i; draw(); }); draw();
},
list(box) {
  let a = [10, 20, 30, 40], hot = -1, msg = '4 nodes. The last one points to nothing.';
  box.innerHTML = `<div class="stack"><div class="nodes" id="llN" aria-live="polite"></div><p id="llM" class="dim"></p><div class="row fields"><label for="llV">Number<input id="llV" type="number" inputmode="numeric" value="25"></label><label for="llB">Before<input id="llB" type="number" inputmode="numeric" value="30"></label></div><div class="row"><button type="button" data-o="append">Append</button><button type="button" data-o="insert">Insert before</button><button type="button" data-o="delete">Delete number</button></div></div>`;
  const $ = s => box.querySelector(s), draw = () => { $('#llN').innerHTML = a.map((x, i) => `<b class="${i === hot ? 'on' : ''}">${x}</b><i>→</i>`).join('') + '<span class="dim">null</span>'; $('#llM').textContent = msg; };
  box.addEventListener('click', e => { const o = e.target.dataset.o; if (!o) return; const v = Math.trunc(+$('#llV').value), b = Math.trunc(+$('#llB').value); hot = -1;
    if (o !== 'delete' && a.length >= 12) msg = 'Twelve nodes is enough for this page. Delete one first.';
    else if (o === 'append') { a.push(v); hot = a.length - 1; msg = `Walked ${a.length - 1} nodes to the end, then linked ${v}.`; }
    else { const t = o === 'insert' ? b : v, i = a.indexOf(t); if (i < 0) msg = `${t} is not there.`; else if (o === 'insert') { a.splice(i, 0, v); hot = i; msg = i ? `${a[i - 1]} now points to ${v}, and ${v} points to ${t}.` : `${v} is the new head.`; } else { a.splice(i, 1); msg = !a.length ? 'The list is empty.' : i ? `${a[i - 1]} now skips over ${v}. ${a.length} left.` : `The head moved to ${a[0]}. ${a.length} left.`; } }
    draw(); }); draw();
},
sort(box) {
  const N = [500, 1000, 2000, 4000]; let n = 2, o = 0;
  box.innerHTML = `<div class="stack"><p>How many numbers</p>${row('srN', N.map(num), 2)}<p>Their order before sorting</p>${row('srO', ['Shuffled', 'Already sorted', 'Backwards'], 0)}<div class="row"><button type="button" class="go" id="srG">Time both again</button></div><ul class="bars" id="srR" aria-live="polite"></ul></div>`;
  const bubble = a => { let c = 0; for (let i = 0; i < a.length - 1; i++) { let s = false; for (let j = 0; j < a.length - i - 1; j++) { c++; if (a[j] > a[j + 1]) { const t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; s = true; } } if (!s) break; } return c; };
  const insertion = a => { let c = 0; for (let i = 1; i < a.length; i++) { const k = a[i]; let j = i - 1; while (j >= 0 && (c++, a[j] > k)) { a[j + 1] = a[j]; j--; } a[j + 1] = k; } return c; };
  const go = () => { const m = N[n], base = Array.from({ length: m }, (_, i) => o === 2 ? m - i : i); if (!o) for (let i = m - 1; i; i--) { const j = Math.random() * (i + 1) | 0;[base[i], base[j]] = [base[j], base[i]]; }
    const R = [['Bubble sort', bubble], ['Insertion sort', insertion]].map(([t, f]) => { let best = 1e9, c; for (let r = 0; r < 3; r++) { const a = base.slice(), t0 = performance.now(); c = f(a); best = Math.min(best, performance.now() - t0); } return [t, c, best]; }), top = Math.max(...R.map(r => r[1]));
    box.querySelector('#srR').innerHTML = R.map(([t, c, ms]) => `<li class="on"><span><b>${t}</b><i>${ms < .1 ? 'under 0.1' : ms.toFixed(1)} ms</i></span><em style="width:${Math.max(.6, c / top * 100)}%"></em><small>${num(c)} comparisons</small></li>`).join(''); };
  choose(box, 'srN', i => { n = i; go(); }); choose(box, 'srO', i => { o = i; go(); }); box.querySelector('#srG').onclick = go; go();
},
office(box) {
  box.innerHTML = net([[50, 8, 'Router', 'r', 'ISR4331'], [26, 30, 'Switch', 's', '2960'], [74, 30, 'Switch', 's', '2960'], [8, 54, 'PC', 'p'], [24, 54, 'PC', 'p'], [41, 54, 'Server', 'v'], [59, 54, 'PC', 'p'], [75, 54, 'PC', 'p'], [91, 54, 'PC', 'p'], [92, 12, 'Server', 'v']], [[0, 1], [0, 2], [1, 3], [1, 4], [1, 5], [2, 6], [2, 7], [2, 8], [2, 9]], 66, 'Router, two switches, five PCs and two servers')
    + '<div class="labs"><div><h3>DHCP server</h3><p>Hands every PC an address in 192.168.33.0/24, so nobody types one in.</p></div><div><h3>Router</h3><p>The way out of the office, at 192.168.33.100.</p></div></div>';
},
routing(box) {
  const nodes = [[50, 12, 'Router 1', 'r', '192.168.1.1'], [18, 42, 'Router 2', 'r', '192.168.2.1'], [82, 42, 'Router 3', 'r', '192.168.3.1'], [82, 9, 'LAN 1', 'p', '192.168.1.0'], [18, 68, 'LAN 2', 'p', '192.168.2.0'], [82, 68, 'LAN 3', 'v', 'DNS 192.168.3.5']], links = [[0, 1], [1, 2], [0, 2], [0, 3], [1, 4], [2, 5]];
  const hop = { '0-1': ['10.0.0.2', 0], '0-2': ['10.0.0.10', 2], '1-0': ['10.0.0.1', 0], '1-2': ['10.0.0.6', 1], '2-0': ['10.0.0.9', 2], '2-1': ['10.0.0.5', 1] }, cut = [false, false, false]; let from = 0, to = 2;
  box.innerHTML = `<div class="stack">${net(nodes, links, 82, 'Three routers in a triangle, each with its own local network')}<p>From</p>${row('rtF', ['LAN 1', 'LAN 2', 'LAN 3'], 0)}<p>To</p>${row('rtT', ['LAN 1', 'LAN 2', 'LAN 3'], 2)}<p>Cut a cable</p><div class="row" id="rtC">${['1 to 2', '2 to 3', '1 to 3'].map((t, i) => `<button type="button" data-c="${i}" aria-pressed="false">${t}</button>`).join('')}</div><ol class="trace" id="rtO" aria-live="polite"></ol></div>`;
  const draw = () => { const L = i => box.querySelector(`[data-l="${i}"]`); links.forEach((_, i) => L(i).setAttribute('class', i < 3 && cut[i] ? 'cut' : '')); let T;
    if (from === to) { T = [[`Both ends are in LAN ${from + 1}. The switch delivers it and the router never sees it.`, 1]]; L(3 + from).classList.add('on'); }
    else { const [ip, l] = hop[from + '-' + to]; T = [[`The PC sends it to its gateway, 192.168.${from + 1}.1`, 1], [`Router ${from + 1} looks up 192.168.${to + 1}.0/24 and finds: via ${ip}`, 1]]; L(3 + from).classList.add('on');
      if (cut[l]) T.push(['That cable is cut, so the packet is lost. The other way round still works, but a static route does not know that. RIP or OSPF would.', 0]); else { L(l).classList.add('on'); L(3 + to).classList.add('on'); T.push([`Router ${to + 1} is directly connected and delivers it to LAN ${to + 1}`, 1]); } }
    box.querySelector('#rtO').innerHTML = T.map(([t, ok]) => `<li class="${ok ? '' : 'bad'}">${t}</li>`).join(''); };
  choose(box, 'rtF', i => { from = i; draw(); }); choose(box, 'rtT', i => { to = i; draw(); });
  box.querySelector('#rtC').onclick = e => { const c = e.target.dataset.c; if (c === undefined) return; cut[c] = !cut[c]; e.target.setAttribute('aria-pressed', cut[c]); draw(); }; draw();
},
mips(box) {
  const D = [37, 38, 40, 24, 29, 22, 11, 30]; let r, pc, out, done;
  const P = [['      la   $t0, list', () => r.t0 = 0, 'Point at the first number'], ['      li   $t1, 0', () => r.t1 = 0, 'i = 0'], ['      li   $t2, 5', () => r.t2 = 5, 'Stop after five, not eight'], ['      li   $s0, 0', () => r.s0 = 0, 'sum = 0'], ['loop: bge  $t1, $t2, done', () => { if (r.t1 >= r.t2) pc = 10; }, 'Leave the loop once i reaches 5'], ['      lw   $t3, 0($t0)', () => r.t3 = D[r.t0 / 4], 'Load the number the pointer is on'], ['      add  $s0, $s0, $t3', () => r.s0 += r.t3, 'Add it to the sum'], ['      addi $t0, $t0, 4', () => r.t0 += 4, 'Next word: four bytes on'], ['      addi $t1, $t1, 1', () => r.t1++, 'i = i + 1'], ['      j    loop', () => pc = 4, 'Back to the test'], ['done: li   $v0, 1', () => {}, 'Get ready to print a number'], ['      move $a0, $s0', () => {}, 'The number is the sum'], ['      syscall', () => { out = 'result = ' + r.s0; done = true; }, 'Print it']];
  box.innerHTML = `<div class="duo"><ol class="asm" id="mpC">${P.map(p => `<li>${esc(p[0])}</li>`).join('')}</ol><div class="stack"><div class="cells" id="mpD"></div><dl class="facts" id="mpR"></dl><p id="mpM" class="verdict" aria-live="polite"></p></div></div><div class="row" style="margin-top:16px"><button type="button" class="go" id="mpS">Next instruction</button><button type="button" id="mpA">Run to the end</button><button type="button" id="mpZ">Start again</button></div>`;
  const $ = s => box.querySelector(s), reset = () => { r = { t0: 0, t1: 0, t2: 0, t3: 0, s0: 0 }; pc = 0; out = ''; done = false; }, step = () => { if (done) return; const p = P[pc++]; p[1](); };
  const draw = () => { [...$('#mpC').children].forEach((l, i) => l.className = !done && i === pc ? 'on' : ''); $('#mpD').innerHTML = D.map((d, i) => `<b class="${!done && pc > 0 && i === r.t0 / 4 ? 'on' : ''}${i >= 5 ? ' off' : ''}">${d}</b>`).join(''); $('#mpR').innerHTML = [['$t0', 'pointer', 'list + ' + r.t0], ['$t1', 'i', r.t1], ['$t2', 'limit', r.t2], ['$t3', 'loaded', r.t3], ['$s0', 'sum', r.s0]].map(([a, b, c]) => `<dt>${a} ${b}</dt><dd>${c}</dd>`).join(''); $('#mpM').textContent = done ? out : 'Next: ' + P[pc][2] + '.'; $('#mpS').disabled = $('#mpA').disabled = done; };
  $('#mpS').onclick = () => { step(); draw(); }; $('#mpA').onclick = () => { while (!done) step(); draw(); }; $('#mpZ').onclick = () => { reset(); draw(); }; reset(); for (let i = 0; i < 6; i++) step(); draw();
},
hall(box) {
  const H = window.Hall; if (!H) { box.innerHTML = '<p class="dim">3D is off on this device, so there is nothing to measure.</p>'; return; }
  box.innerHTML = `<div class="stack"><dl class="facts" id="hlS"></dl><div class="row"><button type="button" class="go" id="hlB">Watch it build itself again</button></div></div>`;
  const show = () => { if (!box.closest('.page').classList.contains('on')) return; const s = H.stats(); box.querySelector('#hlS').innerHTML = [['Points', num(s.points) + ' in the hologram'], ['Columns', s.columns], ['Picture', s.pixels + ' pixels'], ['Speed', s.fps + ' frames a second']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); };
  show(); setInterval(show, 1000); box.querySelector('#hlB').onclick = () => { location.hash = ''; H.rebuild(); };
} };
})();
