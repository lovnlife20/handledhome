// Adds a "What Customers Say" block to selected pages, using real Google reviews.
//
//   node update-reviews.js
//
// Rules: quote the customer's own words exactly (use an ellipsis where text is left out),
// first name and last initial only, and put a review on a town or service page only if the
// customer named that town or that kind of work. Never add rating markup to JSON-LD.
// When the review count changes, update COUNT and AS_OF together, then re-run.
const fs = require('fs');
const path = require('path');

const COUNT = 23;
const RATING = '5.0';
const AS_OF = 'December 2026';
const LINK = 'https://search.google.com/local/reviews?placeid=ChIJbcsd1cOx2o8R_cqx9H-lwVQ';
const START = '  <!-- reviews:start -->';
const END = '  <!-- reviews:end -->';

// key -> [quote, name, what the customer said the job was]
const R = {
  robert: ['Handled Home removed and replaced 18 shutters around windows on the first and second stories of my home in Moon Township. &hellip; The work was done safely, efficiently, and within the schedule and budget.', 'Robert K.', 'Shutter replacement, Moon Township'],
  anastasia: ['Built a chicken coop and installed new doors for us in Moon township. Arrived on time. Clean. Professional. Did great work. Priced fairly. Would recommend.', 'Anastasia H.', 'Chicken coop and doors, Moon Township'],
  cassie: ['In 2 days we had a new floor through the whole downstairs and they were such nice people.', 'Cassie F.', 'Flooring at her mother&rsquo;s home, Moon Township'],
  caro: ['Handled Home did a great job installing my floor and replacing my front door. They were on time, professional, and easy to work with from phone call to contact and getting the job done right.', 'Caro', 'Flooring and front door'],
  leila: ['In 1 day they fixed everything &hellip; They left my house as clean as they found it and I couldn&rsquo;t be happier with my technician.', 'Wyo.leila', 'Household repairs, North Fayette'],
  hunter: ['They did everything plus some things I didn&rsquo;t even realize needed fixed.', 'Hunter E.', 'New-home repair list, Monaca'],
  james: ['You guys did great fixing my door amazing work', 'James D.', 'Door repair, Beaver'],
  rachel: ['Handled Home helped us with building and anchoring our new gazebo to our existing patio. &hellip; The crew was in and out in one day.', 'Rachel R.', 'Gazebo assembly'],
  teresa: ['They removed and installed my mailbox with no hassle. Very professional company, and I&rsquo;m extremely happy with the service.', 'Teresa', 'Mailbox replacement'],
  lisa: ['They have built two sheds, done some fencing work, installed a kitchen floor, AND are coming back to install some exterior doors and possibly a couple other projects!', 'Lisa H.', 'Sheds, fencing and flooring'],
};

// page -> [heading, reviews, marker the block goes before]
const NEARBY = '  <!-- nearby-areas:start -->';
const RECENT = '  <!-- recent-projects:start -->';
const RELATED = '  <!-- related-services:start -->';
const M = {
  'index.html': ['What Our Customers Say', ['robert', 'leila', 'caro'], '  <div id="contact" class="section">'],
  'handyman-moon-township-pa.html': ['What Moon Township Customers Say', ['anastasia', 'cassie', 'robert'], NEARBY],
  'handyman-north-fayette-township-pa.html': ['A Review From North Fayette', ['leila'], NEARBY],
  'handyman-monaca-pa.html': ['A Review From Monaca', ['hunter'], NEARBY],
  'handyman-beaver-pa.html': ['A Review From Beaver', ['james'], NEARBY],
  'shutter-replacement-moon-township-pa.html': ['A Shutter Customer&rsquo;s Review', ['robert'], RELATED],
  'shed-building-moon-township-pa.html': ['A Shed Customer&rsquo;s Review', ['lisa'], RELATED],
  'flooring-installation-moon-township-pa.html': ['What Flooring Customers Say', ['cassie', 'caro'], RELATED],
  'pergola-installation-moon-township-pa.html': ['A Gazebo Customer&rsquo;s Review', ['rachel'], RELATED],
  'mailbox-installation-moon-township-pa.html': ['A Mailbox Customer&rsquo;s Review', ['teresa'], RELATED],
};

const card = key => {
  const [quote, name, job] = R[key];
  return `      <figure class="box" style="margin:0;">
        <blockquote style="margin:0; line-height:1.6;">&ldquo;${quote}&rdquo;</blockquote>
        <figcaption style="margin-top:14px;"><strong>${name}</strong><br>${job}</figcaption>
      </figure>`;
};

for (const [file, [title, keys, before]] of Object.entries(M)) {
  const p = path.join(__dirname, file);
  const raw = fs.readFileSync(p, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  let html = raw.replace(/\r\n/g, '\n').replace(new RegExp(`${START}[\\s\\S]*?${END}\\n\\n?`), '');
  const at = html.indexOf(before);
  if (at < 0) throw new Error(`No insertion point in ${file}`);
  const grid = keys.length === 1
    ? '    <div style="max-width:760px; margin:34px auto 0;">'
    : '    <div class="grid" style="margin-top:34px;">';
  const block = `${START}
  <div class="section">

    <h2>${title}</h2>

${grid}
${keys.map(card).join('\n')}
    </div>

    <p class="muted-center" style="margin-top:22px;">
      Rated ${RATING} from ${COUNT} Google reviews as of ${AS_OF}.
      <a href="${LINK}" rel="noopener" style="color:var(--blue);font-weight:600;">Read all our Google reviews</a>
    </p>

  </div>
${END}

`;
  fs.writeFileSync(p, (html.slice(0, at) + block + html.slice(at)).replace(/\n/g, eol));
}
console.log(`Review blocks written to ${Object.keys(M).length} pages.`);
