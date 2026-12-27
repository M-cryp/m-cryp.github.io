// Loads server.js the way Node would, with small stand-ins for the packages it asks for.
const $ = (id) => document.getElementById(id);
const stored = [];
const routes = new Map();
let mailWorks = true;

const show = (value) => JSON.stringify(value, null, 2);

function makeModel(name, { fields }) {
  return class {
    constructor(values) {
      for (const [key, rule] of Object.entries(fields)) {
        const value = values[key] ?? (typeof rule.default === 'function' ? rule.default() : rule.default);
        if (value !== undefined) this[key] = rule.trim ? String(value).trim() : value;
      }
    }
    async save() {
      for (const [key, rule] of Object.entries(fields)) {
        if (rule.required && !this[key]) throw new Error(`${name} validation failed: ${key} is required`);
      }
      stored.push(this);
      $('stored').textContent = show(stored);
    }
  };
}

const express = () => ({ use() {}, listen: (port, ready) => ready(), get() {}, post: (path, run) => routes.set(path, run) });
express.json = () => {};
const packages = {
  dotenv: { config() {} },
  cors: () => {},
  express,
  mongoose: {
    connect: async () => {},
    Schema: class {
      constructor(fields) {
        this.fields = fields;
      }
    },
    model: makeModel,
  },
  nodemailer: {
    createTransport: () => ({
      async sendMail(mail) {
        if (!mailWorks) {
          $('letter').textContent = 'Not sent: the mail service is down.';
          throw new Error('The mail service is down');
        }
        $('letter').textContent = `Subject: ${mail.subject}\n${mail.text}`;
        return { response: '250 OK' };
      },
    }),
  },
};

async function load(file, require) {
  const code = await (await fetch(file)).text();
  const module = { exports: {} };
  new Function('require', 'module', 'process', code)(require, module, { env: {} });
  return module.exports;
}
packages['./models/WorkTogether'] = await load('WorkTogether.js', (name) => packages[name]);
await load('server.js', (name) => packages[name]);

$('send').onsubmit = async (event) => {
  event.preventDefault();
  const body = Object.fromEntries(new FormData(event.target));
  let status = 200;
  const response = {
    status(code) {
      status = code;
      return this;
    },
    json(value) {
      $('answer').textContent = `${status}\n${show(value)}`;
    },
  };
  await routes.get('/api/work-together')({ body }, response);
};
$('mail').onclick = () => {
  mailWorks = !mailWorks;
  $('mail').setAttribute('aria-pressed', !mailWorks);
};
