// Adds a "Recent project" photo block to town and service pages, using completed
// projects that are already shown on our-work.html.
//
//   node update-recent-projects.js
//
// Same conventions as update-nearby-areas.js: wrapped in marker comments, idempotent,
// edit the map here and re-run rather than hand-editing the HTML. Only list a project on
// a town page if the job was really in that town. Photo alt text and captions are read
// from our-work.html, so there is one copy of each.
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const START = '  <!-- recent-projects:start -->';
const END = '  <!-- recent-projects:end -->';

// page -> [heading, lead sentence, photos, our-work.html anchor, portrait photo?]
const M = {
  'handyman-moon-township-pa.html': ['Recent Projects in Moon Township',
    'A ground-level composite deck and a hardtop gazebo kit, both completed here in Moon Township.',
    ['ground-level-deck-moon-township-after.jpg', 'gazebo-pergola-kit-moon-township-finished.jpg'], 'ground-level-deck-moon-township'],
  'handyman-ambridge-pa.html': ['A Recent Project in Ambridge',
    'New flooring installed and finished in an Ambridge home.',
    ['Floor-install-ambridge.jpg'], 'flooring-ambridge', true],
  'handyman-aliquippa-pa.html': ['A Recent Project in Aliquippa',
    'New pressure-treated deck stairs, one of three Aliquippa jobs on our projects page along with an exterior door and a concrete step repair.',
    ['new-deck-stairs-build-aliquippa.jpg'], 'deck-stairs-aliquippa', true],
  'porch-step-stair-repair-moon-township-pa.html': ['A Recent Stair Project',
    'A new set of pressure-treated stairs we built off a deck in Aliquippa.',
    ['new-deck-stairs-build-aliquippa.jpg'], 'deck-stairs-aliquippa', true],
  'handyman-coraopolis-pa.html': ['A Recent Project in Coraopolis',
    'Vinyl siding on this Coraopolis home had torn away from the wall. We matched the profile and closed it back up.',
    ['vinyl-siding-repair-coraopolis-before.jpg', 'vinyl-siding-repair-coraopolis-after.jpg'], 'siding-repair-coraopolis'],
  'handyman-wexford-pa.html': ['A Recent Project in Wexford',
    'A glass block basement window with a built-in vent, set into the foundation of a Wexford home.',
    ['glass-block-basement-window-wexford.jpg'], 'glass-block-window-wexford', true],
  'fence-gate-repair-moon-township-pa.html': ['A Recent Gate Project',
    'We replaced this sagging Moon Township gate with a new wood-topped gate built to match the existing fence.',
    ['fence-gate-moon-township-before.jpg', 'fence-gate-moon-township-after.jpg'], 'fence-gate-moon-township'],
  'railing-installation-moon-township-pa.html': ['A Recent Railing Project',
    'We replaced the worn, rusting railings on this Neville Island porch with clean new ones.',
    ['porch-railing-neville-island-before.jpg', 'porch-railing-neville-island-after.jpg'], 'porch-railing-neville-island'],
  'shed-building-moon-township-pa.html': ['Recent Shed Projects',
    'Two sheds we completed in Moon Township.',
    ['shed-build-moon-township-after.jpg', 'shed-build-moon-township-after2.jpg'], 'sheds-moon-township'],
  'shutter-replacement-moon-township-pa.html': ['A Recent Shutter Project',
    'Exterior shutter repair on a brick two-story home in Moon Township.',
    ['shutter-repair-moon-township.jpg'], 'shutter-repair-moon-township', true],
};

const work = fs.readFileSync(path.join(ROOT, 'our-work.html'), 'utf8').replace(/\r\n/g, '\n');
const figure = (file, single) => {
  const m = [...work.matchAll(/<figure[^>]*>([\s\S]*?)<\/figure>/g)].map(x => x[1]).find(x => x.includes(`img/work/${file}"`));
  if (!m) throw new Error(`${file} is not on our-work.html`);
  const alt = m.match(/alt="([^"]+)"/)[1];
  const [, w, h] = m.match(/width="(\d+)" height="(\d+)"/);
  const caption = m.match(/<figcaption>([\s\S]*?)<\/figcaption>/)[1];
  return [
    single ? '      <figure style="max-width:480px; margin:24px auto 0;">' : '      <figure>',
    `        <img src="img/work/${file}" alt="${alt}" loading="lazy" width="${w}" height="${h}"${single ? ' style="width:100%; height:auto; border-radius:10px; display:block;"' : ''}>`,
    `        <figcaption>${caption}</figcaption>`,
    '      </figure>',
  ].join('\n');
};

for (const [file, [title, lead, photos, anchor, single]] of Object.entries(M)) {
  const p = path.join(ROOT, file);
  let html = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  if (!work.includes(`id="${anchor}"`)) throw new Error(`No project #${anchor} on our-work.html`);
  html = html.replace(new RegExp(`${START}[\\s\\S]*?${END}\\n\\n?`), '');
  const at = ['  <!-- nearby-areas:start -->', '  <!-- related-services:start -->'].map(a => html.indexOf(a)).find(i => i > -1);
  if (at === undefined) throw new Error(`No insertion point in ${file}`);
  const figs = photos.map(f => figure(f, single)).join('\n');
  const block = `${START}
  <div class="section">

    <h2>${title}</h2>

    <p class="muted-center">
      ${lead}
    </p>

${single ? figs : `    <div class="work-grid-2" style="margin-top:28px;">\n${figs}\n    </div>`}

    <p class="muted-center" style="margin-top:22px;">
      <a href="/our-work.html#${anchor}" style="color:var(--blue);font-weight:600;">See this project and more of our work</a>
    </p>

  </div>
${END}

`;
  fs.writeFileSync(p, (html.slice(0, at) + block + html.slice(at)).replace(/\n/g, '\r\n'));
}
console.log(`Recent project blocks written to ${Object.keys(M).length} pages.`);
