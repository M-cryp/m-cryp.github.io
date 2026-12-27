// Turns the project into an online demo: every /api request goes to Python running in this tab
// (server.js), and the first screen lets visitors choose who to enter as.
(() => {
  const STEPS = ['Loading Python', 'Loading FastAPI', 'Filling the database', 'Ready'];
  const welcome = document.getElementById('welcome');
  const step = document.getElementById('step');
  const bar = welcome.querySelector('progress');
  const waiting = new Map();
  let lastId = 0;
  let password;
  let choice;

  localStorage.removeItem('session'); // every visit starts with a new database

  // ---------- requests ----------
  const version = document.currentScript.src.split('?')[1];
  const server = new Worker('server.js?files=' + version, { type: 'module' });
  const realFetch = window.fetch;
  window.fetch = (path, options = {}) => {
    if (!String(path).startsWith('/api')) return realFetch(path, options);
    return new Promise((resolve) => {
      waiting.set(++lastId, resolve);
      server.postMessage({
        id: lastId,
        path,
        method: options.method || 'GET',
        headers: options.headers || {},
        body: options.body,
      });
    });
  };

  // ---------- first screen ----------
  function showStep(number) {
    bar.value = number;
    step.textContent = STEPS[number];
  }
  function showProblem() {
    bar.hidden = true;
    step.textContent = 'The demo could not start in this browser. Try the latest Chrome, Edge, Firefox or Safari.';
  }

  async function enter(who) {
    if (who === 'guest') return;
    await afterLogin(await api('/login', 'POST', { email: who + '@skybook.com', password }));
    document.querySelector(`#nav [data-page="${who === 'admin' ? 'dashboard' : 'search'}"]`)?.click();
  }
  async function open() {
    if (!password || !choice) return;
    await enter(choice);
    welcome.hidden = true;
    document.body.classList.remove('waiting');
  }

  welcome.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-enter]');
    if (!button) return;
    choice = button.dataset.enter;
    for (const other of welcome.querySelectorAll('[data-enter]')) other.setAttribute('aria-pressed', other === button);
    open();
  });
  document.getElementById('demoAccounts').addEventListener('click', ({ target }) => {
    if (target.dataset.as) run(() => enter(target.dataset.as));
  });

  server.onerror = showProblem;
  server.onmessage = ({ data }) => {
    if (data.failed) {
      console.error(data.failed);
      showProblem();
    } else if (data.step) {
      showStep(data.step);
      if (data.password) {
        password = data.password;
        open();
      }
    } else {
      waiting.get(data.id)(new Response(data.text, { status: data.status, headers: { 'Content-Type': data.type } }));
      waiting.delete(data.id);
    }
  };
  showStep(0);
})();
