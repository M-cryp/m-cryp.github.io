// The rules of the contact form service, played back without a server.
import { esc } from '../utils/dom.js';
import { row, choose } from './helpers.js';

export default function start(box) {
  const F = ['name', 'email', 'subject', 'message'];
  const have = { name: true, email: true, subject: true, message: true };
  let fault = 0;
  box.innerHTML = `
    <div class="stack">
      <p>Fields in the request</p>
      <div class="row" id="apF">
        ${F.map((f) => `<button type="button" data-f="${f}" aria-pressed="true">${f}</button>`).join('')}
    </div>
    <p>What is broken</p>${row('apB', ['Nothing', 'The mail server', 'The database'], 0)}<div class="row">
      <button type="button" class="go" id="apGo">Send request</button>
    </div>
    <pre id="apOut" aria-live="polite">
    </pre>
    <ol class="trace" id="apT">
    </ol>
  </div>`;
  const $ = (q) => box.querySelector(q);
  const send = () => {
    const bad = !have.name || !have.email || !have.subject;
    const T = [[bad ? 'Name, email or subject is missing' : 'Required fields are there', !bad]];
    let s;
    let b;
    if (bad) {
      s = 400;
      b = { error: 'Name, Email, and Subject are required' };
    } else if (fault === 2) {
      T.push(['Saving to MongoDB failed', false]);
      s = 500;
      b = { error: 'Server error' };
    } else {
      T.push(['Saved in MongoDB', true]);
      if (fault === 1) {
        T.push(['Email could not be sent', false]);
        s = 502;
        b = {
          error: 'Your request was saved, but the notification email could not be sent. Please contact us directly.',
        };
      } else {
        T.push(['Notification email sent', true]);
        s = 201;
        b = { message: 'Request received successfully!' };
      }
    }
    $('#apOut').innerHTML = `<b class="${s === 201 ? 'hi' : 'bad'}">${s}</b> ${esc(JSON.stringify(b, null, 2))}`;
    $('#apT').innerHTML = T.map(([t, ok]) => `<li class="${ok ? '' : 'bad'}">${t}</li>`).join('');
  };
  $('#apF').onclick = (e) => {
    const f = e.target.dataset.f;
    if (!f) return;
    have[f] = !have[f];
    e.target.setAttribute('aria-pressed', have[f]);
    send();
  };
  choose(box, 'apB', (i) => {
    fault = i;
    send();
  });
  $('#apGo').onclick = send;
  send();
}
