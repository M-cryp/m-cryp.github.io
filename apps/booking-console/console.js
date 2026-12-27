// Runs one of the C++ programs, compiled to WebAssembly, in a small console.
const page = document.body.dataset;
const screen = document.querySelector('.console output');
const form = document.querySelector('.console form');
const input = form.querySelector('input');
const examples = document.getElementById('examples');
let waiting; // the program is waiting for this line
let run = 0;

function print(text, typed = false) {
  const part = document.createElement(typed ? 'b' : 'span');
  part.textContent = text;
  screen.append(part);
  screen.scrollTop = screen.scrollHeight;
}
function setInput(on) {
  input.disabled = form.querySelector('button').disabled = !on;
  for (const button of examples.children) button.disabled = !on;
}
function send(line) {
  if (!waiting) return;
  const answer = waiting;
  waiting = null;
  print(line + '\n', true);
  answer(line);
}

async function start() {
  const mine = ++run;
  waiting = null;
  screen.textContent = '';
  setInput(false);
  const { default: load } = await import(`./${page.program}.js`);
  const finish = (text) => {
    if (mine !== run) return;
    print(`\n${text}\n`);
    setInput(false);
  };
  try {
    await load({
      write: (text) => mine === run && print(text),
      read: () =>
        new Promise((resolve) => {
          if (mine !== run) return;
          waiting = resolve;
          setInput(true);
          if (matchMedia('(hover: hover)').matches) input.focus();
        }),
      done: () => finish('[ The program ended ]'),
      onAbort: () => finish('[ The program crashed ]'),
    });
  } catch (error) {
    if (error?.name !== 'ExitStatus') finish('[ The program crashed ]');
  }
}

form.onsubmit = (event) => {
  event.preventDefault();
  send(input.value);
  input.value = '';
};
examples.onclick = ({ target }) => {
  if (target.matches('button')) send(target.textContent);
};
document.getElementById('again').onclick = start;
start();
