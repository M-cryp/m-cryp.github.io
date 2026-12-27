// The backend, running in the visitor's browser: Python, Flask and SQLite compiled to WebAssembly.
// The page sends its /api requests here instead of to a server.
import { loadPyodide } from 'https://cdn.jsdelivr.net/npm/pyodide@314.0.8/pyodide.mjs';

let answer;
const ready = (async () => {
  const [python, bundle] = await Promise.all([
    loadPyodide(),
    fetch('backend.zip?1').then((response) => response.arrayBuffer()),
  ]);
  postMessage({ step: 1 });
  python.unpackArchive(bundle, 'zip', { extractDir: '/home/pyodide' });
  postMessage({ step: 2 });
  answer = python.runPython('import bridge; bridge.start(); bridge.answer');
  postMessage({ step: 3 });
})();
ready.catch((error) => postMessage({ failed: String(error).slice(-600) }));

onmessage = async ({ data: { id, method, path, body } }) => {
  await ready;
  const [status, type, data] = answer(method, path, body ?? '');
  postMessage({ id, status, type, data });
};
