// Keeps JSON-LD consistent across the site. Run after editing business details,
// the FAQ page, or the projects on our-work.html:
//
//   node update-structured-data.js
//
// - BUSINESS below is the single source of truth for the https://handledhome.net/#business
//   entity. It overwrites those properties on every page, so no two pages can disagree.
//   Page-specific extras (the warranty offer on our-guarantee.html) are kept.
// - FAQPage on frequently-asked-questions.html is built from the visible questions.
// - The project list on our-work.html is built from each visible project section.
//
// Only add profile URLs to sameAs that Handled Home actually controls. No ratings or
// reviews belong here unless they are real and visible on the page.
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SITE = 'https://handledhome.net/';
const ID = SITE + '#business';
const REF = { '@id': ID };

const TOWNS = ['Moon Township', 'Coraopolis', 'Sewickley', 'Robinson Township', 'Crescent Township',
  'Findlay Township', 'North Fayette Township', 'Oakdale', 'Kennedy Township', 'McKees Rocks',
  'Ambridge', 'Aliquippa', 'Baden', 'Monaca', 'Beaver', 'Cranberry Township', 'Wexford',
  'Mt. Lebanon', 'Pittsburgh'];

const SERVICES = ['Deck Repair and Building', 'Drywall Repair', 'Door and Trim Repair', 'Door Replacement',
  'Flooring Installation', 'LVP Flooring Installation', 'Laminate Flooring Installation',
  'Hardwood Flooring Installation', 'Exterior Trim and Wood Rot Repair', 'Shed Building', 'Shed Assembly',
  'Pergola Installation', 'Shutter Replacement', 'TV Mounting', 'Smart Home Installation', 'Picture Hanging',
  'Playset Installation', 'Fixture Replacement', 'Ceiling Fan Installation', 'Faucet Replacement',
  'Leaking Faucet Repair', 'Toilet Replacement', 'Window Screen Repair', 'Caulking and Weatherproofing',
  'Handyman Services for Seniors', 'Mailbox Installation', 'Pressure Washing', 'Closet Door Replacement',
  'Baseboard and Molding Installation', 'Interior Painting and Touch-Ups', 'Railing Installation',
  'Fence and Gate Repair', 'Porch Repair', 'Porch Step and Stair Repair', 'Siding Repair', 'Furniture Assembly'];

const BUSINESS = {
  '@type': ['LocalBusiness', 'HomeAndConstructionBusiness'],
  '@id': ID,
  name: 'Handled Home',
  legalName: 'Handled Home LLC',
  slogan: 'Point. Fix. Handled.',
  description: 'Insured, locally owned, and woman-owned handyman and home repair company based in Moon Township, PA, serving Greater Pittsburgh. Deck repair, drywall, flooring, doors, sheds, faucets, TV mounting, smart home, and more.',
  url: SITE,
  telephone: '+1-412-353-5341',
  email: 'info@handledhome.net',
  foundingDate: '2026',
  identifier: {
    '@type': 'PropertyValue',
    propertyID: 'Pennsylvania Home Improvement Contractor Registration',
    value: 'PA217831',
  },
  // Facebook page and Google Business Profile (Maps). Hours must match the Google profile.
  sameAs: ['https://www.facebook.com/HandledHomePGH/', 'https://www.google.com/maps?cid=6107344538675825405'],
  openingHoursSpecification: [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '07:00', closes: '19:00' },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: '08:00', closes: '17:00' },
  ],
  priceRange: '$$',
  image: SITE + 'social-preview-v5.png',
  logo: { '@type': 'ImageObject', url: SITE + 'handled-home-logo-cropped.svg' },
  address: { '@type': 'PostalAddress', addressLocality: 'Moon Township', addressRegion: 'PA', postalCode: '15108', addressCountry: 'US' },
  geo: { '@type': 'GeoCoordinates', latitude: 40.5126, longitude: -80.1673 },
  areaServed: TOWNS.map(name => ({ '@type': 'City', name })),
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Handyman Services',
    itemListElement: SERVICES.map(name => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name } })),
  },
};

const WEBSITE = {
  '@type': 'WebSite', '@id': SITE + '#website', url: SITE, name: 'Handled Home',
  alternateName: ['Handled Home LLC', 'handledhome.net'], inLanguage: 'en-US', publisher: REF,
};

