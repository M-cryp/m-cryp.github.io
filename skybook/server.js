// The backend, running in the visitor's browser: Python and SQLite compiled to WebAssembly.
// The page sends its /api requests here instead of to a server.
import { loadPyodide } from 'https://cdn.jsdelivr.net/npm/pyodide@314.0.8/pyodide.mjs';
import * as pbkdf2 from './pbkdf2.js';

const files = new URL(self.location).searchParams.get('files');
let answer;

const ready = (async () => {
  const [python, bundle] = await Promise.all([
    loadPyodide(),
    fetch(`backend.zip?${files}`).then((response) => response.arrayBuffer()),
  ]);
  postMessage({ step: 1 });
  python.unpackArchive(bundle, 'zip', { extractDir: '/home/pyodide' });
  for (const wheel of python.runPython("import json; json.load(open('wheels.json'))").toJs()) {
    await python.loadPackage(new URL(wheel, self.location).href, { messageCallback() {}, checkIntegrity: false });
  }
  postMessage({ step: 2 });
  python.registerJsModule('pbkdf2', pbkdf2);
  const password = crypto.randomUUID();
  python.globals.set('PASSWORD', password);
  answer = python.runPython("import bridge; bridge.start(PASSWORD); bridge.answer");
  postMessage({ step: 3, password });
})();
ready.catch((error) => postMessage({ failed: String(error).slice(-600) }));

onmessage = async ({ data: { id, method, path, headers, body } }) => {
  await ready;
  const [status, type, text] = (await answer(method, path, JSON.stringify(headers), body ?? '')).toJs();
  postMessage({ id, status, type, text });
};
