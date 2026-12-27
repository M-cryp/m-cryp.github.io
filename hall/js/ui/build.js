// Builds the project list, the All projects page and the project pages from js/data/projects.js.
import { GROUPS, PROJECTS } from '../data/projects.js';
import { $ } from '../utils/dom.js';

const inGroup = (group) => PROJECTS.filter((project) => project.group === group);

// The list on the left of the hall. ig, is and ix are followed by a number: group, its set, project.
const groupHTML = (name, group) => `
  <button type="button" class="g" id="ig${group}" aria-expanded="false">${name} <i>${inGroup(group).length}</i></button>
  <div class="set" id="is${group}">
    ${inGroup(group)
      .map((project) => `<button type="button" id="ix${PROJECTS.indexOf(project)}">${project.name}</button>`)
      .join('')}
  </div>`;

const listHTML = (name, group) => `
  <section>
    <h3>${name}</h3>
    <ul>
      ${inGroup(group)
        .map(
          (project) => `
        <li><a href="#${project.id}" data-id="${project.id}">
          <b>${project.name}</b><span>${project.text}</span><span class="dim">${project.tech}</span>
        </a></li>`,
        )
        .join('')}
    </ul>
  </section>`;

const factsHTML = (facts) =>
  `<dl class="facts">${facts.map(([name, value]) => `<dt>${name}</dt><dd>${value}</dd>`).join('')}</dl>`;

const rowsHTML = (rows) =>
  `<section class="labs">${rows.map(([title, text]) => `<div><h3>${title}</h3><p>${text}</p></div>`).join('')}</section>`;

const linkHTML = ([label, address], style = '') =>
  `<a class="${style}" href="${address}" target="_blank" rel="noopener"><span>${label}</span></a>`;

const linksHTML = ({ site, links = [] }) =>
  `<div class="links">${site ? linkHTML(site, 'btn go') : ''}${links.map((link) => linkHTML(link)).join('')}</div>`;

const screensHTML = (screens) => `
  <section class="screens">
    <button type="button" class="screen" aria-label="See it large"><img alt=""></button>
    <div class="tabs">
      ${screens.map(([label]) => `<button type="button" aria-pressed="false">${label}</button>`).join('')}
    </div>
  </section>`;

const pageHTML = (project) => `
  <article class="page proj" id="p-${project.id}" tabindex="-1" aria-label="${project.name}">
    <div class="wrap">
      <div class="about">
        <h2>${project.name}</h2>
        <p class="say">${project.say}</p>
        <p class="dim">${project.body}</p>
        ${factsHTML(project.facts)}
      </div>
      <div class="work">${project.work || ''}${project.rows ? rowsHTML(project.rows) : ''}</div>
    </div>
  </article>`;

export function buildPages() {
  $('index').innerHTML = GROUPS.map(groupHTML).join('');
  $('allList').innerHTML = GROUPS.map(listHTML).join('');
  $('built').outerHTML = PROJECTS.filter((project) => !project.page)
    .map(pageHTML)
    .join('');

  $('toAll').textContent = `All ${PROJECTS.length}`;
  $('allTitle').textContent = `All ${PROJECTS.length} projects`;

  // Links go under the facts, pictures go first on the right
  for (const project of PROJECTS) {
    const { id, site, links, screens } = project;
    const page = $('p-' + id);
    if (site || links) page.querySelector('.about').insertAdjacentHTML('beforeend', linksHTML(project));
    if (screens) page.querySelector('.work').insertAdjacentHTML('afterbegin', screensHTML(screens));
  }

  // "Next project" at the end of every project page
  PROJECTS.forEach((project, i) => {
    const next = PROJECTS[(i + 1) % PROJECTS.length];
    const link = `<a class="next" href="#${next.id}"><span class="dim">Next project</span><b>${next.name}</b></a>`;
    $('p-' + project.id).firstElementChild.insertAdjacentHTML('beforeend', link);
  });
}