const ENTITIES = { amp: '&', quot: '"', '#39': "'", nbsp: ' ', mdash: '—', ndash: '–', rsquo: '’', lt: '<', gt: '>' };
const text = s => s.replace(/<[^>]+>/g, '').replace(/&(#?\w+);/g, (m, e) => ENTITIES[e] || m).replace(/\s+/g, ' ').trim();
const abs = (src, page) => new URL(src, SITE + page).href;
const isBusiness = n => n['@id'] === ID && [].concat(n['@type'] || []).includes('LocalBusiness');

const page = (type, file, name, extra) => Object.assign({
  '@type': type, '@id': `${SITE}${file}#webpage`, url: SITE + file, name,
  isPartOf: { '@id': SITE + '#website' }, about: REF,
}, extra);

function faqPage(html) {
  const items = [...html.matchAll(/<div class="faq-item">\s*<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)];
  return {
    '@type': 'FAQPage',
    mainEntity: items.map(m => ({ '@type': 'Question', name: text(m[1]), acceptedAnswer: { '@type': 'Answer', text: text(m[2]) } })),
  };
}

function projectList(html, file) {
  const sections = html.split(/(?=<div class="section work-section" id=")/).slice(1);
  return {
    '@type': 'ItemList',
    name: 'Completed projects by Handled Home',
    numberOfItems: sections.length,
    itemListElement: sections.map((s, i) => {
      const url = `${SITE}${file}#${s.match(/id="([^"]+)"/)[1]}`;
      const facts = [...s.matchAll(/<dd>([\s\S]*?)<\/dd>/g)].map(m => text(m[1]));
      return {
        '@type': 'ListItem', position: i + 1,
        item: {
          '@type': 'CreativeWork', '@id': url, url,
          name: text(s.match(/<h2>([\s\S]*?)<\/h2>/)[1]),
          description: text(s.match(/<p class="muted-center">([\s\S]*?)<\/p>/)[1]),
          about: facts[0],
          contentLocation: { '@type': 'Place', name: facts[1] },
          creator: REF,
          image: [...s.matchAll(/<img src="([^"]+)" alt="([^"]+)"/g)].map(m => ({
            '@type': 'ImageObject', contentUrl: abs(m[1], file), caption: text(m[2]),
          })),
        },
      };
    }),
  };
}

const without = (graph, ...types) => graph.filter(n => !types.includes(n['@type']));
const PAGES = {
  'index.html': g => [...without(g, 'WebSite'), WEBSITE],
  'about-handled-home.html': g => [...without(g, 'AboutPage'), page('AboutPage', 'about-handled-home.html', 'About Handled Home', { mainEntity: REF })],
  'contact/index.html': g => [...without(g, 'ContactPage'), page('ContactPage', 'contact/', 'Contact Handled Home', { mainEntity: REF })],
  'frequently-asked-questions.html': (g, html) => g.map(n => (n['@type'] === 'FAQPage' ? faqPage(html) : n)),
  'our-work.html': (g, html) => [...without(g, 'CollectionPage'), page('CollectionPage', 'our-work.html', 'Our Work', { mainEntity: projectList(html, 'our-work.html') })],
};

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (e.isDirectory()) return /^(\.git|design|node_modules|img)$/.test(e.name) ? [] : htmlFiles(path.join(dir, e.name));
    return e.name.endsWith('.html') ? [path.join(dir, e.name)] : [];
  });
}

let changed = 0;
for (const file of htmlFiles(ROOT)) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const before = fs.readFileSync(file, 'utf8');
  const after = before.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (m, open, body, close) => {
    const data = JSON.parse(body);
    let graph = (data['@graph'] || [data]).map(n => (isBusiness(n) ? { ...n, ...BUSINESS } : n));
    for (const n of graph) {
      delete n['@context'];
      if (n['@type'] === 'BlogPosting') n.author = { '@type': 'Organization', '@id': ID, name: 'Handled Home', url: SITE };
    }
    if (PAGES[rel]) graph = PAGES[rel](graph, before);
    const nodes = graph.map(n => '    ' + JSON.stringify(n).replace(/</g, '\\u003c')).join(',\n');
    const eol = before.includes('\r\n') ? '\r\n' : '\n';
    return `${open}\n{\n  "@context": "https://schema.org",\n  "@graph": [\n${nodes}\n  ]\n}\n${close}`.replace(/\n/g, eol);
  });
  if (after !== before) { fs.writeFileSync(file, after); changed++; }
}
console.log(`Structured data updated on ${changed} page(s).`);
