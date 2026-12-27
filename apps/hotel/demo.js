// Turns the project into an online demo: every /api request goes to Python running in this tab.
(() => {
  const STEPS = ['Loading Python', 'Loading Flask', 'Filling the database', 'Ready'];
  const welcome = document.getElementById('welcome');
  const step = document.getElementById('step');
  const bar = welcome.querySelector('progress');
  const waiting = new Map();
  let lastId = 0;

  const server = new Worker('server.js?1', { type: 'module' });
  const realFetch = window.fetch;
  window.fetch = (path, options = {}) => {
    if (!String(path).startsWith('/api')) return realFetch(path, options);
    return new Promise((resolve) => {
      waiting.set(++lastId, resolve);
      server.postMessage({ id: lastId, path, method: options.method || 'GET', body: options.body });
    });
  };

  // Used by the Excel button, which would normally open the file's address
  window.saveFile = async (path, name) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await (await fetch(path)).blob());
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  function showProblem() {
    bar.hidden = true;
    step.textContent = 'The demo could not start in this browser. Try the latest Chrome, Edge, Firefox or Safari.';
  }
  server.onerror = showProblem;
  server.onmessage = ({ data }) => {
    if (data.failed) {
      console.error(data.failed);
      showProblem();
    } else if (data.step) {
      bar.value = data.step;
      step.textContent = STEPS[data.step];
      welcome.hidden = data.step === 3;
    } else {
      waiting.get(data.id)(new Response(data.data, { status: data.status, headers: { 'Content-Type': data.type } }));
      waiting.delete(data.id);
    }
  };
})();
