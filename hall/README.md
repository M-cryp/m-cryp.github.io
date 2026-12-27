# The hall

My 3D portfolio: an Egyptian hall at night whose columns are server racks, and a hologram for each of 23 projects.
Plain HTML, CSS and JavaScript with [three.js](https://threejs.org). There is nothing to install or build: save a file, refresh the page.

Online at https://m-cryp.github.io/hall/

## Run it

Any one of these:

- Double-click `run.bat` (needs Python).
- In the VS Code terminal, type `.\run.bat`.
- In VS Code with the Live Server extension, click **Go Live**.

Opening `index.html` directly does not work, because browsers block JavaScript modules on `file://` addresses.

## What is where

```
index.html              the page: first screen, hall view, and the pages written by hand
css/
  base.css              colours and fonts used everywhere
  gate.css  hub.css     the first screen, and the hall view
  pages.css  about.css  project pages, and About
  screens.css           project links, and pictures of the interface
  demo*.css             the live demos
js/
  main.js               starts everything and decides which page is open
  data/projects.js      all 23 projects: names, text, colours, holograms
  ui/                   first screen, list, arrows, keyboard, swipe, page building
  demos/                one file per live demo
  scene/
    config.js           sizes, columns, number of points
    camera.js           where the camera stands in each view
    architecture.js     columns, walls, steps, the pyramid
    floor.js lines.js atmosphere.js hologram.js post.js
                        wet floor, glowing lines, dust and beam, points, glow and colour
    engine.js           the frame loop, and the functions the page can call
    shapes/shapes.js    every hologram
    shaders/            GLSL code that runs on the graphics card
lib/three.min.js        three.js r128
tools/serve.py          the small server behind run.bat
```

## Common changes

| I want to change                                            | Open                                         |
| ----------------------------------------------------------- | -------------------------------------------- |
| A project's text, facts, links or pictures                  | `js/data/projects.js`                        |
| Text on the first screen, SkyBook, Hotel, Students or About | `index.html`                                 |
| Page colours                                                | the top of `css/base.css`                    |
| The light and highlight colour of one project               | `tint` and `accent` in `js/data/projects.js` |
| The camera                                                  | `js/scene/camera.js`                         |
| Columns, pyramid, number of points                          | `js/scene/config.js`                         |
| A hologram                                                  | `js/scene/shapes/shapes.js`                  |

### Add a project

Add an object to the list in `js/data/projects.js`. The list, the arrows, the page and the count update by themselves.

```js
{
  id: 'my-project',            // the address becomes #my-project
  group: 0,                    // 0 Backend, 1 C++, 2 Systems, 3 Web
  name: 'My project',
  shape: 'letter',             // any function name in shapes.js
  tint: [0.4, 0.8, 1],
  accent: '#8cc6ff',
  tech: 'Python',
  text: 'One line for the hall and the list.',
  say: 'The bold line on the page.',
  body: 'A short paragraph.',
  facts: [['Built with', 'Python']],
  rows: [['A point', 'What it means.']],
},
```

### Add links and pictures to a project

```js
site: ['Open website', 'https://example.com/'],
links: [['Code', 'https://github.com/M-cryp/my-project']],
screens: [['Home', 'my-project-home'], ['Settings', 'my-project-settings']],
```

`site` is the project itself, online: it becomes a button in the hall and on the page.
Save each picture in `assets/screens/` as a `.webp` file with that name, 1600 by 1000 pixels.
Link only to a public GitHub repository, because visitors get a 404 page for a private one.

### Add a live demo

1. Create `js/demos/my-demo.js`:

   ```js
   export default function start(box) {
     box.innerHTML = '<button type="button">Click me</button>';
   }
   ```

2. Put `<div data-demo="my-demo"></div>` in the project's `work`.

It loads the first time the page is opened.

### Add a hologram

Add a function to `SHAPES` in `js/scene/shapes/shapes.js` that returns a list of parts, then use its name as `shape`.
Keep it about 3 units wide and centred on 0. The parts (`block`, `rod`, `tube`, `cage` and others) are explained in `builders.js`.

```js
ring() {
  return [[new THREE.TorusGeometry(1.2, 0.2, 16, 64), null, 1]];
},
```

## Putting changes online

The live site is the `hall` folder of the `M-cryp/m-cryp.github.io` repository. Editing this folder changes nothing online until its files are uploaded there.

## Not included in the folder

Fonts come from Google Fonts, and the SQL console in the Hotel project loads SQLite ([sql.js](https://sql.js.org)) from a CDN, so both need internet.
