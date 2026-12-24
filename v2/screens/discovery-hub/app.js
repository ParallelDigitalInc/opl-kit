// Discovery Hub · mobile prototype (rebuilt to the Figma frames, 15 Dec).
// Figma: Playground 7 (1Dw5LVosea98IGxNHyn7aB), section "Discovery hub" 519:22106:
//   Mobile · Discovery Hub v2 474:14954 (frames 1–28) and onboarding 413:3954 (frames 1–13).
// Every size, gap, padding, type style and colour role below is taken from those frames (layer dumps), so the
// prototype matches them; interactions and motion sit on top. The shell (stage, presenter, status bar, sky clouds,
// sheets, nav, toast, page transitions) is shared with ../loan-application.
import * as ui from '../../js/ui.js';
import { icon } from '../../js/icons.js';
import { init, backToOtherHub, away } from '../../js/core.js';

init();
const app = document.getElementById('app');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = ui.esc;
// Resolved from this module, so the page works wherever its HTML is served from.
const asset = (p) => new URL(p, import.meta.url).href;
const P = (n) => asset(`img/p/${String(n).padStart(2, '0')}.jpg`);
const RANK = asset('img/rank.svg');
const RANKS = [RANK, asset('img/rank-silver.svg'), asset('img/rank-bronze.svg')];
const BMR_IMG = { Excellent: asset('img/bmr2.svg'), Moderate: asset('img/bmr4.svg') };
const MITRA = asset('../../assets/img/ai-mitra.svg');

/* ---------------- Data (copy as in the frames) ---------------- */
const SILK = [['Banarasi silk saree', 'HSN 5007 · Minimum order 20 pcs', 37], ['Katan silk fabric', 'HSN 5007 · Minimum order 100 m', 38], ['Silk dupatta', 'HSN 6214 · Minimum order 50 pcs', 39], ['Tussar silk fabric', 'HSN 5007 · Minimum order 100 m', 31]];
const B = {
  sundar: { name: 'Sundar Textiles Co.', loc: 'Mumbai, Maharashtra', ent: 'Micro', sector: 'Silk weaving', tier: 'Excellent', covers: [49, 36, 52], logo: 17, exp: '9 years', cons: 'Partnership', sells: 'Gujarat, Maharashtra +3', owner: 'Ramesh Sundaram', phone: '022 2456 7810', email: 'sales@sundartextiles.in', about: 'Third-generation silk weavers from Mumbai. We make Banarasi sarees, dupattas and silk fabric for retailers and boutiques.', buys: ['Silk yarn', 'Zari', 'Dyes', 'Packaging'] },
  ambica: { name: 'Shree Ambica Packaging', loc: 'Vapi, Gujarat', ent: 'Small', sector: 'Packaging', tier: 'Moderate', covers: [31, 33, 37], logo: 18, priv: true, exp: '6 years', cons: 'Proprietorship' },
  patel: { name: 'Patel Roadlines', loc: 'Surat, Gujarat', ent: 'Small', sector: 'Logistics', tier: 'Excellent', covers: [36, 44, 50], initials: 'PR', sheetImg: 19, kind: 'service', exp: '14 years', cons: 'Partnership', owner: 'Jignesh Patel', about: 'Family-run transport company since 2012. We carry fabric, yarn and garments for textile units in Surat.' },
  kaveri: { name: 'Kaveri Yarn Mills', loc: 'Coimbatore, Tamil Nadu', ent: 'Small', sector: 'Cotton yarn', tier: 'Excellent', covers: [46, 52, 14], logo: 18, exp: '11 years' },
  sachin: { name: 'Sachin Packaging Works', loc: 'Surat, Gujarat', ent: 'Micro', sector: 'Packaging', tier: 'Excellent', covers: [32, 53, 54], logo: 19, exp: '09 years' },
  ambicadye: { name: 'Ambica Dyeing Works', loc: 'Surat, Gujarat', ent: 'Small', sector: 'Dyeing', tier: 'Moderate', covers: [33, 38, 39], logo: 20, exp: '12 years' },
  aarti: { name: 'Aarti Spinners', loc: 'Rajkot, Gujarat', ent: 'Medium', sector: 'Cotton yarn', tier: 'Excellent', covers: [34, 55, 56], logo: 21, exp: '15 years' },
  sangam: { name: 'Sangam Cotspin', loc: 'Ahmedabad, Gujarat', ent: 'Small', sector: 'Cotton yarn', tier: 'Moderate', covers: [35, 38, 39], logo: 22, exp: '7 years' },
  navrang: { name: 'Navrang Fibres', loc: 'Indore, Madhya Pradesh', ent: 'Micro', sector: 'Viscose yarn', tier: 'Moderate', covers: [], initials: 'NF', noCat: true, exp: '3 years' },
  cottonking: { name: 'Cotton King Mills', loc: 'Ahmedabad, Gujarat', ent: 'Medium', sector: 'Cotton fabric', tier: 'Excellent', covers: [0, 1, 2], logo: 3, exp: '18 years' },
  shreehari: { name: 'Shree Hari Cotton', loc: 'Rajkot, Gujarat', ent: 'Small', sector: 'Cotton ginning', tier: 'Moderate', covers: [4, 5, 6], logo: 7, exp: '10 years' },
  omcotsyn: { name: 'Om Cotsyn', loc: 'Surat, Gujarat', ent: 'Micro', sector: 'Cotton yarn', tier: 'Excellent', covers: [8, 9, 10], logo: 11, exp: '5 years' },
  gujcotfab: { name: 'Gujarat Cotfab', loc: 'Ahmedabad, Gujarat', ent: 'Small', sector: 'Cotton fabric', tier: 'Excellent', covers: [12, 13, 14], logo: 15, exp: '8 years' },
  aarav: { name: 'Aarav Ethnic Wear', loc: 'Jaipur, Rajasthan', ent: 'Small', sector: 'Ethnic wear', tier: 'Excellent', covers: [37, 38, 39], logo: 25, exp: '9 years', owner: 'Aarav Mehta' },
};

// Profile facts for every business (17 Dec): each profile shows its own owner, states, purchases and products, named
// after what its photos show. Nothing falls back to Sundar Textiles' details.
const PROFILE = {
  sundar: { states: ['Maharashtra', 'Gujarat', 'Karnataka', 'Tamil Nadu', 'Delhi'], items: 12, cat: SILK },
  ambica: { owner: 'Hitesh Desai', states: ['Gujarat', 'Maharashtra', 'Daman'], buys: ['Kraft paper', 'Printing inks', 'Adhesives'], items: 9,
    about: 'Cartons, corrugated boxes and kraft packaging for food, pharma and textile units around Vapi.',
    cat: [['Printed mono cartons', 'HSN 4819 · Minimum order 1,000 pcs', 4], ['Corrugated boxes', 'HSN 4819 · Minimum order 500 pcs', 5], ['Kraft food boxes', 'HSN 4819 · Minimum order 1,000 pcs', 6], ['Kraft pouches', 'HSN 4819 · Minimum order 2,000 pcs', 10]] },
  patel: { states: ['Gujarat', 'Maharashtra', 'Delhi'] },
  kaveri: { owner: 'S. Kumaravel', cons: 'Private Limited', states: ['Tamil Nadu', 'Gujarat', 'Karnataka', 'Maharashtra'], buys: ['Raw cotton', 'Packaging'], items: 18,
    about: 'Ring-spun and combed cotton yarn from our Coimbatore mill, supplied to weavers and knitters across South and West India.',
    cat: [['Cotton yarn 40s', 'HSN 5205 · Minimum order 500 kg', 12], ['Combed cotton yarn', 'HSN 5205 · Minimum order 500 kg', 14], ['Dyed yarn cones', 'HSN 5205 · Minimum order 200 kg', 52], ['Sewing thread', 'HSN 5204 · Minimum order 100 cones', 46]] },
  sachin: { owner: 'Mehul Rana', cons: 'Proprietorship', states: ['Gujarat'], buys: ['Kraft paper', 'Printing inks'], items: 7,
    about: 'Corrugated boxes and paper bags for garment and textile units in Sachin GIDC.',
    cat: [['Corrugated boxes', 'HSN 4819 · Minimum order 500 pcs', 5], ['Kraft carry bags', 'HSN 4819 · Minimum order 1,000 pcs', 9], ['Paper shopping bags', 'HSN 4819 · Minimum order 1,000 pcs', 8], ['Kraft pouches', 'HSN 4819 · Minimum order 2,000 pcs', 10]] },
  ambicadye: { owner: 'Dinesh Patel', cons: 'Partnership', states: ['Gujarat', 'Maharashtra'], buys: ['Dyes', 'Chemicals', 'Grey fabric'], items: 6,
    about: 'Yarn and fabric dyeing on job work for weavers in Pandesara and Sachin.',
    cat: [['Reactive-dyed yarn', 'HSN 5205 · Minimum order 200 kg', 52], ['Thread dyeing', 'Job work · Minimum order 100 kg', 46], ['Dyed sewing thread', 'HSN 5204 · Minimum order 100 cones', 38], ['Warp dyeing', 'Job work · Minimum order 500 m', 39]] },
  aarti: { owner: 'Rakesh Vora', cons: 'Private Limited', states: ['Gujarat', 'Maharashtra', 'Tamil Nadu', 'Punjab', 'West Bengal'], buys: ['Raw cotton', 'Spare parts'], items: 24,
    about: 'Open-end and ring-spun cotton yarn from a 40,000-spindle unit in Rajkot.',
    cat: [['Cotton yarn 30s', 'HSN 5205 · Minimum order 1,000 kg', 13], ['Cotton yarn 40s', 'HSN 5205 · Minimum order 1,000 kg', 12], ['Combed cotton yarn', 'HSN 5205 · Minimum order 500 kg', 14], ['Dyed yarn cones', 'HSN 5205 · Minimum order 200 kg', 52]] },
  sangam: { owner: 'Kiran Shah', cons: 'Partnership', states: ['Gujarat', 'Rajasthan'], buys: ['Raw cotton'], items: 8,
    about: 'Cotton and blended yarn for powerloom weavers in Ahmedabad and Bhilwara.',
    cat: [['Combed cotton yarn', 'HSN 5205 · Minimum order 500 kg', 14], ['Cotton yarn 40s', 'HSN 5205 · Minimum order 500 kg', 12], ['Dyed yarn cones', 'HSN 5205 · Minimum order 200 kg', 52], ['Sewing thread', 'HSN 5204 · Minimum order 100 cones', 46]] },
  navrang: { owner: 'Anil Jain', cons: 'Proprietorship', states: ['Madhya Pradesh', 'Gujarat'], buys: ['Viscose staple fibre'],
    about: 'Viscose and blended yarn for weavers in Indore and Ujjain.' },
  cottonking: { owner: 'Pratik Mehta', cons: 'Private Limited', states: ['Gujarat', 'Maharashtra', 'Rajasthan', 'Delhi'], buys: ['Cotton yarn', 'Dyes'], items: 15,
    about: 'Cotton poplin, cambric and twill woven on our own looms in Narol, Ahmedabad.',
    cat: [['Cotton poplin', 'HSN 5208 · Minimum order 500 m', 36], ['Cotton cambric', 'HSN 5208 · Minimum order 500 m', 37], ['Cotton twill', 'HSN 5209 · Minimum order 300 m', 54], ['Greige fabric', 'HSN 5208 · Minimum order 1,000 m', 32]] },
  shreehari: { owner: 'Bharat Patel', cons: 'Proprietorship', states: ['Gujarat', 'Tamil Nadu'], buys: ['Seed cotton'], items: 3,
    about: 'Ginning and pressing of Shankar-6 cotton near Rajkot.',
    cat: [['Ginned cotton bales', 'HSN 5201 · Minimum order 50 bales', 14], ['Cotton lint', 'HSN 5201 · Minimum order 20 bales', 13], ['Cotton yarn waste', 'HSN 5202 · Minimum order 500 kg', 12]] },
  omcotsyn: { owner: 'Om Prakash Gupta', cons: 'Proprietorship', states: ['Gujarat', 'Maharashtra'], buys: ['Raw cotton'], items: 6,
    about: 'Cotton yarn and sewing thread for garment units in Surat.',
    cat: [['Cotton yarn 40s', 'HSN 5205 · Minimum order 500 kg', 12], ['Dyed yarn cones', 'HSN 5205 · Minimum order 200 kg', 52], ['Sewing thread', 'HSN 5204 · Minimum order 100 cones', 46], ['Combed cotton yarn', 'HSN 5205 · Minimum order 500 kg', 14]] },
  gujcotfab: { owner: 'Nirav Shah', cons: 'Partnership', states: ['Gujarat', 'Maharashtra', 'Karnataka'], buys: ['Cotton yarn', 'Dyes'], items: 11,
    about: 'Shirting and dress material in cotton, woven and finished in Ahmedabad.',
    cat: [['Cotton shirting', 'HSN 5208 · Minimum order 500 m', 36], ['Handloom cotton', 'HSN 5208 · Minimum order 200 m', 53], ['Cotton twill', 'HSN 5209 · Minimum order 300 m', 54], ['Greige fabric', 'HSN 5208 · Minimum order 1,000 m', 32]] },
  aarav: { cons: 'Proprietorship', states: ['Rajasthan', 'Delhi', 'Gujarat'], buys: ['Cotton fabric', 'Cambric', 'Buttons'], items: 10,
    about: 'Kurta sets and ethnic wear made in Jaipur for retailers across North India.',
    cat: [['Silk kurta fabric', 'HSN 5007 · Minimum order 100 m', 31], ['Cotton kurta fabric', 'HSN 5208 · Minimum order 200 m', 37], ['Thread work', 'Job work · Minimum order 50 pcs', 38], ['Dupatta fabric', 'HSN 5007 · Minimum order 100 m', 39]] },
};
Object.entries(PROFILE).forEach(([k, v]) => { if (B[k]) Object.assign(B[k], v); });
// Your connections' profiles (17 Dec): a row in My network opens the business, so each one needs a page
Object.assign(B, {
  krishna: { name: 'Krishna Tex Prints', loc: 'Surat, Gujarat', ent: 'Small', sector: 'Fabric printing', tier: 'Excellent', logo: 7, exp: '11 years', cons: 'Proprietorship', owner: 'Krishna Patel', states: ['Gujarat', 'Maharashtra'], buys: ['Grey fabric', 'Printing inks'], noCat: true, about: 'Screen and digital printing on cotton and rayon for kurti and dress-material makers.' },
  nandini: { name: 'Nandini Kurtis', loc: 'Ahmedabad, Gujarat', ent: 'Micro', sector: 'Kurtis', tier: 'Excellent', logo: 11, exp: '6 years', cons: 'Proprietorship', owner: 'Nandini Shah', states: ['Gujarat', 'Rajasthan'], buys: ['Cotton fabric', 'Cambric', 'Laces'], noCat: true, about: 'Cotton and rayon kurtis for boutiques and online sellers.' },
  patil: { name: 'Patil Transport Co.', loc: 'Surat, Gujarat', ent: 'Small', sector: 'Logistics', tier: 'Excellent', initials: 'PT', kind: 'service', exp: '10 years', cons: 'Partnership', owner: 'Rahul Patil', states: ['Gujarat', 'Maharashtra'], about: 'Part and full truck loads for textile units in and around Surat.' },
  shreeji: { name: 'Shreeji Uniforms', loc: 'Vadodara, Gujarat', ent: 'Small', sector: 'School uniforms', tier: 'Excellent', logo: 26, exp: '15 years', cons: 'Partnership', owner: 'Mehul Joshi', states: ['Gujarat'], buys: ['Uniform shirting', 'Poplin', 'Buttons'], noCat: true, about: 'Uniforms for schools across central Gujarat.' },
  anand: { name: 'Anand Exports', loc: 'Tiruppur, Tamil Nadu', ent: 'Medium', sector: 'Garment exports', tier: 'Excellent', logo: 27, exp: '18 years', cons: 'Private Limited', owner: 'Anand Kumar', states: ['Tamil Nadu', 'Karnataka'], buys: ['Cotton fabric', 'Knitted fabric', 'Labels'], noCat: true, about: 'Knit and woven garments for buyers in Europe and the Middle East.' },
  gupta: { name: 'Gupta Buttons & Zips', loc: 'New Delhi, Delhi', ent: 'Micro', sector: 'Trims and buttons', tier: 'Moderate', initials: 'GB', exp: '20 years', cons: 'Proprietorship', owner: 'Rakesh Gupta', states: ['Delhi', 'Gujarat', 'Punjab'], buys: ['Polyester resin', 'Zip tape'], noCat: true, about: 'Buttons, zips and trims for garment makers.' },
  desai: { name: 'Desai & Co.', loc: 'Surat, Gujarat', ent: 'Small', sector: 'Chartered accountants', tier: 'Excellent', logo: 3, exp: '22 years', cons: 'Partnership', owner: 'CA Hitesh Desai', states: ['Gujarat'], buys: [], noCat: true, about: 'GST, audit and loan papers for textile units in Surat.' },
});
// Products as the catalogue holds them (go-live step 3 fields): photos, name, HSN, minimum order and unit, the
// details buyers look for, and a group. Read from each business's own catalogue, so an enquiry carries its units.
const UNIT_WORD = { m: 'metres', pcs: 'pieces', kg: 'kg', cones: 'cones', bales: 'bales' };
const unitWord = (u) => UNIT_WORD[u] || u || 'metres';
const PHOTO_POOL = { silk: [37, 31, 33, 53, 32], yarn: [12, 13, 14, 52, 46], pack: [4, 5, 6, 9, 10, 8], fabric: [36, 32, 37, 54, 53], thread: [46, 52, 38, 39] };
const poolOf = (b) => (/silk|ethnic/i.test(b.sector) ? 'silk' : /yarn|ginning/i.test(b.sector) ? 'yarn' : /pack/i.test(b.sector) ? 'pack' : /dye/i.test(b.sector) ? 'thread' : 'fabric');
const PDETAIL = {
  'Banarasi silk saree': { group: 'Sarees', n: 4, about: 'Pure silk with a zari border and pallu. 5.5 m saree with a 0.8 m blouse piece.' },
  'Katan silk fabric': { group: 'Silk fabric', n: 3, about: 'Pure katan silk, 44 inches wide. Plain or with woven butis, dyed to order.' },
  'Silk dupatta': { group: 'Dupattas', n: 1, about: '2.25 m pure silk dupatta with a woven border.' },
  'Tussar silk fabric': { group: 'Silk fabric', n: 3, about: 'Natural tussar silk, 44 inches wide, with its own slub texture.' },
};
function catOf(b) {
  return (b.cat || []).map(([name, meta, img], i) => {
    const h = /HSN (\d+)/.exec(meta); const mo = /Minimum order ([\d,]+) (\w+)/.exec(meta); const d = PDETAIL[name] || {};
    const n = d.n ?? (i % 3 === 2 ? 1 : 3);
    return { name, img, hsn: h ? h[1] : null, moq: mo ? +mo[1].replace(/,/g, '') : 0, unit: mo ? mo[2] : 'm', photos: [img, ...PHOTO_POOL[poolOf(b)].filter((x) => x !== img).slice(0, n - 1)], about: d.about || '', group: d.group || b.sector };
  });
}
const prodLine = (p) => `${p.hsn ? `HSN ${p.hsn}` : 'Job work'} · Minimum order ${digits(p.moq)} ${p.unit || 'm'}`;
// Who you know there: three businesses from your network, named, with a count per business
const mutualOf = (id) => { const ids = Object.keys(B).filter((k) => k !== id && B[k].logo != null).slice((id.length % 4), (id.length % 4) + 3); return { ids, n: 6 + ((id.charCodeAt(0) + id.length) % 15) }; };
const HOME_RAILS = [
  { title: 'Suggested for you', icon: 'stars', ids: ['sundar', 'ambica', 'patel', 'kaveri'] },
  { title: 'In your city', sub: 'Businesses in Surat', icon: 'map-point', ids: ['sachin', 'ambicadye'] },
  { title: 'Cotton yarn suppliers', sub: 'Popular with businesses like you', icon: 'box', ids: ['aarti', 'sangam', 'navrang'] },
];
const RESULTS = ['cottonking', 'shreehari', 'omcotsyn', 'gujcotfab'];
// The promo slot's three cards (498:20947): the same Business card component, scaled 0.36 at the sides and 0.48 in front.
const HERO = [
  { name: 'Sundar Textiles Co.', loc: 'Mumbai, Maharashtra', ent: 'Micro', sector: 'Silk weaving', tier: 'Excellent', covers: [30, 46, 47], logo: 25 },
  { name: 'Sundar Textiles Co.', loc: 'Mumbai, Maharashtra', ent: 'Micro', sector: 'Silk weaving', tier: 'Excellent', covers: [37, 38, 39], logo: 24 },
  { name: 'Sundar Textiles Co.', loc: 'Mumbai, Maharashtra', ent: 'Micro', sector: 'Silk weaving', covers: [48, 49, 50], logo: 51 },
];
const PEOPLE = {
  aarav: { name: 'Aarav Ethnic Wear', logo: 25, online: true }, krishna: { name: 'Krishna Tex Prints', logo: 7, online: true },
  nandini: { name: 'Nandini Kurtis', logo: 11 }, desai: { name: 'Desai & Co.', logo: 3 },
  patil: { name: 'Patil Transport Co.', initials: 'PT' }, ambicadye: { name: 'Ambica Dyeing Works', logo: 15 },
  shreeji: { name: 'Shreeji Uniforms', logo: 26, online: true }, anand: { name: 'Anand Exports', logo: 27 },
  gupta: { name: 'Gupta Buttons & Zips', initials: 'GB' }, ganpati: { name: 'Ganpati Yarn Traders', initials: 'GY' }, sangam: { name: 'Sangam Cotspin', initials: 'SC', online: true },
  laxmi: { name: 'Shree Laxmi Weaving', initials: 'SL' }, kiran: { name: 'Kiran Dye House', initials: 'KD' }, navrang: { name: 'Navrang Fibres', initials: 'NF' },
  bharat: { name: 'Bharat Uniforms', logo: 21 }, zenith: { name: 'Zenith Threads', logo: 28 },
};
const NETWORK = [['krishna', 'Fabric printer · Surat'], ['nandini', 'Kurti maker · Ahmedabad'], ['patil', 'Transporter · Surat'], ['ambicadye', 'Job-work dyeing · Surat'], ['shreeji', 'School uniforms · Vadodara'], ['anand', 'Garment exporter · Tiruppur'], ['gupta', 'Trims and buttons · Delhi'], ['desai', 'Chartered accountants · Surat']];
const THREADS = [['aarav', 'We need cambric every month for our kurta sets. Can you share rates for 60s count?', 'Now', 1], ['krishna', 'Can you share rates for 500 m of poplin?', '10:42', 2], ['nandini', 'Thanks for connecting. Sending our catalogue.', 'Yesterday', 1], ['desai', 'You: GST invoice copies attached.', 'Mon'], ['patil', 'Truck can pick up on Friday morning.', 'Mon'], ['ambicadye', 'You: Shade card received, thanks.', '28 Nov'], ['shreeji', 'Need 2,000 m for the school order.', '26 Nov'], ['ganpati', 'You: Please share the 40s count rate.', '24 Nov'], ['sangam', 'Sample dispatched today.', '21 Nov'], ['laxmi', 'You: Thanks, will confirm by Monday.', '19 Nov'], ['kiran', 'You: Can you do reactive dyes?', '17 Nov'], ['navrang', 'Price list attached.', '14 Nov']];
// What each thread is about (17 Dec): a B2B inbox shows the enquiry or quotation behind a chat
const THREAD_CTX = { aarav: ['enq', 'Enquiry received · Cambric 60s'], krishna: ['enq', 'Enquiry received · Cotton poplin · 500 m'], shreeji: ['enq', 'Enquiry received · Uniform shirting · 2,000 m'],
  ganpati: ['enq', 'Enquiry sent · Cotton yarn 40s'], kiran: ['enq', 'Enquiry sent · Reactive dyeing'], navrang: ['quote', 'Quotation received · Block print fabric'], sangam: ['quote', 'Quotation received · Cotton yarn 30s'] };
const REQS0 = () => [
  { id: 'r1', type: 'connect', who: 'bharat', meta: 'Uniform maker · Pune · 2h', note: '“Looking for a poplin supplier for school orders.”' },
  { id: 'r2', type: 'message', who: 'krishna', meta: 'Fabric printer · Surat · 4h', note: '“Can you share rates for 500 m of poplin?”' },
  { id: 'r3', type: 'catalogue', who: 'shreeji', meta: 'School uniforms · Vadodara · 1d', note: 'Wants to see your full catalogue' },
  { id: 'r4', type: 'bmr', who: 'gupta', meta: 'Trims and buttons · Delhi · 1d', note: 'Asked to see your BMR score' },
  { id: 'r5', type: 'connect', who: 'zenith', meta: 'Embroidery threads · Ludhiana · 2d' },
  { id: 'r6', type: 'catalogue', who: 'anand', meta: 'Garment exporter · Tiruppur · 3d', note: 'Wants to see your full catalogue' },
];
const REQ_TYPE = { connect: ['Ignore', 'Accept'], message: ['Ignore', 'Reply'], catalogue: ['Decline', 'Share catalogue'], bmr: ['Decline', 'Share BMR'] };
const MINE = [{ name: 'Cotton cambric 60s, white', hsn: '5208', moq: 500, img: 37 }, { name: 'Cotton cambric 60s, off-white', hsn: '5208', moq: 500, img: 42 }, { name: 'Cotton poplin 40s, white', hsn: '5208', moq: 500, img: 43 }, { name: 'Cotton voile 80s, white', hsn: '5208', moq: 300, img: 39 }, { name: 'Rayon slub, natural', hsn: '5516', moq: 400, img: 38 }];
const MYCAT = [['Cotton poplin 60s', 'Plain weave', 37], ['Cambric 40s', 'Bleached', 38], ['Uniform check shirting', 'Yarn-dyed checks', 39], ['Grey cotton fabric', 'Unbleached', 31], ['Printed rayon', 'Digital print', 33], ['Cotton voile', 'No photo', null]];
const NEEDS = [['Cotton voile 60s', 'Two MOQs found · pick one', 'Pick one', 42], ['Linen blend shirting', 'No HSN · we suggest 5309', 'Use 5309', 43], ['Dobby check, navy', 'Photo is blurry', 'Keep photo', 44], ['Cambric, white', 'Looks like a duplicate', 'Keep both', 45]];
const READY = [['Cotton poplin 40s, white', 'Page 3 · HSN 5208', 43], ['Cotton poplin 40s, sky blue', 'Page 4 · HSN 5208', 45], ['Cotton poplin 40s, navy', 'Page 5 · HSN 5208', 44], ['Shirting check, white', 'Page 13 · HSN 5209', 42], ['Cotton poplin 60s, white', 'Page 8 · HSN 5208', 46], ['Oxford, sky blue', 'Page 19 · HSN 5209', 47]];
const CAT_GROUPS = [['Cotton fabrics', 20, [['Cotton poplin 40s, white', 42], ['Cotton poplin 40s, sky blue', 43], ['Cotton poplin 40s, navy', 44], ['Cotton poplin 60s, white', 45]]], ['Yarn', 4, [['Cotton yarn 30s, carded', 46], ['Cotton yarn 40s, combed', 52]]], ['Printed fabrics', 4, [['Block print cotton, indigo', 50], ['Floral print voile', 42]]]];
const BUY_SUGG = ['Cotton yarn 40s', 'Reactive dyes', 'Corrugated boxes', 'Sizing chemicals', 'Cotton yarn 60s', 'Polyester yarn'];
const SVC_SUGG = ['Transport', 'Dyeing job work', 'Machine repair', 'Printing job work', 'Warehousing', 'Packing services'];
const YARN = [['Cotton yarn 40s', 'Yarn · HSN 5205'], ['Cotton yarn 60s', 'Yarn · HSN 5205'], ['Polyester yarn', 'Yarn · HSN 5402'], ['Viscose yarn', 'Yarn · HSN 5510'], ['Linen yarn', 'Yarn · HSN 5306']];
const AI_ABOUT = 'Since 2008 we weave cotton poplin, cambric and shirting at our Sachin GIDC unit in Surat, and supply wholesalers and uniform makers.';
// Your catalogue's HSN and minimum order, for the grid (the same lines buyers see on your tiles)
const MYMETA = [['5208', '500 m'], ['5208', '500 m'], ['5208', '300 m'], ['5208', '1,000 m'], ['5516', '300 m'], ['5208', '500 m']];
const HSN_TYPE = { 5208: 'Cotton fabric', 5209: 'Cotton fabric', 5210: 'Cotton fabric', 5512: 'Synthetic fabric', 5516: 'Rayon fabric', 5007: 'Silk fabric', 5205: 'Cotton yarn' };
const typeOf = (hsn) => HSN_TYPE[String(hsn).slice(0, 4)] || 'Other';
const myCat0 = () => MYCAT.map(([name, sub, img], i) => ({ name, sub, img, hsn: MYMETA[i][0], moq: MYMETA[i][1] }));
const CERTS0 = () => [['ISO 9001:2015', 'No. 990511 · Valid till Mar 2027'], ['Udyam registration', 'UDYAM-GJ-22-0047821']];
const MBF0 = () => ({ vis: 'all', type: new Set(), nophoto: false });
const fCopy = (f) => ({ vis: f.vis, type: new Set(f.type), nophoto: f.nophoto });
const ME = { name: 'Ratan Fabrics Pvt. Ltd.', loc: 'Surat, Gujarat', logo: 24, tier: 'Excellent' };

/* ---------------- State ---------------- */
const fresh = () => ({
  route: 'home', sheet: null, toast: null,
  live: false, notify: false, muted: false, catReq: new Set(), conn: new Set(['aarav', 'krishna', 'nandini', 'patil', 'ambicadye', 'shreeji', 'anand', 'gupta', 'desai']), req: new Set(), saved: new Set(), homeEntered: false, heroOrder: [0, 1, 2],
  q: '', results: 'ready', moreResults: false, sort: 'Relevance',
  filt: { look: new Set(['Sellers']), act: new Set(['Manufacturing']), loc: ['Gujarat', 'Maharashtra'], ent: new Set(['Small']), bmr: new Set(), years: '5+' },
  profile: 'sundar', product: 1, prodSaved: true,
  enq: { product: null, qty: '', pick: false },
  quote: { product: null, qty: '', rate: '', gst: '', pick: false }, revising: false,
  chat: 'aarav', msgs: {}, typing: false,
  reqs: REQS0(), reqF: 'all', net: 'conn', netQ: '', msgQ: '', msgF: 'all', readT: new Set(),
  mbView: 'list', mbHidden: new Set([5]), mycat: myCat0(), certs: CERTS0(), mbF: MBF0(), mbFd: null, mbNew: null, ap: null, cd: null, certNew: null,
  privacy: { About: 'Connections only', Catalogue: 'Everyone', 'BMR score': 'Everyone', 'Customer concentration badge': 'Everyone', 'Addresses and plant locations': 'Everyone', 'Certifications and licences': 'Connections only', 'GST, PAN and HSN': 'On request', 'Phone, email and key people': 'On request' },
  priv: false, blocked: [['QuickTrade Exports', '12 Nov'], ['GreenLeaf Organics', '15 Nov'], ['BrightFuture Tech', '18 Nov']],
  ob: { about: 'We make cotton poplin and shirting at our unit in Surat, Gujarat. We sell to textile wholesalers.', aiBusy: false,
    vis: { contacts: 1, about: 1, places: 1, sell: 0, buy: 2, svc: 2, bmr: 1, badge: 0, cert: 1, l0: 1, l1: 1, l2: 0, l3: 0, l4: 2 },
    places: [true, true, false], hideAddr: false, pan: false, exp: false,
    upload: 0, fixed: new Set(), unchecked: new Set(), more: false, added: 0, manual: null, catTab: 'products', open: new Set(['Cotton fabrics']), catQ: '',
    buys: new Set(), svcs: new Set(), buyQ: '', certs: 0 },
});
let S = fresh();
const stack = [];
let timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

/* ---------------- Atoms ---------------- */
// Finance Hub's status bar, so the phone reads the same in every hub
const status = () => `<div class="status" aria-hidden="true"><span>9:41</span><span class="status__icons"><i></i><i></i><i></i></span></div>`;
const T0 = performance.now();
const drift = (period, p0) => `animation-delay:-${((p0 * period + (performance.now() - T0) / 1000) % period).toFixed(2)}s`;
// Sky variants, as drawn: home 600 at 0 · profile 288 · My business 335 · sub-screens 600 at −90 · onboarding band 203.
const sky = (kind) => kind === 'ob'
  ? '<div class="dh-obsky" aria-hidden="true"><i class="cloud dh-obsky__cloud"></i></div>'
  : `<div class="skytop dh-sky dh-sky--${kind}" aria-hidden="true"><i class="cloud cloud--r" style="${drift(106, 702 / 850)}"></i><i class="cloud cloud--l" style="${drift(85, 182 / 682)}"></i></div>`;
const ibtn = (name, label, act, o = {}) => `<button type="button" class="dh-ib dh-ib--${o.size || 40} ${o.v ? `dh-ib--${o.v}` : 'dh-ib--outline'} ${o.cls || ''}" data-act="${act}" aria-label="${esc(label)}"${o.attrs || ''}>${icon(name, o.icon || (o.size === 36 ? 16 : 20))}${o.extra || ''}</button>`;
// App bar (Figma "App bar": pad 8 16, gap 8; 36 back on surfaceContainer, title titleSmall/medium 14)
const appBar = (title, right = '', o = {}) => `<header class="dh-appbar ${o.h52 ? 'dh-appbar--52' : ''}">${ibtn('arrow-left', 'Back', o.back || 'back', { size: 36, v: 'tonal' })}${o.contact || `<h1 class="dh-appbar__title">${esc(title)}</h1>`}${right}</header>`;
const btn = (label, act, o = {}) => ui.button({ label, size: o.size || 'md', variant: o.variant || 'primary', iconLeft: o.iconLeft, iconRight: o.iconRight, block: o.block, disabled: o.disabled, className: o.className, attrs: { 'data-act': act, ...(o.attrs || {}) } });
const tag = (t) => `<span class="dh-tag">${esc(t)}</span>`;
const count = (n) => `<span class="dh-count">${n}</span>`;
const bmr = (tier = 'Excellent') => `<span class="dh-bmr ${tier === 'Moderate' ? 'dh-bmr--mod' : ''}"><img src="${BMR_IMG[tier] || BMR_IMG.Excellent}" alt="BMR ${tier === 'Moderate' ? 4 : 2}">${tier}</span>`;
const initialsOf = (o) => o.initials || o.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
// Logo with the business's rank badge (Figma "Avatar · rank": 8px white ring, 3px warm stroke, badge bottom-right)
const avatarRank = (o, size = 48) => `<span class="dh-ar dh-ar--${size}"><span class="dh-ar__logo">${o.logo != null ? `<img src="${P(o.logo)}" alt="">` : `<b>${initialsOf(o)}</b>`}</span><img class="dh-ar__rank" src="${RANK}" alt=""></span>`;
// List avatar (40): photo or initials on primaryContainer, optional presence dot
const av40 = (id, rank) => { const p = PEOPLE[id] || (B[id] ? { name: B[id].name, logo: B[id].logo } : { name: id }); return `<span class="dh-av">${p.logo != null ? `<img src="${P(p.logo)}" alt="">` : `<b>${initialsOf(p)}</b>`}${rank != null ? `<img class="dh-av__rank" src="${RANKS[rank % 3]}" alt="">` : p.online ? '<i class="dh-online"></i>' : ''}</span>`; };
const nameOf = (id) => (PEOPLE[id] || B[id] || { name: id }).name;
const searchField = (o) => `<label class="dh-field dh-field--${o.h || 36} ${o.focus ? 'is-focus' : ''} ${o.cls || ''}">${icon('magnifer', 16)}<input type="search" ${o.input ? `data-input="${o.input}"` : ''} value="${esc(o.value || '')}" placeholder="${esc(o.ph)}" aria-label="${esc(o.ph)}"${o.auto ? ' autofocus' : ''}${o.readonly ? ' readonly' : ''}>${o.clear && o.value ? `<button type="button" class="dh-field__x" data-act="${o.clear}" aria-label="Clear">${icon('close-circle', 16)}</button>` : ''}</label>`;
const chipBtn = (label, o = {}) => `<button type="button" class="dh-chip ${o.close ? "dh-chip--x" : ""} ${o.on ? (o.charcoal ? 'is-charcoal' : 'is-on') : ''} ${o.cls || ''}" data-act="${o.act || 'noop'}"${o.data || ''} aria-pressed="${!!o.on}">${o.lead ? icon(o.lead, 16) : ''}<span>${esc(label)}</span>${o.close ? icon('close', 16) : ''}${o.down ? icon('alt-arrow-down', 16) : ''}</button>`;
const toastFor = (text, act = null) => { S.toast = { text, act, id: Date.now() }; renderToast(); };
const sk = (w, h = 12, c = '') => `<span class="sk ${c}" style="width:${w};height:${h}px"></span>`;
const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const digits = (n) => Math.round(n).toLocaleString('en-IN');

/* ---------------- Business card · Connect (474:15050) ---------------- */
function connectBtn(id) {
  if (S.conn.has(id)) return btn('Message', 'chat-with', { variant: 'secondary', iconLeft: 'chat-round-line', block: true, attrs: { 'data-id': id } });
  if (S.req.has(id)) return btn('Request sent', 'noop', { variant: 'secondary', iconLeft: 'clock-circle', block: true, className: 'is-sent', attrs: { 'data-id': id, disabled: true } });
  return btn('Connect', 'connect', { iconLeft: 'user', block: true, attrs: { 'data-id': id, 'aria-label': `Connect with ${B[id].name}` } });
}
function cardCover(b, id, still, chrome = true) {
  const save = !chrome ? '' : still ? `<span class="dh-save">${icon('bookmark', 16)}</span>` : `<button type="button" class="dh-save ${S.saved.has(id) ? 'is-on' : ''}" data-act="save" data-id="${id}" aria-pressed="${S.saved.has(id)}" aria-label="Save ${esc(b.name)}">${icon(S.saved.has(id) ? 'bookmark-bold' : 'bookmark', 16)}</button>`;
  if (b.noCat) return `<div class="dh-cover dh-cover--empty"><span>Catalogue unavailable</span>${save}</div>`;
  const [a, c, d] = b.covers;
  return `<div class="dh-cover ${b.priv ? 'is-private' : ''}"><img src="${P(a)}" alt=""><img src="${P(c)}" alt=""><img src="${P(d)}" alt="">${b.priv ? `<span class="dh-private">${icon('lock-keyhole', 14)}Private</span>` : chrome ? '<span class="dh-more">+12</span>' : ''}${save}</div>`;
}
const cardBody = (b, cta) => `<div class="dh-card__body"><div class="dh-card__info">
    <div class="dh-card__id"><div class="dh-card__name"><h3>${esc(b.name)}</h3><p>${esc(b.loc)}</p></div>${b.tier ? bmr(b.tier) : ''}</div>
    <hr class="dh-rule">
    <div class="dh-facts"><div><span>Enterprise type</span><b>${b.ent}</b></div><div><span>Sector</span><b>${b.sector}</b></div></div>
  </div>${cta}</div>`;
const bizCard = (id, i = 0, cls = '') => { const b = B[id]; return `<article class="dh-card ${cls}" style="--i:${i}" role="link" tabindex="0" data-act="open-biz" data-id="${id}" aria-label="${esc(b.name)}, ${esc(b.loc)}">${cardCover(b, id)}${cardBody(b, `<div class="dh-card__cta">${connectBtn(id)}</div>`)}${avatarRank(b)}</article>`; };
// A still copy of the card (promo slot, go-live sheet): same markup, no controls.
const stillCard = (h, cta = true, chrome = false) => `<div class="dh-card dh-card--still" aria-hidden="true">${cardCover(h, '', true, chrome)}${cardBody(h, cta ? `<div class="dh-card__cta"><span class="btn btn--primary btn--md btn--block">${icon('user', 16)}<span>Connect</span></span></div>` : '')}${avatarRank(h)}</div>`;
const cardSk = () => `<div class="dh-card dh-card--sk" aria-hidden="true"><div class="dh-cover">${sk('100%', 106)}</div><div class="dh-card__body">${sk('60%', 16)}${sk('40%', 12)}${sk('100%', 40, 'sk--c')}</div></div>`;

/* ---------------- Screens ---------------- */
const SCREENS = {};
const SHEETS = {};
const NAV = [['home', 'Home', 'home-angle'], ['business', 'Business', 'shop'], ['finance', 'Finance', 'case-rupee'], ['grow', 'Discover', 'global']];
const nav = (cur = 'grow') => { const at = NAV.findIndex(([r]) => r === cur); return `<div class="fnav-fade" aria-hidden="true"></div><nav class="fnav glass-nav" data-nav="main" data-at="${at}" style="--at:${at}" aria-label="Main"><span class="fnav__blob" aria-hidden="true"></span><div class="fnav__items">${NAV.map(([r, l, i]) => `<button type="button" data-act="nav" data-to="${r}"${r === cur ? ' aria-current="page"' : ''}>${icon(r === cur ? `${i}-bold` : i, 20)}<span>${l}</span></button>`).join('')}</div></nav>`; };
const hubHeader = (actions) => `<header class="hdr on-sky dh-hubhdr"><h1 class="hdr__title">Discovery Hub</h1>${actions}</header>`;
const hbtn = (name, label, act) => `<button type="button" class="hbtn" data-act="${act}" aria-label="${label}">${icon(name, 20)}</button>`;

// 1 · Home (474:14955)
const REACH = 50000; // MSMEs on the hub: one number with the desktop (24 Dec)
const reach = (n = REACH) => `${n.toLocaleString('en-IN')}+ MSMEs`;
const POS = ['left', 'centre', 'right'];
SCREENS.home = () => {
  const enter = !S.homeEntered;
  const quick = [['users-group-two-rounded', 'My network', 'to-network'], ['user-plus-rounded', 'Requests', 'to-requests', S.notify ? 2 : 0], ['buildings', 'My business', 'to-mybiz'], ['shield-keyhole-minimalistic', 'Settings', 'to-privacy']];
  return `<section class="screen dh-home ${enter ? 'is-entering' : ''}">
    ${sky('home')}${status()}
    ${hubHeader(`<div class="dh-hubhdr__acts">${hbtn('magnifer', 'Search', 'to-search')}${hbtn('bell', 'Notifications', 'notif')}${hbtn('chat-round-dots', S.notify ? 'Messages, 3 unread' : 'Messages', 'to-messages').replace('</button>', S.notify ? '<b class="dh-badgecount dh-badgecount--hb" aria-hidden="true">3</b></button>' : '</button>')}</div>`)}
    <div class="body on-sky">
      <div class="dh-promo">
        <div class="dh-promo__head"><p class="dh-promo__lbl">${S.live ? 'Discover' : 'Get found by'}</p><p class="dh-promo__fig">${reach(enter && !reduced ? 0 : REACH)}</p></div>
        <div class="dh-promo__stage">
          <div class="dh-fan" data-act="shuffle" role="button" tabindex="0" aria-label="Businesses on Discovery Hub. Tap to see the next">
            ${HERO.map((h, k) => `<div class="dh-fan__item" data-pos="${POS[S.heroOrder.indexOf(k)]}">${stillCard(h)}</div>`).join('')}
          </div>
          ${S.live ? btn('View my listing', 'to-mybiz', { size: 'lg', block: true, iconRight: 'alt-arrow-right', className: 'dh-golive' }) : btn('Go live', 'go-live', { size: 'lg', block: true, iconRight: 'alt-arrow-right', className: 'dh-golive' })}
        </div>
      </div>
      <div class="quick">${quick.map(([ic, l, a, n], i) => `<button type="button" class="quick__item" style="--i:${i}" data-act="${a}"><span class="quick__tile">${icon(ic, 24)}${n ? `<b class="dh-badgecount" aria-label="${n} new">${n}</b>` : ''}</span><span>${l}</span></button>`).join('')}</div>
      ${HOME_RAILS.map((r, k) => `<section class="dh-sec ${k === 0 ? 'dh-sec--first' : ''}" style="--k:${k}">
        <div class="dh-sec__head"><span class="dh-sec__icon">${icon(r.icon, 18)}</span><div class="dh-sec__title"><h2>${r.title}</h2>${r.sub ? `<p>${r.sub}</p>` : ''}</div>${ui.button({ label: 'View all', variant: 'link', iconRight: 'alt-arrow-right', className: 'dh-viewall', attrs: { 'data-act': 'to-results', 'data-q': r.title } })}</div>
        <div class="dh-rail">${r.ids.map((id, i) => bizCard(id, i)).join('')}</div>
      </section>`).join('')}
      <div class="spacer-nav"></div>
    </div>
    ${nav()}
  </section>`;
};

// 2 · Search suggestions (474:15404)
const SUGG = [['cotton poplin', '86 sellers'], ['cotton yarn 40s', '42 sellers'], ['cotton waste', '12 buyers']];
function suggBody() {
  const q = S.q.trim().toLowerCase();
  const prods = SUGG.filter(([t]) => !q || t.includes(q) || q.includes(t.split(' ')[0]));
  const biz = [['cottonking', 'Seller'], ['aarti', 'Seller']].filter(([id]) => !q || B[id].name.toLowerCase().includes(q) || 'cotton'.startsWith(q.slice(0, 3)));
  const hsn = !q || '5208'.startsWith(q) || 'cotton'.startsWith(q.slice(0, 3));
  const mark = (t) => esc(t);
  if (q && !prods.length && !biz.length && !hsn) return `<div class="dh-sugg"><p class="dh-sugg__none">Nothing for “${esc(S.q)}” yet. Try a product, an HSN code or a city.</p></div>`;
  const group = (label, rows) => `<div class="dh-sugg__grp"><p class="dh-sugg__lbl">${label}</p>${rows}</div>`;
  return `<div class="dh-sugg">
    ${prods.length ? group('Products', prods.map(([t, n], i) => `<button type="button" class="dh-sugg__row ${i === 0 ? 'is-hi' : ''}" data-act="search-go" data-q="${t}"><span class="grow">${mark(t)}</span><span class="dh-sugg__meta">${n}</span></button>`).join('')) : ''}
    ${biz.length ? group('Businesses', biz.map(([id, r]) => `<button type="button" class="dh-sugg__row" data-act="open-biz" data-id="${id}"><span class="grow">${mark(B[id].name)} · ${B[id].loc.split(',')[0]}</span><span class="dh-sugg__meta">${r}</span></button>`).join('')) : ''}
    ${hsn ? group('HSN', `<button type="button" class="dh-sugg__row" data-act="search-go" data-q="5208"><span class="grow">5208</span><span class="dh-sugg__meta">64 businesses</span></button>`) : ''}
  </div>`;
}
SCREENS.search = () => `<section class="screen">
    ${status()}
    <header class="dh-appbar">${ibtn('arrow-left', 'Back', 'back', { size: 36, v: 'tonal' })}${searchField({ h: 40, input: 'q', value: S.q, ph: 'Search businesses or products', focus: true, auto: true, cls: 'grow' })}</header>
    <div class="body" data-sugg>${suggBody()}</div>
  </section>`;

// 3 · Results (474:15453) and 4 · Filters (474:15620)
const activeChips = () => [...S.filt.look, ...S.filt.act, ...S.filt.loc.slice(0, 1), ...S.filt.ent, ...(S.filt.years ? [`${S.filt.years} years`] : [])];
const resultN = () => Math.max(6, 48 + (S.filt.look.size - 1) * 14 + (S.filt.act.size - 1) * 9 - S.filt.bmr.size * 9 - (S.filt.ent.size ? 0 : -6) + (S.filt.years ? 0 : 11));
SCREENS.results = () => {
  const loading = S.results === 'loading'; const q = S.q || 'cotton';
  return `<section class="screen">
    ${status()}
    <header class="dh-appbar">${ibtn('arrow-left', 'Back', 'back', { size: 36, v: 'tonal' })}<button type="button" class="dh-field dh-field--40 grow" data-act="to-search">${icon('magnifer', 16)}<span class="dh-field__val">${esc(q)}</span></button></header>
    <div class="body">
      <div class="dh-fchips">${btn('Filters', 'to-filters', { size: 'sm', variant: 'outline', iconLeft: 'filter' })}${activeChips().map((c) => chipBtn(c, { on: true, close: true, act: 'chip-x', data: ` data-v="${esc(c)}"` })).join('')}</div>
      <div class="dh-rmeta"><p>${loading ? sk('140px', 12) : `${resultN()} results for “${esc(q)}”`}</p>${chipBtn(`Sort: ${S.sort}`, { act: 'sort', down: true })}</div>
      <div class="dh-results">${loading ? cardSk() + cardSk() : [...RESULTS, ...(S.moreResults ? ['aarti', 'sachin'] : [])].map((id, i) => bizCard(id, i, 'dh-card--wide')).join('')}</div>
      ${loading ? '' : `<div class="dh-more-row">${S.moreResults ? '<p class="dh-endnote">That’s everything for now. Change your filters to see more.</p>' : ui.button({ label: 'Show more results', variant: 'link', iconRight: 'alt-arrow-right', attrs: { 'data-act': 'more-results' } })}</div>`}
    </div>
  </section>`;
};
const fBox = (group, v, n) => `<div class="dh-fopt"><label class="check"><input type="checkbox" data-act="filt" data-g="${group}" data-v="${v}" data-multi="1"${S.filt[group].has(v) ? ' checked' : ''}><span class="check__box"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="check__text"><span>${v}</span></span></label><span class="dh-fopt__n">${n}</span></div>`;
const fChip = (group, v, multi) => chipBtn(v, { on: multi ? S.filt[group].has(v) : S.filt[group] === v, act: 'filt', data: ` data-g="${group}" data-v="${esc(v)}" data-multi="${multi ? '1' : ''}"` });
SCREENS.filters = () => `<section class="screen">
    ${status()}
    <header class="dh-fhead">${ibtn('arrow-left', 'Back', 'back', { size: 36, v: 'tonal' })}<h1>Filters</h1>${ui.button({ label: 'Clear all', variant: 'link', attrs: { 'data-act': 'filt-clear' } })}</header>
    <div class="body dh-filters">
      <div class="dh-fgrp"><h2>Looking for</h2>${fBox('look', 'Sellers', 236)}${fBox('look', 'Buyers', 128)}${fBox('look', 'Service providers', 42)}</div>
      <div class="dh-fgrp"><h2>Business activity</h2>${fBox('act', 'Manufacturing', 164)}${fBox('act', 'Trading', 112)}${fBox('act', 'Services', 42)}</div>
      <div class="dh-fgrp"><h2>Location</h2><button type="button" class="dh-field dh-field--40" data-act="noop"><span class="dh-field__val is-ph grow">Select states</span>${icon('close', 16)}</button><div class="dh-chiprow">${S.filt.loc.map((s) => chipBtn(s, { on: true, close: true, act: 'loc-x', data: ` data-v="${s}"` })).join('')}</div></div>
      <div class="dh-fgrp"><h2>Enterprise type</h2><div class="dh-chiprow">${['Micro', 'Small', 'Medium'].map((v) => fChip('ent', v, true)).join('')}</div></div>
      <div class="dh-fgrp"><h2>Bharat MSME Rank</h2><div class="dh-chiprow">${['Excellent', 'Moderate', 'Weak'].map((v) => fChip('bmr', v, true)).join('')}</div></div>
      <div class="dh-fgrp"><h2>Years in business</h2><div class="dh-chiprow">${['1+', '5+', '10+'].map((v) => fChip('years', v, false)).join('')}</div></div>
      <div class="dh-spacer-96"></div>
    </div>
    <div class="dh-actionbar dh-actionbar--end">${btn(`Show ${resultN()} results`, 'filt-apply', { size: 'sm', attrs: { 'data-n': '' } })}</div>
  </section>`;

// 5/6/7/8/9 · Business profile (474:15697 seller, 474:16452 service, 474:16598 connected) and its sheets
const fact = (k, v) => `<div class="dh-fact"><span>${k}</span><b>${esc(v)}</b></div>`;
const secTitle = (t, n, ui2 = 'stack') => `<div class="dh-ptitle"><h3 class="${ui2 === 'ui' ? 'is-ui' : ''}">${t}</h3>${n != null ? count(n) : ''}</div>`;
// Private profile: the catalogue stays behind a blur until you connect.
const lockedCat = (id) => `<div class="dh-catlock"><div class="dh-catlock__grid" aria-hidden="true">${[42, 43, 44, 45].map((n) => `<span><img src="${P(n)}" alt=""></span>`).join('')}</div>
  <div class="dh-catlock__card"><span class="dh-catlock__i">${icon('lock-keyhole', 20)}</span><b>This catalogue is private</b><p>Connect to see their products</p></div></div>`;
// Catalogue hidden by the business: nothing to show, ask for it instead.
const hiddenCat = (id, b) => `<div class="dh-catoff"><span class="dh-catoff__i">${icon('gallery-remove', 22)}</span><b>Catalogue unavailable</b><p>${esc(b.name)} hasn’t shared their catalogue yet.</p>
  <div class="dh-catoff__acts">${S.catReq.has(id) ? btn('Catalogue requested', 'noop', { size: 'sm', variant: 'secondary', iconLeft: 'clock-circle', disabled: true }) : btn('Request catalogue', 'cat-request', { size: 'sm', variant: 'outline', iconLeft: 'notebook', attrs: { 'data-id': id } })}</div></div>`;
// Rebuilt 17 Dec. Referenced against seller and host
// profiles (Airbnb, Etsy, eBay, Faire, Shopee): a white page, one identity card (who, the credential, three facts),
// then the work (catalogue or services), the details as label/value rows, contact last, one action pinned below.
// Built from Finance Hub's parts: plain header, card, figure panel, kv rows, icon tiles, section title + View all.
const statesIn = (v) => { const m = /^(.*?)(?:\s\+(\d+))?$/.exec(v || ''); return m[1].split(',').filter(Boolean).length + (+m[2] || 0); };
const pfRow = (ic, t, sub, end = '') => `<div class="dh-pv__row"><span class="itile itile--neutral">${icon(ic, 16)}</span><span class="dh-pv__rt"><b>${t}</b>${sub ? `<span>${sub}</span>` : ''}</span>${end}</div>`;
// The identity card's head, shared by a business's profile and your own: the sky, the logo with its rank badge, name, place, BMR
const idHead = (b) => `<div class="dh-pv__head"><div class="dh-pv__sky" aria-hidden="true"><i class="cloud dh-pv__cloud dh-pv__cloud--a" style="${drift(106, 0.3)}"></i><i class="cloud dh-pv__cloud dh-pv__cloud--b" style="${drift(85, 0.6)}"></i></div>
    ${avatarRank(b, 64).replace('dh-ar ', 'dh-ar dh-ar--plain ')}
    <div class="dh-pv__name"><h2>${esc(b.name)}</h2><p>${esc(b.loc)}</p>${bmr(b.tier)}</div></div>`;
const pvSec = (title, body, end = '') => `<section class="dh-pv__sec"><div class="sub-key__head"><h2 class="section__title">${title}</h2>${end}</div>${body}</section>`;
const pvTabs = (tab, tabs) => `<div class="dh-tabs dh-pv__tabs" role="tablist" style="--x:${tab === 'about' ? 1 : 0}">${tabs.map(([k, l, n]) => `<button type="button" role="tab" class="dh-tab" aria-selected="${tab === k}" data-act="pv-tab" data-id="${k}">${l}${n != null ? `<span class="dh-tab__n">${n}</span>` : ''}</button>`).join('')}<span class="dh-tabs__bar" aria-hidden="true"></span></div>`;
function profileScreen(id) {
  const b = B[id] || B.sundar; const conn = S.conn.has(id); const svc = b.kind === 'service'; const locked = b.priv && !conn; const noCat = (b.noCat || (!b.cat && !conn)) && !svc;
  const tab = S.pvTabFor === id ? S.pvTab : 'work';
  const services = [['box-minimalistic', 'Part load', 'SAC 9965 · Goods transport by road'], ['delivery', 'Full truck load', 'SAC 9965 · Goods transport by road'], ['routing-2', 'Daily Mumbai service', 'SAC 9965 · Scheduled route'], ['box', 'Warehousing', 'SAC 9967 · Storage and warehousing']];
  const states = b.states || [];
  const yrs = (b.exp || '').split(' ')[0];
  const section = pvSec;
  const card = (body) => `<div class="ccard dh-pv__card">${body}</div>`;
  const tagRow = (label, tags) => `<div class="dh-pv__tagrow"><span>${label}</span><div class="dh-tags">${tags.map(tag).join('')}</div></div>`;
  const kv = (k, v) => `<div class="kv"><span>${k}</span><b>${esc(v)}</b></div>`;
  const m = mutualOf(id);

  // Layer 1 · who they are (17 Dec): the card's head on the sky, as Finance Hub's pick cards; the rank badge on
  // the logo; the four trust markers (years, enterprise type, sector, constitution) in the first view
  const tel = (b.phone || '').replace(/\s/g, '');
  const fact = (k, v) => `<div class="dh-pv__fact"><span>${k}</span><b>${esc(v)}</b></div>`;
  const identity = `<section class="ccard dh-pv__id">
      ${idHead(b)}
      <div class="dh-pv__facts">${fact('In business', b.exp || 'Not shared')}${fact('Enterprise type', b.ent)}${fact('Sector', b.sector)}${fact('Constitution', b.cons || 'Not shared')}</div>
      ${conn ? `<div class="dh-pv__conn">${tel ? `<a class="btn btn--outline btn--sm" href="tel:${tel}">${icon('phone', 16)}<span>Call</span></a>` : ''}${b.email ? `<a class="btn btn--outline btn--sm" href="mailto:${b.email}">${icon('letter', 16)}<span>Email</span></a>` : ''}</div>`
        : `<div class="dh-mutual"><span class="dh-stack">${m.ids.map((k) => `<img src="${P(B[k].logo)}" alt="">`).join('')}</span><span>Mutual: ${esc(B[m.ids[0]].name)} +${m.n - 1}</span></div>`}
    </section>`;

  // Layer 2 · what they offer, and about them
  const tabs = [['work', svc ? 'Services' : 'Catalogue', svc ? services.length : locked || noCat ? null : (b.items || b.cat.length)], ['about', 'About', null]];
  const tabBar = pvTabs(tab, tabs);

  const work = svc
    ? `${card(`<div class="dh-pv__rows">${services.map(([ic, t, sub]) => pfRow(ic, t, sub)).join('')}</div>`)}
       ${section('Coverage', card(`<div class="dh-pv__kv">${tagRow('Routes', ['Surat → Mumbai', 'Surat → Delhi', 'Surat → Ahmedabad'])}${tagRow('Pickup from', ['Sachin', 'Pandesara', 'Udhna', 'Kadodara'])}</div>`))}`
    : locked ? lockedCat(id) : noCat ? hiddenCat(id, b)
    : `<div class="dh-grid">${catOf(b).slice(0, 4).map((pr, i) => `<button type="button" class="dh-prod" style="--i:${i}" data-act="product" data-i="${i}" aria-label="${pr.name}, details"><div class="dh-prod__img"><img src="${P(pr.img)}" alt="" loading="lazy">${pr.photos.length > 1 ? `<span class="dh-prod__n">${icon('gallery', 12)}${pr.photos.length}</span>` : ''}</div><div class="dh-prod__t"><span class="dh-prod__tt"><b>${pr.name}</b><span>${pr.hsn ? `HSN ${pr.hsn}` : 'Job work'}</span><span>Minimum order ${digits(pr.moq)} ${pr.unit}</span></span></div></button>`).join('')}</div>
       ${(b.items || 0) > 4 ? `<div class="dh-lnk">${ui.button({ label: `View all ${b.items} products`, variant: 'link', iconRight: 'alt-arrow-right', className: 'btn--link-dark', attrs: { 'data-act': 'noop' } })}</div>` : ''}`;

  const contact = section('Contact', card(`<div class="dh-pv__rows">
      ${b.owner ? pfRow('user', esc(b.owner), 'Owner') : ''}
      ${conn ? `${b.phone ? pfRow('phone', `<a href="tel:${tel}">${esc(b.phone)}</a>`, '', ibtn('copy', 'Copy phone', 'copy', { size: 36, v: 'ghost', attrs: ' data-v="Phone number"' })) : ''}${b.email ? pfRow('letter', `<a href="mailto:${b.email}">${esc(b.email)}</a>`, '', ibtn('copy', 'Copy email', 'copy', { size: 36, v: 'ghost', attrs: ' data-v="Email"' })) : ''}`
        : `<div class="dh-locked">${icon('lock-keyhole', 16)}<span>Phone and email are shared once you connect</span></div>`}</div>`));
  const trade = card(`<div class="dh-pv__kv">${tagRow(svc ? 'Service area' : 'Sells in', states)}${tagRow(svc ? 'Industries served' : 'Also buys', svc ? ['Textiles', 'Garments', 'Yarn', 'Packaging'] : b.buys || [])}</div>`);
  const about = `${locked ? `<div class="dh-locked">${icon('lock-keyhole', 16)}<span>About and trade details are shared once you connect</span></div>` : `${b.about ? `<p class="dh-pv__about">${esc(b.about)}</p>` : ''}${section('Trade', trade)}`}
      ${contact}`;

  const saved = S.saved.has(id);
  return `<section class="screen dh-profile dh-pv">
    ${status()}
    <header class="hdr hdr--plain hdr--compact dh-pv__hdr"><button type="button" class="hdr__back" data-act="back" aria-label="Back">${icon('arrow-left', 24)}</button><div class="grow" style="min-width:0"><h1 class="hdr__title dh-pv__htitle" aria-hidden="true">${esc(b.name)}</h1></div>
      <button type="button" class="hbtn ${saved ? 'is-on' : ''}" data-act="save" data-id="${id}" aria-pressed="${saved}" aria-label="Save">${icon(saved ? 'bookmark-bold' : 'bookmark', 20)}</button><button type="button" class="hbtn" data-act="more" data-id="${id}" aria-label="More">${icon('menu-dots-bold', 20)}</button></header>
    <div class="body dh-pv__body">${identity}${tabBar}<div class="dh-pv__panel" role="tabpanel">${tab === 'about' ? about : work}</div></div>
    <div class="dh-actionbar ${conn ? 'dh-actionbar--two' : ''}">${conn ? `${btn('Message', 'chat-with', { variant: 'secondary', attrs: { 'data-id': id } })}${btn('Ask for quote', 'enquiry', { attrs: { 'data-id': id } })}` : S.req.has(id) ? btn('Request sent', 'noop', { variant: 'secondary', iconLeft: 'clock-circle', block: true, disabled: true }) : btn('Connect', 'connect', { block: true, attrs: { 'data-id': id } })}</div>
  </section>`;
}
SCREENS.profile = () => profileScreen(S.profile);

// 24 · My network (497:3996), 28 · Requests (526:4363), 25 · Messages (497:4499)
function networkList() {
  const q = S.netQ.trim().toLowerCase();
  let rows = S.net === 'conn' ? NETWORK : (S.net === 'saved' ? [...S.saved] : [...S.req]).filter((id) => B[id]).map((id) => [id, `${B[id].sector} · ${B[id].loc.split(',')[0]}`]);
  rows = rows.filter(([id, sub]) => !q || nameOf(id).toLowerCase().includes(q) || sub.toLowerCase().includes(q));
  if (!rows.length) return `<div class="dh-empty">${q ? 'No one matches. Search by name, trade or city.' : S.net === 'saved' ? 'Tap the bookmark on a business to keep it here.' : 'Businesses you ask to connect with show here until they reply.'}</div>`;
  const sent = S.net === 'sent';
  // a row opens the business; Message is the one action on it (17 Dec)
  return `<div class="dh-people">${rows.map(([id, sub], i) => `<div class="dh-nrow" style="--i:${i}" role="link" tabindex="0" data-act="open-biz" data-id="${id}" aria-label="${esc(nameOf(id))}, ${esc(sub)}">${av40(id, i)}<div class="dh-nrow__t"><b>${esc(nameOf(id))}</b><span>${esc(sub)}</span></div>${sent ? `<span class="dh-nrow__state">${icon('clock-circle', 14)}Pending</span>` : btn('Message', 'chat-with', { size: 'sm', variant: 'secondary', attrs: { 'data-id': id } })}</div>`).join('')}</div>`;
}
const netChips = () => [['conn', 'Connections', 48], ['saved', 'Saved', S.saved.size], ['sent', 'Sent', S.req.size]].map(([k, l, n]) => chipBtn(n ? `${l} ${n}` : l, { on: S.net === k, act: 'net-tab', data: ` data-id="${k}"` })).join('');
// My network and Requests (17 Dec): the same plain page as Messages: Finance's header, compact search, chips, plain rows
const plainHead = (title, end = '') => `<header class="hdr hdr--plain hdr--compact"><button type="button" class="hdr__back" data-act="back" aria-label="Back">${icon('arrow-left', 24)}</button><div class="grow" style="min-width:0"><h1 class="hdr__title">${title}</h1></div>${end}</header>`;
SCREENS.network = () => { const nReq = S.reqs.length;
  return `<section class="screen dh-pv dh-msgs dh-net">
    ${status()}
    ${plainHead('My network', `<button type="button" class="hbtn dh-hbadge" data-act="to-requests" aria-label="Requests${nReq ? `, ${nReq} waiting` : ''}">${icon('user-plus-rounded', 20)}${nReq ? `<b class="dh-hbadge__n" aria-hidden="true">${nReq}</b>` : ''}</button>`)}
    <div class="body dh-msgs__body">
      <div class="dh-msgs__top"><div class="dh-tools">${searchField({ h: 40, input: 'net', value: S.netQ, ph: 'Search your network', cls: 'grow' })}</div>
        <div class="dh-chiprow dh-chiprow--8 dh-chiprow--scroll">${netChips()}</div></div>
      <div data-netlist>${networkList()}</div>
    </div>
  </section>`; };
// Requests (22 Dec): no kind tag on the card ('Wants to connect' and the like); the buttons say what is asked
const reqCard = (r, i) => { const [no, yes] = REQ_TYPE[r.type]; const parts = r.meta.split(' · '); const when = parts.pop(); const quote = r.note && /^“/.test(r.note);
  return `<article class="dh-req" style="--i:${i}" data-req="${r.id}">
    ${av40(r.who, { r1: 1, r2: 0, r3: 1, r4: 0, r5: 2, r6: 2 }[r.id])}
    <div class="dh-req__body">
      <div class="dh-req__top"><b>${esc(nameOf(r.who))}</b><span>${esc(when)}</span></div>
      <span class="dh-req__sub">${esc(parts.join(' · '))}</span>
      ${quote ? `<p class="dh-req__note">${esc(r.note.replace(/^“|”$/g, ''))}</p>` : ''}
      <div class="dh-req__acts">${btn(no, 'req-no', { size: 'sm', variant: 'secondary', attrs: { 'data-id': r.id } })}${btn(yes, 'req-yes', { size: 'sm', attrs: { 'data-id': r.id } })}</div>
    </div>
  </article>`; };
SCREENS.requests = () => {
  const list = S.reqs.filter((r) => S.reqF === 'all' || r.type === S.reqF);
  const n = (k) => S.reqs.filter((r) => k === 'all' || r.type === k).length;
  const chips = [['all', 'All'], ['connect', 'Connect'], ['message', 'Messages'], ['catalogue', 'Catalogue'], ['bmr', 'BMR']].filter(([k]) => k === 'all' || n(k) || S.reqF === k)
    .map(([k, l]) => chipBtn(n(k) ? `${l} ${n(k)}` : l, { on: S.reqF === k, act: 'req-filter', data: ` data-id="${k}"` })).join('');
  return `<section class="screen dh-pv dh-msgs dh-reqpage">
    ${status()}
    ${plainHead('Requests')}
    <div class="body dh-msgs__body">
      <div class="dh-msgs__top"><div class="dh-chiprow dh-chiprow--8 dh-chiprow--scroll">${chips}</div></div>
      <div class="dh-reqs">${list.length ? list.map(reqCard).join('') : `<div class="dh-empty dh-empty--done">${icon('check-circle', 24)}<b>You’re all caught up</b><span>Connection, message, catalogue and BMR requests show here.</span></div>`}</div>
    </div>
  </section>`;
};
function threadRows() {
  const q = S.msgQ.trim().toLowerCase(); const f = S.msgF;
  const all = THREADS.map(([id, t, when, n]) => { const mine = (S.msgs[id] || []).length; const last = mine ? S.msgs[id][S.msgs[id].length - 1] : null;
    const ctx = id === 'aarav' && last?.q ? ['quote', 'Quotation sent · QT-0012'] : THREAD_CTX[id];
    return { id, preview: last ? (last.q ? 'You: Quotation QT-0012 · ₹42,000' : `You: ${last.t}`) : t, when: last ? 'Now' : when, n: last || S.readT.has(id) ? 0 : n || 0, ctx }; });
  const rows = all.filter((r) => (f === 'all' || (f === 'unread' ? r.n : r.ctx?.[0] === f)) && (!q || nameOf(r.id).toLowerCase().includes(q) || r.preview.toLowerCase().includes(q) || (r.ctx?.[1] || '').toLowerCase().includes(q)));
  if (!rows.length) return `<div class="dh-empty">${q ? 'No messages match. Search by business, product or what was said.' : f === 'unread' ? 'You’re all caught up' : f === 'enq' ? 'No enquiries yet' : 'No quotations yet'}</div>`;
  return `<div class="dh-threads">${rows.map((r, i) => `<button type="button" class="dh-thread ${r.n ? 'is-unread' : ''}" style="--i:${i}" data-act="chat-with" data-id="${r.id}">${av40(r.id)}<span class="dh-thread__t"><span class="dh-thread__top"><b>${esc(nameOf(r.id))}</b><span class="dh-thread__when">${r.when}</span></span>
      <span class="dh-thread__row"><span class="dh-thread__p">${esc(r.preview)}</span>${r.n ? `<b class="dh-unread" aria-label="${r.n} unread">${r.n}</b>` : ''}</span>
      ${r.ctx ? `<span class="dh-thread__ctx">${icon(r.ctx[0] === 'quote' ? 'document-text' : 'box-minimalistic', 14)}${esc(r.ctx[1])}</span>` : ''}</span></button>`).join('')}</div>`;
}
const msgChips = () => { const unread = THREADS.filter(([id, , , n]) => n && !(S.msgs[id] || []).length && !S.readT.has(id)).length;
  return [['all', 'All'], ['unread', 'Unread', unread], ['enq', 'Enquiries'], ['quote', 'Quotations']].map(([k, l, n]) => chipBtn(n ? `${l} ${n}` : l, { on: S.msgF === k, act: 'msg-f', data: ` data-v="${k}"` })).join(''); };
// Messages (17 Dec, rebuilt): a plain white page as Finance's secondary pages; compact search; All · Unread · Enquiries ·
// Quotations; plain rows (no card, no rules) with the unread state carried by weight and a badge, and what the chat is about
SCREENS.messages = () => `<section class="screen dh-pv dh-msgs">
    ${status()}
    <header class="hdr hdr--plain hdr--compact"><button type="button" class="hdr__back" data-act="back" aria-label="Back">${icon('arrow-left', 24)}</button><div class="grow" style="min-width:0"><h1 class="hdr__title">Messages</h1></div></header>
    <div class="body dh-msgs__body">
      <div class="dh-msgs__top"><div class="dh-tools">${searchField({ h: 40, input: 'msg', value: S.msgQ, ph: 'Search messages', cls: 'grow' })}</div>
        <div class="dh-chiprow dh-chiprow--8 dh-chiprow--scroll" data-msgchips>${msgChips()}</div></div>
      <div data-threads>${threadRows()}</div>
    </div>
  </section>`;

// 17/23/26 · Chat (482:4082) with the quotation card (482:4909)
const BASE_MSGS = { aarav: [{ in: true, t: 'We need cambric every month for our kurta sets. Can you share rates for 60s count?', at: '2 Dec, 4:15 pm' }] };
const msgsOf = (id) => [...(BASE_MSGS[id] || [{ in: true, t: ((THREADS.find(([x]) => x === id) || [])[1] || 'Hello!').replace(/^You: /, ''), at: 'Today' }]), ...(S.msgs[id] || [])];
const quoteCard = (m) => { const p = MINE[m.q.product]; const sub = m.q.qty * m.q.rate; const gst = Math.round(sub * 0.05); return `<div class="dh-qcard ${m.fresh ? 'is-new' : ''}">
    <p class="dh-qcard__lbl">${icon('document-text', 14)}${m.revised ? 'Revised quotation' : 'Quotation'} · QT-0012</p>
    <div class="dh-qcard__amt"><b>${inr(sub + gst)}</b><span>Incl. ${inr(gst)} IGST (5%)</span></div>
    <div class="dh-qcard__line"><img src="${P(p.img)}" alt=""><span class="dh-qcard__t"><b>${p.name}</b><span>${digits(m.q.qty)} m × ₹${m.q.rate}</span></span><b>${inr(sub)}</b></div>
    <div class="dh-qcard__foot"><span>Just now</span>${btn('Revise', 'quote-revise', { size: 'sm', variant: 'outline', iconLeft: 'pen' })}</div>
  </div>`; };
SCREENS.chat = () => {
  const id = S.chat; const p = PEOPLE[id] || { name: nameOf(id) };
  return `<section class="screen dh-chat dh-chat--plain">
    ${status()}
    ${appBar('', ibtn('menu-dots-bold', 'More', 'chat-more'), { contact: `<button type="button" class="dh-contact" data-act="contact" aria-label="${esc(p.name)}, contact info"><span class="dh-contact__av">${p.logo != null ? `<img src="${P(p.logo)}" alt="">` : `<b>${initialsOf(p)}</b>`}</span><span class="dh-contact__t"><b>${esc(p.name)}</b><span>Active now</span></span></button>` })}
    <div class="body on-sky dh-convo">
      <div class="dh-sys"><span class="dh-tag">You accepted their request · 2 Dec</span></div>
      ${msgsOf(id).map((m) => (m.q ? `<div class="dh-msg dh-msg--out">${quoteCard(m)}</div>` : `<div class="dh-msg ${m.in ? 'dh-msg--in' : 'dh-msg--out'}"><div class="dh-bubble ${m.fresh ? 'is-new' : ''}"><p>${esc(m.t)}</p><span>${m.at}</span></div></div>`)).join('')}
      ${S.typing ? '<div class="dh-msg dh-msg--in"><div class="dh-bubble dh-typing" aria-label="Typing"><i></i><i></i><i></i></div></div>' : ''}
    </div>
    <div class="dh-composer">${ibtn('add-circle', 'Send a quotation', 'quote', { size: 36 })}<label class="dh-field dh-field--36 grow dh-field--compose"><input type="text" data-input="compose" placeholder="Reply to ${esc(p.name)}…" aria-label="Message"></label>${ibtn('plain', 'Send', 'send', { size: 36, v: 'primary', cls: 'dh-send', attrs: ' disabled' })}</div>
  </section>`;
};

// 10/11 · My business (474:15824 list, 474:16066 grid), 12 · Edit profile (474:16284), 13 · Privacy (474:16369)
const mbMatch = (i, f) => (f.vis === 'all' || (f.vis === 'shown') !== S.mbHidden.has(i)) && (!f.type.size || f.type.has(typeOf(S.mycat[i].hsn))) && (!f.nophoto || S.mycat[i].img == null);
const fActive = (f) => (f.vis !== 'all' ? 1 : 0) + f.type.size + (f.nophoto ? 1 : 0);
SCREENS.mybiz = () => {
  // Same layering as a business's profile (17 Dec): plain white page, the identity card with the sky head and
  // rank badge, the four trust markers in the first view; then your activity; then Catalogue and About, as buyers see them
  const stats = [['eye', 'Profile views', 214, '+38', 'up'], ['notebook', 'Catalogue views', 96, '+12', 'up'], ['card-search', 'Search appearances', 1340, '−60', 'down'], ['users-group-two-rounded', 'Connections', 48, '+1', 'up']];
  const grid = S.mbView === 'grid';
  const tab = S.pvTabFor === 'me' ? S.pvTab : 'work';
  const fact = (k, v) => `<div class="dh-pv__fact"><span>${k}</span><b>${esc(v)}</b></div>`;
  const card = (body) => `<div class="ccard dh-pv__card">${body}</div>`;
  const tagRow = (label, tags) => `<div class="dh-pv__tagrow"><span>${label}</span><div class="dh-tags">${tags.map(tag).join('')}</div></div>`;
  const identity = `<section class="ccard dh-pv__id">
      ${idHead(ME)}
      <div class="dh-pv__facts">${fact('In business', '9 years')}${fact('Enterprise type', 'Small')}${fact('Sector', 'Textiles')}${fact('Constitution', 'Private Limited')}</div>
      <div class="dh-pv__conn dh-pv__own">${btn('Edit profile', 'to-edit', { size: 'sm', variant: 'outline', iconLeft: 'pen' })}${btn('Privacy & visibility', 'to-privacy', { size: 'sm', variant: 'outline', iconLeft: 'shield-keyhole-minimalistic' })}</div>
    </section>`;
  const activity = pvSec('Profile activity', `<div class="dh-stats dh-pv__stats4">${stats.map(([ic, l, n, d, dir]) => `<div class="dh-stat"><span class="dh-stat__l">${icon(ic, 16)}<span>${l}</span></span><span class="dh-stat__v"><b data-count="${n}">${digits(n)}</b><span class="dh-delta dh-delta--${dir}">${d}</span></span></div>`).join('')}</div>`,
    btn('Last 30 days', 'noop', { size: 'sm', variant: 'secondary', iconRight: 'alt-arrow-down' }));
  const f = S.mbF; const nF = fActive(f);
  const idx = S.mycat.map((_, i) => i).filter((i) => mbMatch(i, f));
  const nophoto = (it) => it.img == null;
  const catList = !idx.length ? `<div class="dh-empty">No products match these filters<div>${ui.button({ label: 'Clear filters', variant: 'link', className: 'btn--link-dark', attrs: { 'data-act': 'mbf-reset' } })}</div></div>`
    : `<div class="dh-list dh-mbcat ${grid ? 'is-grid' : ''}">${grid
    ? idx.map((i, k) => { const it = S.mycat[i]; return `<article class="dh-prod ${nophoto(it) ? 'is-nophoto' : ''} ${S.mbNew === i ? 'is-new' : ''}" style="--i:${k}"><div class="dh-prod__img">${nophoto(it) ? `<span class="dh-prod__none">${icon('gallery-remove', 24)}<span>No photo</span></span>` : `<img src="${P(it.img)}" alt="">`}</div><div class="dh-prod__t"><span class="dh-prod__tt"><b>${esc(it.name)}</b><span>HSN ${it.hsn}</span><span>Minimum order ${esc(it.moq)}</span></span></div><div class="dh-prod__foot">${ui.toggle({ checked: !S.mbHidden.has(i), attrs: { 'data-act': 'mb-toggle', 'data-i': i, 'aria-label': `Show ${it.name} on your listing` } })}${ibtn('menu-dots-bold', `More for ${it.name}`, 'noop', { size: 36, v: 'ghost', cls: 'dh-prod__more', icon: 16 })}</div></article>`; }).join('')
    : idx.map((i, k) => { const it = S.mycat[i]; return `${k ? '<hr class="dh-div">' : ''}<div class="dh-mbrow ${nophoto(it) ? 'is-nophoto' : ''} ${S.mbNew === i ? 'is-new' : ''}" style="--i:${k}"><span class="dh-mbrow__img">${nophoto(it) ? icon('gallery-remove', 20) : `<img src="${P(it.img)}" alt="">`}</span><span class="dh-mbrow__t"><b>${esc(it.name)}</b><span>${nophoto(it) ? `${icon('danger-triangle', 14)}No photo` : esc(it.sub)}</span></span>${ui.toggle({ checked: !S.mbHidden.has(i), attrs: { 'data-act': 'mb-toggle', 'data-i': i, 'aria-label': `Show ${it.name} on your listing` } })}${ibtn('menu-dots-bold', 'More', 'noop', { size: 36, v: 'ghost' })}</div>`; }).join('')}</div>`;
  const chips = nF ? `<div class="dh-chiprow dh-chiprow--8 dh-mbf__on">${[...(f.vis !== 'all' ? [[f.vis === 'shown' ? 'Shown on listing' : 'Hidden from buyers', 'vis', '']] : []), ...[...f.type].map((t) => [t, 'type', t]), ...(f.nophoto ? [['No photo', 'nophoto', '']] : [])].map(([l, k, v]) => chipBtn(l, { on: true, close: true, act: 'mbf-x', data: ` data-k="${k}" data-v="${esc(v)}"` })).join('')}</div>` : '';
  const work = `<div class="dh-tools">${searchField({ h: 40, ph: 'Search products', cls: 'grow' })}<span class="dh-fbtn">${ibtn('filter', nF ? `Filter, ${nF} on` : 'Filter', 'mb-filter', { cls: nF ? 'is-on' : '' })}${nF ? `<span class="dh-fbtn__n" aria-hidden="true">${nF}</span>` : ''}</span>
      <div class="dh-seg" role="group" aria-label="View"><span class="dh-seg__blob" style="--x:${grid ? 1 : 0}"></span><button type="button" data-act="mb-view" data-id="list" aria-pressed="${!grid}" aria-label="List">${icon('hamburger-menu', 18)}</button><button type="button" data-act="mb-view" data-id="grid" aria-pressed="${grid}" aria-label="Grid">${icon('widget', 18)}</button></div></div>
    ${chips}${catList}
    ${btn('Add product', 'mb-add', { variant: 'outline', iconLeft: 'add', block: true })}`;
  const certs = `<div class="dh-pv__rows">${S.certs.map(([t, sub], i) => pfRow('diploma-verified', esc(t), esc(sub), ibtn('menu-dots-bold', `More for ${t}`, 'noop', { size: 36, v: 'ghost' })).replace('dh-pv__row"', `dh-pv__row${S.certNew === i ? ' is-new' : ''}"`)).join('')}</div>`;
  const about = `<p class="dh-pv__about">We make cotton poplin and shirting at our unit in Surat, Gujarat. We sell to textile wholesalers and uniform makers across Gujarat and Maharashtra.</p>
    ${pvSec('Trade', card(`<div class="dh-pv__kv">${tagRow('Sells in', ['Gujarat', 'Maharashtra', 'Rajasthan'])}${tagRow('Also buys', ['Cotton yarn', 'Dyes and chemicals', 'Packaging'])}</div>`))}
    ${pvSec('Certificates and licences', card(certs), btn('Add', 'mb-cert', { size: 'sm', variant: 'ghost', iconLeft: 'add' }))}
    ${pvSec('Contact', card(`<div class="dh-pv__rows">${pfRow('user', 'Ankit Shah', 'Owner')}${pfRow('phone', '+91 98765 43210', 'Shown to your connections')}${pfRow('letter', 'ankit@ratanfabrics.in', 'Shown to your connections')}</div>`))}`;
  return `<section class="screen dh-pv dh-mybiz ${grid ? 'is-grid' : ''}">
    ${status()}
    <header class="hdr hdr--plain hdr--compact dh-pv__hdr"><button type="button" class="hdr__back" data-act="back" aria-label="Back">${icon('arrow-left', 24)}</button><div class="grow" style="min-width:0"><h1 class="hdr__title">My business profile</h1></div>
      <button type="button" class="hbtn" data-act="to-messages" aria-label="Messages">${icon('chat-round-dots', 20)}</button><button type="button" class="hbtn" data-act="mb-more" aria-label="More">${icon('menu-dots-bold', 20)}</button></header>
    <div class="body dh-pv__body">${identity}${activity}${pvTabs(tab, [['work', 'Catalogue', S.mycat.length], ['about', 'About', null]])}<div class="dh-pv__panel" role="tabpanel">${tab === 'about' ? about : work}</div><div class="spacer-nav"></div></div>
    ${nav()}
  </section>`;
};
const dField = (label, value, o = {}) => `<div class="dh-dfield ${o.locked ? 'is-locked' : ''}"><span class="dh-dfield__l">${label}</span><label class="dh-field dh-field--40 ${o.locked ? 'is-locked' : ''}"><input type="text" value="${esc(value)}" ${o.ph ? `placeholder="${esc(o.ph)}"` : ''}${o.locked ? ' readonly' : ''} aria-label="${esc(label)}"></label></div>`;
SCREENS.edit = () => `<section class="screen">
    ${status()}
    ${appBar('Edit profile', '', { h52: true })}
    <div class="body dh-form dh-form--16">
      <div class="dh-fgroup">
        <h2 class="dh-h18">Profile</h2>
        <div class="dh-stack12">
          <div class="dh-logorow"><span class="dh-ar dh-ar--64 dh-ar--plain"><span class="dh-ar__logo"><img src="${P(24)}" alt=""></span></span><button type="button" class="dh-logorow__edit" data-act="noop" aria-label="Change logo">${icon('pen', 12)}</button></div>
          ${dField('Display name', ME.name)}
          <div class="dh-dfield"><span class="dh-dfield__l">About</span><div class="dh-area dh-area--edit"><textarea aria-label="About" maxlength="300" data-input="edit-about">We make cotton poplin and shirting at our unit in Surat, Gujarat. We sell to textile wholesalers and uniform makers across Gujarat and Maharashtra.</textarea></div><span class="dh-hint" data-edit-n>142 / 300</span></div>
          ${dField('Website', '', { ph: 'www.ratanfabrics.in' })}
        </div>
      </div>
      <div class="dh-fgroup"><h2 class="dh-h18">Business details</h2><div class="dh-2col">${[['Constitution', 'Private Limited'], ['Incorporated', '2016'], ['Employees', '50–100'], ['Annual turnover', '₹5–10 Crore'], ['Exports goods', 'Yes'], ['Location', 'Surat, Gujarat']].map(([l, v]) => dField(l, v, { locked: true })).join('')}</div></div>
      <div class="dh-fgroup"><h2 class="dh-h18">Business address</h2><div class="dh-stack16">${[['As per Udyam', 'Plot 14, GIDC Sachin', 'Surat, Gujarat 394230'], ['As per GSTIN', 'Unit 3, Ring Road Textile Market', 'Surat, Gujarat 395002']].map(([a, b, c]) => `<div class="dh-addr"><div class="dh-addr__t"><span>${a}</span><div><b>${b}</b><span>${c}</span></div></div>${ibtn('copy', 'Copy address', 'copy', { size: 36, v: 'low', icon: 16, attrs: ' data-v="Address"' })}</div>`).join('')}</div></div>
      <div class="dh-fgroup"><div class="dh-rowhead"><h2 class="dh-h18 grow">Contact details</h2>${btn('Add another contact', 'noop', { variant: 'secondary', iconLeft: 'add' })}</div>
        <div class="dh-ccard"><span class="dh-av dh-av--tone"><b>AS</b></span><div class="dh-ccard__t"><div class="dh-ccard__name"><b>Ankit Shah</b>${tag('Owner')}</div><span>+91 98765 43210 · ankit@ratanfabrics.in</span></div>${btn('Edit', 'noop', { size: 'sm', variant: 'ghost' })}</div></div>
      <div class="dh-spacer-96"></div>
    </div>
    <div class="dh-actionbar">${btn('Save changes', 'save-edit', { block: true, disabled: !S.editDirty, attrs: { 'data-save': '' } })}</div>
  </section>`;
const PRIV_OPTS = (k) => (/BMR|GST|Phone|Badge/.test(k) ? ['Everyone', 'Connections only', 'On request'] : ['Everyone', 'Connections only', 'No one']);
SCREENS.privacy = () => `<section class="screen">
    ${status()}
    ${appBar('Privacy & visibility', '', { h52: true })}
    <div class="body dh-form dh-form--20">
      <div class="dh-fgroup dh-fgroup--20"><h2 class="dh-h18">Who can see each section</h2>
        <div class="dh-vlist">${Object.entries(S.privacy).map(([k, v]) => `<div class="dh-vrow"><span class="dh-vrow__l">${k}</span>${chipBtn(v, { act: 'priv-pick', down: true, cls: 'dh-chip--36', data: ` data-id="${esc(k)}"` })}</div>`).join('')}</div></div>
      <div class="dh-privacc"><div class="dh-privacc__t"><b>Private account</b><span>Your name, city, experience, enterprise type, sector, and constitution stay visible; you approve everything else.</span></div>${ui.toggle({ checked: S.priv, attrs: { 'data-act': 'priv-acc', 'aria-label': 'Private account' } })}</div>
      <div class="dh-fgroup dh-fgroup--20"><h2 class="dh-h18">Blocked businesses</h2>
        <div class="dh-list dh-blocked">${S.blocked.length ? S.blocked.map(([n, d], i) => `${i ? '<hr class="dh-div">' : ''}<div class="dh-brow" data-blocked="${i}"><span class="dh-brow__t"><b>${n}</b><span>Blocked ${d}</span></span>${btn('Unblock', 'unblock', { size: 'sm', variant: 'outline', attrs: { 'data-id': n } })}</div>`).join('') : '<div class="dh-empty">You haven’t blocked anyone.</div>'}</div></div>
      <div class="dh-spacer-96"></div>
    </div>
  </section>`;

/* ---------------- Onboarding (413:3954) ---------------- */
// Step label with a continuous bar (18 Dec: four segments read as a carousel pager and said nothing in words), as Shopify's "Step 2 of 4"
const obSegs = () => { const n = OB_STEP[S.route] || 1; return `<span class="dh-obstep"><span class="dh-obstep__t">Step ${n} of 4</span><span class="dh-obstep__bar" role="progressbar" aria-label="Go live progress" aria-valuemin="1" aria-valuemax="4" aria-valuenow="${n}" aria-valuetext="Step ${n} of 4"><i style="--p:${n / 4}"></i></span></span>`; };
const obBar = () => `<header class="dh-obbar">${ibtn('arrow-left', 'Back', 'ob-back', { size: 36, icon: 24 })}${obSegs()}${ui.button({ label: 'Preview', variant: 'ghost', size: 'sm', iconLeft: 'eye', className: 'dh-obbar__prev', attrs: { 'data-act': 'ob-preview' } })}</header>`;
const obHead = (title, sub) => `<div class="dh-obhead"><h1>${title}</h1><p>${sub}</p></div>`;
const radios = (key, opts) => `<div class="dh-radios" role="radiogroup">${opts.map((o, i) => ui.check({ type: 'radio', label: o, name: `vis-${key}`, checked: S.ob.vis[key] === i, attrs: { 'data-act': 'ob-vis', 'data-k': key, 'data-i': i } })).join('')}</div>`;
const VIS_NO = ['Everyone', 'Connections only', 'No one']; const VIS_REQ = ['Everyone', 'Connections only', 'On request'];
// Who can see this (17 Dec, "tacky"): one row at the foot of each section card, as desktop's card footer; the
// choice opens a short sheet with what each option means, instead of three radios under every section
const VIS_ICON = { Everyone: 'global', 'Connections only': 'users-group-rounded', 'No one': 'eye-closed', 'On request': 'clock-circle' };
const VIS_DESC = { Everyone: 'Any business on MSME47', 'Connections only': 'Businesses you’ve connected with', 'No one': 'Hidden from your listing', 'On request': 'They ask, and you approve each one' };
const VIS_WHAT = { contacts: 'your contacts', about: 'your business description', cert: 'your certificates', bmr: 'your BMR score', badge: 'your badge', places: 'your places of business', sell: 'where you sell', buy: 'what you buy', svc: 'the services you need' };
const visKind = (opts) => (opts === VIS_REQ ? 'req' : 'no');
const vis = (key, opts = VIS_NO) => `<button type="button" class="dh-visrow" data-act="ob-vispick" data-k="${key}" data-o="${visKind(opts)}" aria-label="Who can see ${VIS_WHAT[key]}: ${opts[S.ob.vis[key]]}"><span class="dh-visrow__l">${icon('eye', 16)}Who can see this</span><span class="dh-visrow__v">${opts[S.ob.vis[key]]}${icon('alt-arrow-right', 16)}</span></button>`;
const visChip = (key, opts = VIS_REQ) => `<button type="button" class="dh-vischip" data-act="ob-vispick" data-k="${key}" data-o="${visKind(opts)}" aria-label="Who can see ${VIS_WHAT[key]}: ${opts[S.ob.vis[key]]}">${opts[S.ob.vis[key]]}${icon('alt-arrow-down', 14)}</button>`;
// Go-live progress: four segments in the top bar, as Lightyear and Shopify set-up flows (17 Dec)
// Four steps, as desktop's rail (17 Dec): who sees what is set in each section; there is no separate privacy step
const OB_STEP = { 'ob-details': 1, 'ob-locations': 2, 'ob-products': 3, 'ob-review': 3, 'ob-catalogue': 3, 'ob-buy': 4 };
const obScreen = (inner, foot, o = {}) => `<section class="screen dh-ob">${sky('ob')}${status()}${obBar()}<div class="body"><div class="on-sky">${inner}</div><div class="dh-spacer-120"></div></div><div class="dh-actionbar dh-actionbar--ob ${o.two ? 'dh-actionbar--two' : ''}">${foot}</div></section>`;
const contBtn = (act = 'ob-next', o = {}) => btn('Continue', act, { block: true, iconRight: 'alt-arrow-right', ...o });
const toggleRow = (ic, label, key, i, sub, badge, on) => `<div class="dh-place ${on ? '' : 'is-off'}"><span class="dh-place__i ${on ? 'is-on' : ''}">${icon(ic, 16)}</span><span class="dh-place__t"><span class="dh-place__name"><b>${label}</b>${badge ? tag(badge) : ''}</span>${sub ? `<span class="dh-addr-line ${S.ob.hideAddr ? 'is-hidden' : ''}">${sub}</span>` : ''}</span>${ui.toggle({ checked: on, attrs: { 'data-act': key, 'data-i': i, 'aria-label': label } })}</div>`;

// 2 · Business details
SCREENS['ob-details'] = () => obScreen(`${obHead('Business details', 'How buyers reach and know you')}
    <div class="dh-obbody">
      <section class="dh-obsec">
        <div class="dh-rowhead"><h2 class="dh-h16l grow">Contacts</h2><span class="dh-gst">${icon('check-circle', 14)}From your MSME47 account</span></div>
        <div class="dh-owner dh-owner--flat"><span class="dh-av"><b>AS</b></span><span class="dh-owner__t"><span class="dh-owner__name"><b>Ankit Shah</b>${tag('Owner')}</span><span class="dh-owner__ph">+91 98765 43210 ${icon('check-circle', 14)}</span></span></div>
        ${btn('Add another contact', 'noop', { size: 'sm', variant: 'outline', iconLeft: 'user-plus', block: true })}
        ${vis('contacts', VIS_REQ)}
      </section>
      <section class="dh-obsec">
        <div class="dh-rowhead"><h2 class="dh-h16l grow">About your business</h2>${ui.button({ label: S.ob.aiBusy ? 'Writing…' : 'Write it for me', variant: 'link', iconLeft: 'pen', className: S.ob.aiBusy ? 'is-writing' : '', attrs: { 'data-act': 'ob-ai', disabled: S.ob.aiBusy } })}</div>
        <div class="dh-area ${S.ob.aiBusy ? 'is-ai' : ''}"><textarea data-input="about" aria-label="About your business" maxlength="300">${esc(S.ob.about)}</textarea><div class="dh-area__foot"><span data-about-n>${S.ob.about.length} / 300</span>${ibtn('microphone', 'Dictate', 'noop', { size: 36, v: 'tonal' })}</div></div>
        ${vis('about')}
      </section>
      <section class="dh-obsec"><div class="dh-rowhead"><h2 class="dh-h16l grow">Certificates and licences</h2><span class="dh-opt">Optional</span></div>
        ${S.ob.certs ? `<div class="dh-cert is-new"><span class="dh-cert__i">${icon('diploma-verified', 24)}</span><span class="dh-cert__t"><b>ISO 9001:2015</b><span>certificate.pdf · 1.2 MB</span></span><span class="dh-badge dh-badge--ok"><i></i>Uploaded</span></div>` : ''}
        ${btn(S.ob.certs ? 'Upload another' : 'Upload documents', 'ob-cert', { variant: 'outline', iconLeft: 'upload', block: true })}<p class="dh-hint">ISO, ZED, trade licence and others. PDF, JPG or PNG up to 5 MB.</p>${vis('cert')}</section>
      <section class="dh-obsec"><h2 class="dh-h16l">Bharat MSME Rank and badge</h2>
        <div class="dh-trows">
          <div class="dh-trow"><img class="dh-trow__i" src="${asset('img/bmr1.svg')}" alt=""><span class="dh-trow__t"><b>BMR 1</b><span class="tag tag--success">Excellent</span></span>${visChip('bmr')}</div>
          <div class="dh-trow"><img class="dh-trow__i" src="${RANK}" alt=""><span class="dh-trow__t"><b>Concentration badge</b><span class="tag tag--warning">Gold</span></span>${visChip('badge')}</div>
        </div></section>
    </div>`, contBtn());
// 4/12 · Locations
const PLACES = [['Ring Road, Surat', 'Principal place', '12, Textile Market, Ring Road, Surat 395002'], ['Sachin GIDC, Surat', '', 'Plot 214, Sachin GIDC, Surat, Gujarat 394230'], ['Bhiwandi, Thane', 'Other GSTIN', 'Gala 7, Kalher, Bhiwandi, Maharashtra 421302']];
SCREENS['ob-locations'] = () => obScreen(`${obHead('Locations', 'Where you work and sell')}
    <div class="dh-obbody">
      <section class="dh-obsec dh-obsec--20">
        <h2 class="dh-h16l">Places of business</h2>
        <div class="dh-places">${PLACES.map(([, b, a], i) => { const on = S.ob.places[i]; return `<div class="dh-place dh-place--addr ${on ? '' : 'is-off'}"><span class="dh-place__i ${on ? 'is-on' : ''}">${icon('map-point', 16)}</span><span class="dh-place__t"><span class="dh-place__a">${a}</span>${b ? tag(b) : ''}</span>${ui.toggle({ checked: on, attrs: { 'data-act': 'ob-place', 'data-i': i, 'aria-label': `Show ${a} on your listing` } })}</div>`; }).join('')}</div>
        ${vis('places', VIS_REQ)}
      </section>
      <section class="dh-obsec dh-obsec--20">
        <div class="dh-rowhead"><h2 class="dh-h16l grow">Where you sell</h2><span class="dh-gst">${icon('check-circle', 14)}From your GST</span></div>
        <button type="button" class="dh-field dh-field--40" data-act="noop"><span class="dh-field__val grow">Gujarat, Maharashtra, Rajasthan +1 more</span>${icon('alt-arrow-down', 16)}</button>
        <div class="dh-stack8">${toggleRow('map', 'We sell pan India', 'ob-flag', 'pan', '', '', S.ob.pan).replace('dh-place ', 'dh-place dh-place--flat ')}${toggleRow('global', 'We export outside India', 'ob-flag', 'exp', '', '', S.ob.exp).replace('dh-place ', 'dh-place dh-place--flat ')}</div>
        ${vis('sell')}
      </section>
    </div>`, contBtn());
// 5/6 · List your products
const UPLOAD_STEPS = ['Reading Ratan_catalogue_2026.pdf', 'Finding products and photos', 'Matching HSN codes', 'Drafting 32 products'];
SCREENS['ob-products'] = () => { const up = S.ob.upload; return obScreen(`${obHead('List your products / services', 'Add what buyers can enquire about')}
    <div class="dh-obbody">
      <div class="dh-upload ${up ? 'is-busy' : ''}">
        <span class="dh-orb ${up ? 'is-spin' : ''}" aria-hidden="true"><img src="${MITRA}" alt=""></span>
        ${up ? `<div class="dh-upload__t"><b>${UPLOAD_STEPS[Math.min(up - 1, 3)]}…</b><span>AI Mitra is reading your catalogue</span></div><div class="dh-upbar"><span style="--p:${Math.min(up, 4) / 4}"></span></div>`
    : `<div class="dh-upload__t"><b>Upload catalogue or photos</b><span>AI Mitra drafts each product for you</span></div>${btn('Upload files', 'ob-upload', { size: 'sm', variant: 'outline', iconLeft: 'upload' })}`}
      </div>
      ${btn('Add product manually', 'ob-add', { variant: 'outline', iconLeft: 'add-circle', block: true, disabled: !!up })}
      <p class="dh-hint dh-hint--c">Add at least one product to continue</p>
    </div>`, `${btn('Skip for now', 'ob-skip', { variant: 'secondary' })}${contBtn('noop', { disabled: true })}`, { two: true }); };
// 7 · Review what AI Mitra found (upload is the only place it appears in Discovery Hub: 24 Dec)
const reviewChecked = () => 28 - S.ob.unchecked.size + S.ob.fixed.size;
SCREENS['ob-review'] = () => { const left = 4 - S.ob.fixed.size; const nReady = READY.length + 22; const picked = reviewChecked();
  // Cleaned up (17 Dec): the subtitle already says what AI Mitra found, so no banner or filter chips; two cards, as
  // the other steps: what's to review (each with its one fix) and what's ready (ticked, Select all in the header)
  return obScreen(`${obHead('List your products / services', `AI Mitra found 32 products. ${left ? `${left} to review.` : 'All ready to add.'}`)}
    <div class="dh-obbody">
      ${left || S.ob.fixed.size ? `<section class="dh-obsec dh-rvsec">
        <div class="dh-rowhead"><h2 class="dh-h16l grow">To review</h2><span class="dh-opt">${left ? `${left} left` : 'All fixed'}</span></div>
        <div class="dh-rvlist">${NEEDS.map(([t, s2, fix, im], i) => { const done = S.ob.fixed.has(i); return `<div class="dh-rvrow ${done ? 'is-fixed' : ''}" data-row="n${i}"><img src="${P(im)}" alt=""><span class="dh-prow__t"><b>${t}</b><span class="${done ? 'is-ok' : 'is-warn'}">${done ? `${icon('check-circle', 14)}Ready to add` : s2}</span></span>${done ? ui.button({ label: 'Undo', variant: 'link', className: 'btn--link-dark', attrs: { 'data-act': 'ob-fix', 'data-i': i } }) : btn(fix, 'ob-fix', { size: 'sm', variant: 'outline', attrs: { 'data-i': i } })}</div>`; }).join('')}</div>
      </section>` : ''}
      <section class="dh-obsec dh-rvsec">
        <div class="dh-rowhead"><h2 class="dh-h16l grow">Ready to add</h2>${S.ob.unchecked.size ? ui.button({ label: 'Select all', variant: 'link', className: 'btn--link-dark', attrs: { 'data-act': 'ob-selall' } }) : `<span class="dh-opt">${nReady} products</span>`}</div>
        <div class="dh-rvlist">${READY.slice(0, S.ob.more ? 6 : 4).map(([t, s2, im], i) => { const on = !S.ob.unchecked.has(i); return `<label class="dh-rvrow">${ui.check({ checked: on, attrs: { 'data-act': 'ob-check', 'data-i': i, 'aria-label': t } })}<img src="${P(im)}" alt=""><span class="dh-prow__t"><b>${t}</b><span>${s2}</span></span></label>`; }).join('')}</div>
        <div class="dh-showmore">${ui.button({ label: S.ob.more ? 'Show less' : `Show ${nReady - 4} more`, variant: 'link', className: 'btn--link-dark', iconRight: S.ob.more ? 'alt-arrow-up' : 'alt-arrow-down', attrs: { 'data-act': 'ob-more' } })}</div>
      </section>
    </div>`, `${btn('Skip for now', 'ob-skip', { variant: 'secondary' })}${btn(`Add ${picked} products`, 'ob-addall', { iconRight: 'alt-arrow-right', attrs: { 'data-addn': '' } })}`, { two: true }); };
// 8 · Catalogue added
function catGroups() {
  const q = S.ob.catQ.trim().toLowerCase();
  const html = CAT_GROUPS.map(([g, n, rows]) => { const open = S.ob.open.has(g) || !!q; let items = rows.filter(([t]) => !q || t.toLowerCase().includes(q)); if (S.ob.manual && g === 'Cotton fabrics' && (!q || S.ob.manual.toLowerCase().includes(q))) items = [[S.ob.manual, 47, true], ...items]; if (q && !items.length) return '';
    return `<div class="dh-acc ${open ? 'is-open' : ''}"><button type="button" class="dh-grp dh-grp--btn" data-act="ob-group" data-id="${g}" aria-expanded="${open}">${icon('alt-arrow-down', 14)}<span>${g}</span><em>${n + (S.ob.manual && g === 'Cotton fabrics' ? 1 : 0)}</em></button><div class="dh-acc__body"><div>${items.map(([t, im, nw], i) => `${i ? '<hr class="dh-div">' : ''}<div class="dh-prow ${nw ? 'is-new' : ''}"><img src="${P(im)}" alt="" class="dh-prow__img0"><span class="dh-prow__t"><b>${t}</b><span>HSN 5208</span></span><span class="dh-badge dh-badge--ok"><i></i>Ready</span>${ibtn('menu-dots-bold', 'More', 'noop', { size: 36, v: 'ghost' })}</div>`).join('')}</div></div></div>`; }).join('');
  return html || '<div class="dh-empty">No products match. Try another name or HSN code.</div>';
}
SCREENS['ob-catalogue'] = () => { const svc = S.ob.catTab === 'services'; const total = S.ob.added || 28; return obScreen(`${obHead('List your products / services', `${total} products added, all with photos`)}
    <div class="dh-obbody">
      <div class="dh-tabs" role="tablist">${[['products', 'Products', total], ['services', 'Services', 2]].map(([k, l, n]) => `<button type="button" role="tab" class="dh-tab" aria-selected="${S.ob.catTab === k}" data-act="ob-cattab" data-id="${k}">${l}<span class="dh-tab__n">${n}</span></button>`).join('')}<span class="dh-tabs__bar" style="--x:${svc ? 1 : 0}"></span></div>
      ${svc ? `<div class="dh-list dh-plist">${[['Dyeing job work', 'SAC 9988 · Cotton and blends'], ['Fabric finishing', 'SAC 9988 · Calendering, sanforising']].map(([t, s], i) => `${i ? '<hr class="dh-div">' : ''}<div class="dh-prow"><span class="dh-svc__i dh-svc__i--44">${icon('stars', 20)}</span><span class="dh-prow__t"><b>${t}</b><span>${s}</span></span><span class="dh-badge dh-badge--ok"><i></i>Ready</span></div>`).join('')}</div>${btn('Add a service', 'noop', { size: 'sm', variant: 'outline', iconLeft: 'add-circle', block: true })}`
    : `<div class="dh-acts8 dh-acts8--fill">${btn('Import with AI Mitra', 'ob-reupload', { size: 'sm', variant: 'secondary', iconLeft: 'magic-stick' })}${btn('Add product', 'ob-add', { size: 'sm', variant: 'outline', iconLeft: 'add-circle' })}</div>
      ${4 - S.ob.fixed.size > 0 ? `<div class="dh-warnbar"><span>${icon('document-text', 16)}${4 - S.ob.fixed.size} products to review</span>${ui.button({ label: 'Review', variant: 'link', attrs: { 'data-act': 'ob-to-review' } })}</div>` : ''}
      <div class="dh-rowhead">${searchField({ input: 'cat-ob', value: S.ob.catQ, ph: `Search ${total} products`, cls: 'grow' })}${btn('Most sold', 'noop', { size: 'sm', variant: 'outline', iconLeft: 'sort' })}</div>
      <div class="dh-list dh-plist" data-catlist>${catGroups()}</div>
      <p class="dh-hint dh-hint--c">${total} of ${total} products · grouped by HSN</p>`}
    </div>`, `${btn('Skip for now', 'ob-skip', { variant: 'secondary' })}${btn('Continue', 'ob-next', { iconRight: 'alt-arrow-right' })}`, { two: true }); };
// 9/10 · What you buy
function buyResults() {
  const q = S.ob.buyQ.trim().toLowerCase(); if (!q) return '';
  const rows = YARN.filter(([t]) => t.toLowerCase().includes(q) || q.includes('yarn'));
  return `<div class="dh-list dh-list--12">${rows.length ? rows.map(([t, s], i) => `${i ? '<hr class="dh-div">' : ''}<button type="button" class="dh-result" style="--i:${i}" data-act="ob-buy-add" data-id="${t}"><span class="dh-result__t"><b>${t}</b><span>${s}</span></span>${icon(S.ob.buys.has(t) ? 'check-circle' : 'add-circle', 18)}</button>`).join('') : '<div class="dh-empty">No products match. Try a product name or HSN code.</div>'}</div>`;
}
const pickedChips = (set, act) => (set.size ? `<div class="dh-chiprow dh-chiprow--8 dh-picked">${[...set].map((t) => chipBtn(t, { on: true, close: true, act, data: ` data-id="${esc(t)}"` })).join('')}</div>` : '');
const suggChips = (list, set, act) => `<div class="dh-sugglist"><p>Suggested for weaving units</p><div class="dh-chiprow dh-chiprow--8">${list.filter((t) => !set.has(t)).map((t) => chipBtn(t, { act, data: ` data-id="${esc(t)}"` })).join('')}</div></div>`;
SCREENS['ob-buy'] = () => obScreen(`${obHead('What you buy', 'We’ll suggest suppliers once you’re live')}
    <div class="dh-obbody">
      <section class="dh-obsec">
        <div class="dh-rowhead"><h2 class="dh-h16l grow">Products you buy</h2><span class="dh-opt">Optional</span></div>
        <div class="dh-tools">${searchField({ h: 40, input: 'buy', value: S.ob.buyQ, ph: 'Search by keyword, product or HSN', focus: !!S.ob.buyQ, clear: 'buy-clear', cls: 'grow' })}</div>
        <div data-buyres>${buyResults()}</div>
        ${pickedChips(S.ob.buys, 'ob-buy-add')}
        ${S.ob.buyQ ? '' : suggChips(BUY_SUGG, S.ob.buys, 'ob-buy-add')}
        ${S.ob.buyQ ? '' : vis('buy')}
      </section>
      <section class="dh-obsec">
        <div class="dh-rowhead"><h2 class="dh-h16l grow">Services you need</h2><span class="dh-opt">Optional</span></div>
        <div class="dh-tools">${searchField({ h: 40, ph: 'Search by keyword, service or SAC code', cls: 'grow' })}</div>
        ${pickedChips(S.ob.svcs, 'ob-svc-add')}
        ${suggChips(SVC_SUGG, S.ob.svcs, 'ob-svc-add')}
        ${vis('svc')}
      </section>
      <p class="dh-obnote">${icon('shield-keyhole-minimalistic', 16)}<span>Change who sees what anytime in My business, under Privacy &amp; visibility</span></p>
    </div>`, `${btn('Skip for now', 'ob-golive', { variant: 'secondary' })}${btn('Go live', 'ob-golive', { iconRight: 'alt-arrow-right' })}`, { two: true });
/* ---------------- Sheets ---------------- */
SHEETS.obVis = () => { const k = S.ob.visKey; const opts = S.ob.visO === 'req' ? VIS_REQ : VIS_NO;
  return `<div class="dh-grab"><i></i></div>${sheetHead(`Who can see ${VIS_WHAT[k]}?`)}<div class="dh-mlist dh-visopts" role="radiogroup">${opts.map((o, i) => `<button type="button" class="dh-mitem dh-visopt" role="radio" aria-checked="${S.ob.vis[k] === i}" data-act="ob-visset" data-i="${i}"><span class="itile itile--neutral">${icon(VIS_ICON[o], 18)}</span><span><b>${o}</b><small>${VIS_DESC[o]}</small></span>${S.ob.vis[k] === i ? icon('check-circle', 20) : ''}</button>`).join('')}</div>`; };
const grab = () => '<div class="dh-grab"><i></i></div>';
const sheetHead = (title, sub = '') => `<div class="dh-shead"><div class="dh-shead__t"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button type="button" class="dh-shead__x" data-act="close" aria-label="Close">${icon('close', 18)}</button></div>`;
// onboarding 1 · Go live intro (bottom sheet over home)
SHEETS.intro = () => `${grab()}
    <div class="dh-intro">
      <div class="dh-intro__stage"><div class="dh-intro__card">${stillCard({ name: 'Sundar Textiles Co.', loc: 'Mumbai, Maharashtra', ent: 'Micro', sector: 'Silk weaving', tier: 'Excellent', covers: [12, 14, 13], logo: 17 }, false, true)}</div>
        ${[['Send quotation', 25, 'plain', 'a'], ['Request catalogue', 41, 'gallery', 'b'], ['Connect', 23, 'user-plus', 'c'], ['Request BMR', 48, 'radar', 'd']].map(([l, im, ic, k], i) => `<span class="dh-float dh-float--${k}" style="--i:${i}"><img src="${P(im)}" alt=""><span>${l}</span>${icon(ic, 12)}</span>`).join('')}
      </div>
      <div class="dh-intro__head"><p>Take your business live and get found by</p><b>${reach()}</b></div>
      <p class="dh-intro__time">${icon('hourglass-line', 16)}About 5 minutes</p>
    </div>
    <div class="dh-sheetbar">${btn('Go live', 'ob-start', { size: 'lg', block: true, iconRight: 'alt-arrow-right', className: 'dh-golive' })}</div>`;
SHEETS.preview = () => `${grab()}<div class="dh-shead dh-shead--24"><h2 class="dh-h16l">Listing preview</h2><button type="button" class="dh-shead__x" data-act="close" aria-label="Close">${icon('close', 18)}</button></div>
    <div class="dh-lprev">
      <div class="dh-lprev__sky">${S.route === 'mybiz' ? '' : '<span class="dh-notlive"><i></i>Not live yet</span>'}</div>
      <span class="dh-lprev__logo"><b>RF</b><span class="dh-lprev__cam">${icon('camera', 13)}</span></span>
      <div class="dh-lprev__id"><div><h3>${ME.name}</h3><span class="dh-lprev__tick"><svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M2.2 5.2l1.8 1.8 3.8-4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div><p>Surat, Gujarat</p></div>
      <div class="dh-lprev__facts">${[['Industry', 'Weaving of textiles'], ['Enterprise type', 'Small'], ['GSTIN', '24AAECR····1Z5'], ['Constitution', 'Pvt Ltd.']].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
      <p class="dh-lprev__fetched">${icon('lock-keyhole', 14)}Fetched from your MSME47 account.</p>
      <div class="dh-lprev__about"><h4>About</h4><p>${esc(S.ob.about)}</p></div>
    </div>
    <p class="dh-sfoot">${S.route === 'mybiz' ? 'This is how buyers see your profile.' : 'This is how buyers will see you once you go live.'}</p>`;
SHEETS.exit = () => `<div class="dh-grab dh-grab--12"><i></i></div><span class="dh-exit__i">${icon('danger-triangle', 22)}</span>
    <div class="dh-exit__t"><h2>Are you sure?</h2><p>Unsaved changes will be lost. Save to pick up later.</p></div>
    ${btn('Save and exit', 'ob-saveexit', { block: true })}${btn('Keep editing', 'close', { variant: 'secondary', block: true })}`;
// Minimum order is a number plus a unit (17 Dec).
const MOQ_UNITS = [['m', 'metres'], ['kg', 'kg'], ['pcs', 'pieces'], ['yards', 'yards'], ['rolls', 'rolls'], ['tonnes', 'tonnes']];
// Filter your catalogue (17 Dec): chips update a draft; the count on the button is live; Clear all and Show N in the foot
SHEETS.mbFilter = () => { const f = S.mbFd || (S.mbFd = fCopy(S.mbF)); const n = S.mycat.filter((_, i) => mbMatch(i, f)).length;
  const types = [...new Set(S.mycat.map((it) => typeOf(it.hsn)))];
  const grp = (t, body) => `<div class="dh-mbf__g"><h3>${t}</h3><div class="dh-chiprow dh-chiprow--8">${body}</div></div>`;
  return `${grab()}${sheetHead('Filter products')}<div class="dh-mbf">
    ${grp('On your listing', [['all', 'All'], ['shown', 'Shown'], ['hidden', 'Hidden']].map(([k, l]) => chipBtn(l, { on: f.vis === k, act: 'mbf-vis', data: ` data-v="${k}"` })).join(''))}
    ${grp('Product type', types.map((t) => chipBtn(t, { on: f.type.has(t), act: 'mbf-type', data: ` data-v="${esc(t)}"` })).join(''))}
    ${grp('Needs attention', chipBtn('No photo', { on: f.nophoto, act: 'mbf-photo' }))}</div>
    <div class="dh-sheetfoot">${btn('Clear all', 'mbf-clear', { variant: 'secondary', disabled: !fActive(f) })}${btn(n ? `Show ${n} product${n === 1 ? '' : 's'}` : 'No products match', 'mbf-apply', { disabled: !n })}</div>`; };
const apNew = () => ({ photos: [], name: '', hsn: '', unit: 'm', moq: '', det: '' });
const apOk = (a) => a.name.trim().length > 1 && [4, 6, 8].includes(a.hsn.length) && +a.moq > 0;
const hsnHelp = (a) => ([4, 6, 8].includes(a.hsn.length) ? typeOf(a.hsn) : '4, 6 or 8 digits, as on your invoices');
const apField = (label, k, o = {}) => tField(label, `<label class="dh-field dh-field--40"><input type="text" data-input="ap-${k}" value="${esc(S.ap[k])}" placeholder="${esc(o.ph || '')}"${o.num ? ' inputmode="numeric"' : ''}${o.max ? ` maxlength="${o.max}"` : ''} aria-label="${esc(label)}">${o.suf ? `<span class="dh-field__suf">${o.suf}</span>` : ''}</label>`, { help: o.help, attr: o.attr });
// Add a product: photos (up to 8, the first is the main one), name, HSN, unit, minimum order, details. One sheet for onboarding and My business.
SHEETS.addProduct = () => { const a = S.ap || (S.ap = apNew()); const mine = S.route === 'mybiz';
  return `${grab()}${sheetHead('Add a product', mine ? '' : 'Shows on your listing once you’re live')}
    <div class="dh-fields dh-fields--ap">
    ${tField('Photos', `<div class="dh-photo">${a.photos.map((ph, k) => `<span class="dh-photo__item">${k ? `<button type="button" class="dh-photo__mk" data-act="ap-photo-main" data-k="${k}" aria-label="Make photo ${k + 1} the main photo"><img src="${P(ph)}" alt=""></button>` : `<img src="${P(ph)}" alt="Main photo"><span class="dh-photo__tag">Main</span>`}<button type="button" class="dh-photo__x" data-act="ap-photo-x" data-k="${k}" aria-label="Remove photo ${k + 1}">${icon('close', 12)}</button></span>`).join('')}${a.photos.length < 8 ? `<button type="button" class="dh-photo__add" data-act="ap-photo" aria-label="Add ${a.photos.length ? 'another' : 'a'} photo">${icon(a.photos.length ? 'add' : 'camera', 22)}</button>` : ''}${a.photos.length ? '' : '<span class="dh-hint">Photos get more enquiries</span>'}</div>`, { help: a.photos.length > 1 ? 'Tap a photo to make it the main one' : a.photos.length ? 'Add more, such as the weave or the colours' : '' })}
    ${apField('Product name', 'name', { ph: 'e.g. Cotton poplin 40s, white' })}
    ${apField('HSN code', 'hsn', { ph: 'e.g. 5208', num: true, max: 8, help: hsnHelp(a), attr: 'data-aphsn' })}
    ${tField('Minimum order', `<div class="dh-moq"><label class="dh-field dh-field--40"><input type="text" inputmode="numeric" maxlength="6" data-input="ap-moq" value="${esc(a.moq)}" placeholder="e.g. 300" aria-label="Minimum order quantity"></label><label class="dh-field dh-field--40 dh-field--sel"><select data-input="ap-unit" aria-label="Unit">${MOQ_UNITS.map(([v, l]) => `<option value="${v}"${a.unit === v ? ' selected' : ''}>${l}</option>`).join('')}</select>${icon('alt-arrow-down', 16)}</label></div>`)}
    ${apField('Details buyers look for', 'det', { ph: 'GSM, width, count' })}</div>
    <div class="dh-sheetfoot">${btn('Cancel', 'close', { variant: 'secondary' })}${btn('Add to catalogue', 'add-save', { disabled: !apOk(a), attrs: { 'data-apsave': '' } })}</div>`; };
const CERT_TYPES = ['ISO 9001', 'BIS licence', 'ZED certificate', 'Import Export Code', 'Other'];
// Add a certificate or licence: type, number, validity, the file
SHEETS.addCert = () => { const c = S.cd || (S.cd = { type: null, no: '', valid: '', file: false });
  const ok = c.type && c.no.trim() && c.file;
  return `${grab()}${sheetHead('Add a certificate')}
    <div class="dh-fields dh-fields--ap">
    ${tField('Type', `<div class="dh-chiprow dh-chiprow--8">${CERT_TYPES.map((t) => chipBtn(t, { on: c.type === t, act: 'cd-type', data: ` data-v="${t}"` })).join('')}</div>`)}
    ${tField('Certificate or licence number', `<label class="dh-field dh-field--40"><input type="text" data-input="cd-no" value="${esc(c.no)}" placeholder="e.g. 990511" aria-label="Certificate or licence number"></label>`)}
    ${tField('Valid till', `<label class="dh-field dh-field--40"><input type="text" data-input="cd-valid" value="${esc(c.valid)}" placeholder="e.g. Mar 2028" aria-label="Valid till"></label>`, { help: 'Leave empty if it doesn’t expire' })}
    ${tField('File', c.file ? `<div class="dh-file"><span class="itile itile--neutral">${icon('document-text', 16)}</span><span class="dh-pv__rt"><b>certificate.pdf</b><span>1.2 MB</span></span>${ibtn('trash-bin-minimalistic', 'Remove file', 'cd-file-x', { size: 36, v: 'ghost' })}</div>`
      : `<button type="button" class="dh-attach" data-act="cd-file">${icon('upload', 20)}<span><b>Upload PDF or photo</b><span>Up to 5 MB</span></span></button>`)}</div>
    <div class="dh-sheetfoot">${btn('Cancel', 'close', { variant: 'secondary' })}${btn('Add certificate', 'cd-save', { disabled: !ok })}</div>`; };
SHEETS.liveDone = () => `<div class="dh-grab dh-grab--12"><i></i></div><div class="dh-live">${confetti()}<span class="dh-live__logo"><b>RF</b></span><div class="dh-live__t"><h2>You’re live on MSME47</h2><p>Buyers can now find you in search and matches</p></div></div>
    ${btn('Start exploring', 'close', { block: true })}${btn('View my listing', 'live-mine', { variant: 'secondary', block: true })}`;
const BURST = [[-118, -54, -40], [-96, 18, 25], [-70, -86, 60], [-40, 44, -20], [-20, -100, 35], [24, -96, -30], [48, 40, 15], [74, -78, -55], [98, 14, 40], [120, -46, -15], [-132, -10, 80], [134, -6, -70]];
const confetti = () => (reduced ? '' : `<div class="ms__burst" aria-hidden="true">${BURST.map(([x, y, r], i) => `<i style="--x:${x}px;--y:${y}px;--r:${r}deg;animation-delay:${320 + (i % 5) * 30}ms"></i>`).join('')}</div>`);
// 7 · More (profile), 9 · Product
const menuItem = (ic, l, act, o = {}) => `<button type="button" class="dh-mitem ${o.danger ? 'is-danger' : ''} ${o.cls || ''}" data-act="${act}"${o.data || ''}>${icon(ic, 18)}<span>${l}</span></button>`;
SHEETS.more = () => { const b = B[S.profile] || B.sundar; return `<div class="dh-grab dh-grab--menu"><i></i></div><div class="dh-mhead">${b.logo != null ? `<img src="${P(b.logo)}" alt="">` : `<span class="dh-mhead__ph"><b>${initialsOf(b)}</b></span>`}<span><b>${esc(b.name)}</b><span>${esc(b.loc)}</span></span></div>
    ${menuItem('share', 'Share profile', 'menu-share')}${S.conn.has(S.profile) ? '' : menuItem('lock-keyhole-unlocked', 'Request contact details', 'menu-contact')}<hr class="dh-div dh-div--menu">${menuItem('forbidden-circle', 'Block business', 'menu-block', { danger: true })}${menuItem('danger-triangle', 'Report business', 'menu-report', { danger: true })}`; };
// Product details (17 Dec): everything the catalogue holds for one product, and an enquiry from here
SHEETS.product = () => {
  const b = B[S.profile] || B.sundar; const list = catOf(b); const p = list[S.product] || list[0]; const many = p.photos.length > 1;
  return `${grab()}<div class="dh-pd">
    <div class="dh-pd__gal"><div class="dh-pd__track" data-gal>${p.photos.map((im, k) => `<img src="${P(im)}" alt="${k ? '' : esc(p.name)}">`).join('')}</div>${many ? `<span class="dh-pd__count" data-galn>1 / ${p.photos.length}</span>` : ''}</div>
    ${many ? `<div class="dh-pd__dots" aria-hidden="true">${p.photos.map((x, k) => `<i class="${k ? '' : 'is-on'}"></i>`).join('')}</div>` : ''}
    ${sheetHead(esc(p.name))}
    <div class="ccard dh-pd__card"><div class="dh-pv__kv"><div class="kv"><span>Category</span><b>${esc(p.group)}</b></div><div class="kv"><span>${p.hsn ? 'HSN code' : 'Type'}</span><b>${p.hsn || 'Job work'}</b></div><div class="kv"><span>Minimum order</span><b>${digits(p.moq)} ${unitWord(p.unit)}</b></div></div></div>
    ${p.about ? `<p class="dh-pd__about">${esc(p.about)}</p>` : ''}
    <div class="dh-pd__acts">${ibtn(S.prodSaved ? 'bookmark-bold' : 'bookmark', S.prodSaved ? 'Saved' : 'Save product', 'save-product', { attrs: ` aria-pressed="${!!S.prodSaved}"`, cls: S.prodSaved ? 'is-on' : '' })}${btn('Send enquiry', 'enquiry', { attrs: { 'data-id': S.profile, 'data-p': S.product }, className: 'grow' })}</div>
    <p class="dh-pd__note">Prices are shared in reply to your enquiry</p>
  </div>`;
};
// 27 · Contact info
SHEETS.chatMore = () => { const p = PEOPLE[S.chat] || PEOPLE.aarav; return `<div class="dh-grab dh-grab--menu"><i></i></div><div class="dh-mhead">${p.logo != null ? `<img src="${P(p.logo)}" alt="">` : `<span class="dh-mhead__ph"><b>${initialsOf(p)}</b></span>`}<span><b>${esc(p.name)}</b><span class="dh-mhead__ok">${icon('user-check-rounded', 14)}Connected</span></span></div>
    ${menuItem('document-text', 'Ask for quote', 'cm-quote')}${menuItem('user-rounded', 'View profile', 'cm-profile')}${menuItem('magnifer', 'Search in chat', 'cm-search')}${menuItem('bell', S.muted ? 'Unmute notifications' : 'Mute notifications', 'cm-mute')}<hr class="dh-div dh-div--menu">${menuItem('trash-bin-minimalistic', 'Delete chat', 'cm-delete', { danger: true })}${menuItem('forbidden-circle', 'Block business', 'cm-block', { danger: true })}${menuItem('danger-triangle', 'Report business', 'cm-report', { danger: true })}`; };
SHEETS.mbMore = () => `<div class="dh-grab dh-grab--menu"><i></i></div><div class="dh-mhead"><img src="${P(ME.logo)}" alt=""><span><b>${esc(ME.name)}</b><span class="dh-mhead__ok">${icon('check-circle', 14)}Live on MSME47</span></span></div>
    ${menuItem('eye', 'Preview my profile', 'mb-preview')}${menuItem('share', 'Share profile', 'menu-share')}${menuItem('pen', 'Edit profile', 'mb-edit')}${menuItem('shield-keyhole-minimalistic', 'Privacy & visibility', 'mb-privacy')}${menuItem('headphones-round', 'Help & support', 'mb-soon')}`;
SHEETS.contact = () => { const b = B[S.chat] || B.aarav; return `${grab()}<div class="dh-snip">
    <div class="dh-snip__cover"><img src="${P(b.covers[0])}" alt=""><img src="${P(b.covers[1])}" alt=""><img src="${P(b.covers[2])}" alt=""></div>
    <div class="dh-snip__body"><div class="dh-snip__id"><div class="dh-snip__top">${avatarRank(b, 48).replace('dh-ar ', 'dh-ar dh-ar--inline ')}${bmr(b.tier)}</div><div class="dh-snip__name"><b>${esc(b.name)}</b><span>${esc(b.loc)}</span></div></div>
      <div class="dh-snip__facts"><div><span>Industry</span><b>${b.sector}</b></div><div><span>Experience</span><b>${b.exp}</b></div></div>
      ${btn('View Full Profile', 'contact-profile', { size: 'sm', variant: 'secondary', block: true })}</div></div>`; };
// Notifications (17 Dec). Proposed: recent requests and
// messages as rows; a tap opens Requests or Messages.
const NOTIF_VERB = { connect: 'wants to connect', message: 'sent you a message', catalogue: 'asked for your catalogue', bmr: 'asked to see your BMR score' };
SHEETS.notif = () => { const rows = [...S.reqs.slice(0, 4).map((r) => [r.who, NOTIF_VERB[r.type], r.meta.split(' · ').pop(), 'notif-req']), ['aarav', 'replied in Messages', 'Now', 'notif-msg']];
  return `${grab()}${sheetHead('Notifications')}<div class="dh-list dh-list--rows">${rows.map(([id, what, when, act], i) => `${i ? '<hr class="dh-div">' : ''}<button type="button" class="dh-nrow dh-nrow--btn" style="--i:${i}" data-act="${act}">${av40(id)}<div class="dh-nrow__t"><b>${esc(nameOf(id))}</b><span>${what} · ${when}</span></div>${icon('alt-arrow-right', 18)}</button>`).join('')}</div>`; };
SHEETS.sort = () => `${grab()}${sheetHead('Sort by')}<div class="dh-mlist">${['Relevance', 'BMR rank', 'Newest on MSME47'].map((o) => `<button type="button" class="dh-mitem" data-act="sort-pick" data-id="${o}"><span>${o}</span>${S.sort === o ? icon('check-circle', 18) : ''}</button>`).join('')}</div>`;
SHEETS.privPick = () => `${grab()}${sheetHead(S.privKey)}<div class="dh-mlist">${PRIV_OPTS(S.privKey).map((o) => `<button type="button" class="dh-mitem" data-act="priv-set" data-id="${o}"><span>${o}</span>${S.privacy[S.privKey] === o ? icon('check-circle', 18) : ''}</button>`).join('')}</div>`;

// 14/15/16 · Send enquiry, 18–22 · Send quotation (Fields frame: pad 16 0, gap 12; text fields 40 with label 14 medium)
const tField = (label, inner, o = {}) => `<div class="dh-tf ${o.err ? 'is-error' : ''}" ${o.attr || ''}><span class="dh-tf__l">${label}</span>${inner}${o.help != null ? `<span class="dh-tf__h" data-help>${o.help}</span>` : ''}</div>`;
const pickBox = (act, ph) => `<button type="button" class="dh-field dh-field--40" data-act="${act}"><span class="dh-field__val is-ph grow">${ph}</span>${icon('alt-arrow-down', 18)}</button>`;
const selected = (p, act) => `<button type="button" class="dh-selected" data-act="${act}"><img src="${P(p.img)}" alt=""><span class="dh-selected__t"><b>${p.name}</b><span>${prodLine(p)}</span></span>${icon('alt-arrow-down', 18)}</button>`;
// Product dropdown (17 Dec): the field keeps its
// place and shape; the list opens over the fields below it and closes on a pick, outside, or Escape.
const ddMenu = (act, label, list, total, cur) => `<div class="dh-dd__menu" role="listbox" aria-label="${label}"><p>${label} · ${total} products</p>${list.map((p, i) => `<button type="button" role="option" class="dh-popt ${i === cur ? 'is-hi' : ''}" aria-selected="${i === cur}" data-act="${act}" data-i="${i}"><img src="${P(p.img)}" alt=""><span class="dh-popt__t"><b>${p.name}</b><span>${prodLine(p)}</span></span>${i === cur ? icon('check-circle', 18) : ''}</button>`).join('')}</div>`;
const productField = ({ open, p, openAct, pickAct, ph, label, list, total, cur }) => tField('Product', `<div class="dh-dd ${open ? 'is-open' : ''}">${p ? selected(p, openAct) : pickBox(openAct, ph)}${open ? ddMenu(pickAct, label, list, total, cur) : ''}</div>`);
const qtyHelp = (p, q, mine) => (!p ? 'Pick a product first' : q > 0 && q < p.moq ? `Below ${mine ? 'your ' : 'the '}minimum order of ${digits(p.moq)} ${p.unit || 'm'}` : q >= p.moq ? `Meets the minimum order of ${digits(p.moq)} ${p.unit || 'm'}` : `Minimum order ${digits(p.moq)} ${p.unit || 'm'}`);
const qtyField = (key, v, err, p, mine) => { const u = unitWord(p?.unit); return tField('Quantity', `<label class="dh-field dh-field--40 ${err ? 'is-error' : ''}"><input inputmode="numeric" data-input="${key}" value="${v ? `${digits(+v)} ${u}` : ''}" placeholder="Add quantity  ·  ${u}" aria-label="Quantity in ${u}">${err ? icon('danger-triangle', 16) : ''}</label>`, { err, help: qtyHelp(p, +v || 0, mine), attr: `data-qfield="${key}"` }); };
SHEETS.enquiry = () => { const e = S.enq; const b = B[S.profile] || B.sundar; const list = catOf(b); const p = e.product != null ? list[e.product] : null; const q = +e.qty || 0; const err = p && q > 0 && q < p.moq;
  return `${grab()}${sheetHead('Send enquiry')}
    <div class="dh-fields">${productField({ open: e.pick, p, openAct: 'enq-open', pickAct: 'enq-pick', ph: 'Select from catalogue', label: 'Catalogue', list, total: b.items || list.length, cur: e.product })}${qtyField('enq-qty', e.qty, err, p, false)}</div>
    ${btn('Send enquiry', 'enq-send', { block: true, disabled: !(p && q >= p.moq), attrs: { 'data-send': '' } })}`; };
const qMath = () => { const Q = S.quote; const q = +Q.qty || 0; const r = +Q.rate || 0; const sub = q * r; const gst = Math.round(sub * 0.05); return { q, r, sub, gst, total: sub + gst }; };
SHEETS.quote = () => { const Q = S.quote; const p = Q.product != null ? MINE[Q.product] : null; const m = qMath(); const err = p && m.q > 0 && m.q < p.moq; const ok = p && m.q >= p.moq && m.r > 0 && Q.gst;
  const show = ok;
  return `${grab()}${sheetHead(S.revising ? 'Revise quotation' : 'Send quotation')}
    <div class="dh-fields">${productField({ open: Q.pick, p, openAct: 'q-open', pickAct: 'q-pick', ph: 'Select from your catalogue', label: 'Your catalogue', list: MINE, total: 12, cur: Q.product })}
      ${qtyField('q-qty', Q.qty, err, p, true)}
      <div class="dh-2col">${tField('Rate per metre', `<label class="dh-field dh-field--40"><span class="dh-field__pre">₹</span><input inputmode="decimal" data-input="q-rate" value="${esc(Q.rate)}" placeholder="—" aria-label="Rate per metre"><span class="dh-field__suf">/ m</span></label>`)}${tField('GST rate', `<button type="button" class="dh-field dh-field--40" data-act="q-gst"><span class="dh-field__val grow ${Q.gst ? '' : 'is-ph'}">${Q.gst || '—'}</span>${icon('alt-arrow-down', 18)}</button>`, { help: `Suggested for HSN ${p ? p.hsn : '5208'}` })}</div></div>
    <div class="dh-sum" data-sum><div><span>${show ? 'Subtotal · 1 product' : 'Subtotal (1 product)'}</span><b data-s="sub">${show ? inr(m.sub) : '—'}</b></div><div><span>${show ? 'IGST 5% · interstate' : 'IGST (5%)'}</span><b data-s="gst">${show ? inr(m.gst) : '—'}</b></div><hr class="dh-div"><div class="dh-sum__total"><span>Total amount</span><b data-s="total" class="${show ? 'is-fig' : ''}">${show ? inr(m.total) : '—'}</b></div></div>
    ${btn(S.revising ? 'Send revised quotation' : 'Send quotation', 'q-send', { block: true, disabled: !ok, attrs: { 'data-send': '' } })}`; };

/* ---------------- Routing and render ---------------- */
let prevRoute = null; let prevSheet = null; let moveKind = null;
function move(kind, update) {
  moveKind = kind;
  if (reduced || !document.startViewTransition || document.hidden || prevRoute == null) { update(); return; }
  const root = document.documentElement; root.dataset.vt = kind;
  const t = document.startViewTransition(async () => { update(); const imgs = [...app.querySelectorAll('img')].filter((i) => !i.complete);
    if (imgs.length) await Promise.race([Promise.all(imgs.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 150))]); });
  t.finished.finally(() => { if (root.dataset.vt === kind) delete root.dataset.vt; });
}
let depth = 0; // steps in this hub since you arrived; at 0, back returns to the hub you came from (core.js)
function go(route, { sheet = null, replace = false } = {}) { if (!replace && S.route !== route) { stack.push(S.route); depth += 1; } S.route = route; S.sheet = sheet; S.toast = null; move('push', render); }
function back() { if (depth <= 0 && backToOtherHub()) return; depth = Math.max(0, depth - 1); S.route = stack.pop() || 'home'; S.sheet = null; S.toast = null; move('back', render); }
function openSheet(name) { S.sheet = name; render(false); }
function closeSheet(then) { const sc = app.querySelector('.sheet-scrim'); const finish = () => { S.sheet = null; render(false); then?.(); }; if (!sc || reduced) { finish(); return; } sc.classList.add('is-closing'); setTimeout(finish, 220); }
function swapSheet(name) { S.sheet = name; S.swap = true; render(false); }
function render(resetTimers = true) {
  if (resetTimers) clearTimers();
  const still = !resetTimers && prevRoute === S.route;
  const body = app.querySelector('.body'); const scroll = still && body ? body.scrollTop : 0;
  const rails = still ? [...app.querySelectorAll('.dh-rail')].map((r) => r.scrollLeft) : [];
  let html = SCREENS[S.route]();
  const kind = still ? null : moveKind; moveKind = null;
  if (still) html = html.replace('class="screen', 'class="screen is-still');
  else if (document.documentElement.dataset.vt) html = html.replace('class="screen', 'class="screen is-vt');
  else if (kind === 'back') html = html.replace('class="screen', 'class="screen is-back');
  const sh = S.sheet ? `<div class="sheet-scrim ${prevSheet === S.sheet || S.swap ? 'is-still' : ''}" data-act="scrim"><div class="sheet dh-sheet dh-sheet--${S.sheet} ${S.swap ? 'is-swap' : ''}" role="dialog" aria-modal="true">${SHEETS[S.sheet]()}</div></div>` : '';
  S.swap = false;
  app.innerHTML = html + sh;
  const scr = app.querySelector('.screen'); const nv = scr?.querySelector('.fnav'); if (nv) { scr.after(...[scr.querySelector('.fnav-fade'), nv].filter(Boolean)); if (!prevRoute) nv.classList.add('is-arriving'); }
  if (scroll) app.querySelector('.body').scrollTop = scroll;
  app.querySelectorAll('.dh-rail').forEach((r, i) => { if (rails[i]) r.scrollLeft = rails[i]; });
  prevRoute = S.route; prevSheet = S.sheet;
  renderToast(true);
  const cur = currentJump(); if (location.hash.slice(1) !== cur) history.replaceState(null, '', `${location.search}#${cur}`);
  markJump(cur);
  after(resetTimers);
}
function renderToast(keep = false) {
  app.querySelector('.toast-app')?.remove(); const t = S.toast; if (!t) return;
  app.insertAdjacentHTML('beforeend', `<div class="toast-app ${keep ? 'is-still' : ''} ${app.querySelector('.fnav') ? '' : 'dh-toast--low'}" role="status"><span class="itile">${icon('check-circle', 16)}</span><span>${esc(t.text)}</span>${t.act ? `<button type="button" data-act="${t.act[1]}">${t.act[0]}</button>` : ''}</div>`);
  clearTimeout(renderToast.t); renderToast.t = setTimeout(() => { const el = app.querySelector('.toast-app'); if (!el) return; el.classList.add('is-leaving'); setTimeout(() => { if (S.toast === t) { S.toast = null; el.remove(); } }, 240); }, keep ? 2200 : 3200);
}

/* Sky stays only at the top: it fades to white as the page scrolls, so nothing below the header floats on blue. */
function skyFade() {
  const sky = app.querySelector('.screen .skytop, .screen .dh-obsky'); const body = app.querySelector('.screen .body');
  if (!sky || !body || sky.closest('.body') === body) return;
  const set = () => sky.style.setProperty('--fade', Math.max(0, 1 - body.scrollTop / 200).toFixed(3));
  set(); body.addEventListener('scroll', set, { passive: true });
}
const ddClose = () => { if (!S.enq.pick && !S.quote.pick) return false; S.enq.pick = false; S.quote.pick = false; render(false); return true; };
document.addEventListener('pointerdown', (e) => { if ((S.enq.pick || S.quote.pick) && !e.target.closest('.dh-dd')) ddClose(); }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ddClose()) e.stopImmediatePropagation(); }, true);
/* ---------------- After render: motion that needs the DOM ---------------- */
function after(freshRender) {
  if (S.route === 'home') homeAfter(freshRender);
  skyFade();
  if (S.route === 'profile') { const body = app.querySelector('.dh-pv__body'); const h = app.querySelector('.dh-pv__hdr'); const nm = app.querySelector('.dh-pv__name h2'); if (body && h && nm && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => h.classList.toggle('is-named', !e.isIntersecting && body.scrollTop > 0), { root: body, threshold: 0 }).observe(nm); }
  app.querySelectorAll('.dh-rail, .dh-fchips, .dh-chiprow--scroll').forEach(dragScroll);
  if (S.route === 'mybiz' && freshRender) countIn(app.querySelectorAll('.dh-stat [data-count]'));
  if (S.route === 'results' && S.results === 'loading') later(() => { S.results = 'ready'; render(false); app.querySelectorAll('.dh-results .dh-card').forEach((c) => c.classList.add('is-rise')); }, 900);
  if (S.route === 'search') { const i = app.querySelector('[data-input="q"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  if (S.route === 'chat') { const c = app.querySelector('.dh-convo'); if (c) c.scrollTop = c.scrollHeight; }
  if (S.route === 'ob-products' && S.ob.upload && S.ob.upload < 5) later(() => { S.ob.upload += 1; if (S.ob.upload >= 5) { S.ob.upload = 0; go('ob-review', { replace: true }); } else render(false); }, 750);
  const gal = app.querySelector('[data-gal]');
  if (gal && !gal.dataset.wired) { gal.dataset.wired = '1'; dragScroll(gal); const n = app.querySelector('[data-galn]'); const dots = app.querySelectorAll('.dh-pd__dots i');
    gal.addEventListener('scroll', () => { const k = Math.round(gal.scrollLeft / gal.clientWidth); if (n) n.textContent = `${k + 1} / ${gal.children.length}`; dots.forEach((d, j) => d.classList.toggle('is-on', j === k)); }, { passive: true }); }
  const auto = app.querySelector('.sheet [autofocus]'); if (auto) setTimeout(() => auto.focus({ preventScroll: true }), 60);
}
function homeAfter(freshRender) {
  const fig = app.querySelector('.dh-promo__fig');
  if (!S.homeEntered) {
    if (!reduced) { const t0 = performance.now() + 300; const step = (t) => { const p = Math.max(0, Math.min(1, (t - t0) / 1100)); fig.textContent = reach(Math.round(REACH * (1 - (1 - p) ** 3))); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
    later(() => { S.homeEntered = true; app.querySelector('.dh-home')?.classList.remove('is-entering'); }, 2400);
  }
  // The promo cards shuffle every 3.2 s: the front card steps back to a side, the next one comes forward.
  // Paused while a finger is down, a sheet is open or the tab is hidden; a tap shuffles straight away.
  const fan = app.querySelector('.dh-fan'); if (!fan || reduced) return;
  let held = false;
  fan.addEventListener('pointerdown', () => { held = true; }); ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => fan.addEventListener(t, () => { held = false; }));
  const tick = () => { if (S.route !== 'home') return; if (held || S.sheet || document.hidden) return later(tick, 1200); shuffle(); later(tick, 3200); };
  later(tick, freshRender && !S.homeEntered ? 3600 : 3200);
}
function shuffle() {
  S.heroOrder.push(S.heroOrder.shift());
  app.querySelectorAll('.dh-fan__item').forEach((it, k) => { const pos = POS[S.heroOrder.indexOf(k)]; if (it.dataset.pos === 'left' && pos === 'right') { it.dataset.pos = 'tuck'; setTimeout(() => { it.dataset.pos = pos; }, 340); } else it.dataset.pos = pos; });
}
function countIn(els) { if (reduced) return; els.forEach((el) => { const to = +el.dataset.count; const t0 = performance.now() + 200; const step = (t) => { const p = Math.max(0, Math.min(1, (t - t0) / 900)); el.textContent = digits(to * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }); }
function tween(el, from, to, fmt, dur = 420) { if (!el) return; if (reduced || from === to) { el.textContent = fmt(to); return; } const t0 = performance.now(); const step = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = fmt(from + (to - from) * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
function dragScroll(el) {
  if (el.dataset.drag) return; el.dataset.drag = '1';
  let down = false; let sx = 0; let sl = 0; let moved = false;
  el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = el.scrollLeft; el.style.scrollSnapType = 'none'; });
  window.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; el.scrollLeft = sl - dx; });
  window.addEventListener('pointerup', () => { if (!down) return; down = false; el.style.scrollSnapType = ''; if (moved) el.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true }); });
}
function busy(el, ms, then) { if (!el) { then(); return; } el.classList.add('is-busy'); el.setAttribute('aria-busy', 'true'); el.disabled = true; setTimeout(then, reduced ? 0 : ms); }
function collapse(el, cls, then) { if (!el || reduced) { then(); return; } el.classList.add(cls); el.style.height = `${el.offsetHeight}px`; setTimeout(() => { el.style.height = '0px'; el.classList.add('is-folding'); }, 520); setTimeout(then, 880); }

/* ---------------- Actions ---------------- */
function connect(id, el) {
  busy(el, 650, () => {
    S.req.add(id); render(false);
    toastFor(`Request sent to ${B[id].name}`);
    if (id === 'sundar') later(() => { S.req.delete(id); S.conn.add(id); render(false); toastFor('Sundar Textiles Co. accepted your request', ['View', 'open-sundar']); }, 4200);
  });
}
function sendText() {
  const inp = app.querySelector('[data-input="compose"]'); const t = inp?.value.trim(); if (!t) { inp?.focus(); return; }
  (S.msgs[S.chat] ||= []).forEach((m) => { m.fresh = false; });
  S.msgs[S.chat].push({ t, at: 'Just now', fresh: true }); render(false);
  if (S.chat === 'aarav' && !S.replied) {
    S.replied = true; later(() => { S.typing = true; render(false); }, 700);
    later(() => { S.typing = false; S.msgs.aarav.forEach((m) => { m.fresh = false; }); S.msgs.aarav.push({ in: true, t: 'Great. Please send a quotation for 1,000 m.', at: 'Just now', fresh: true }); render(false); }, 2300);
  }
}
const ACT = {
  noop: () => {}, back: () => back(), close: () => closeSheet(), scrim: (el, e) => { if (e.target === el) closeSheet(); },
  nav: (el) => { if (el.dataset.to !== 'grow') toastFor(`${el.textContent.trim()} is outside this prototype`); },
  shuffle: () => { if (!reduced) shuffle(); },
  notif: () => openSheet('notif'), 'notif-req': () => closeSheet(() => go('requests')), 'notif-msg': () => closeSheet(() => go('messages')),
  'to-search': () => go('search'), 'to-messages': () => go('messages'), 'to-network': () => go('network'), 'to-requests': () => go('requests'),
  'to-mybiz': () => go('mybiz'), 'to-privacy': () => go('privacy'), 'to-edit': () => go('edit'), 'to-filters': () => go('filters'),
  'to-results': (el) => { S.q = el.dataset.q === 'Cotton yarn suppliers' ? 'cotton yarn' : 'cotton'; S.results = 'loading'; S.moreResults = false; go('results'); },
  'search-go': (el) => { S.q = el.dataset.q; S.results = 'loading'; S.moreResults = false; go('results', { replace: true }); },
  'q-clear': () => { S.q = ''; const i = app.querySelector('[data-input="q"]'); if (i) { i.value = ''; i.focus(); } refreshSugg(); },
  'more-results': (el) => busy(el, 700, () => { S.moreResults = true; render(false); }),
  'chip-x': (el) => { const v = el.dataset.v; S.filt.look.delete(v); S.filt.act.delete(v); S.filt.ent.delete(v); if (`${S.filt.years} years` === v) S.filt.years = null; S.filt.loc = S.filt.loc.filter((x) => x !== v); el.classList.add('is-leaving'); setTimeout(() => { S.results = 'loading'; render(false); }, reduced ? 0 : 180); },
  'loc-x': (el) => { S.filt.loc = S.filt.loc.filter((x) => x !== el.dataset.v); el.classList.add('is-leaving'); setTimeout(() => render(false), reduced ? 0 : 180); },
  sort: () => openSheet('sort'), 'sort-pick': (el) => { S.sort = el.dataset.id; closeSheet(() => { S.results = 'loading'; render(false); }); },
  filt: (el) => { const g = el.dataset.g; const v = el.dataset.v; if (el.dataset.multi) { S.filt[g].has(v) ? S.filt[g].delete(v) : S.filt[g].add(v); } else S.filt[g] = S.filt[g] === v ? null : v;
    if (el.classList.contains('dh-chip')) render(false);
    const n = app.querySelector('[data-n] span'); const from = +(n?.textContent.match(/\d+/) || [0])[0]; tween(n, from, resultN(), (v2) => `Show ${Math.round(v2)} results`); },
  'filt-clear': () => { S.filt = { look: new Set(), act: new Set(), loc: [], ent: new Set(), bmr: new Set(), years: null }; render(false); },
  'filt-apply': () => { S.results = 'loading'; back(); },
  'open-biz': (el) => { const id = el.dataset.id; if (!B[id]) return; S.profile = id; go('profile'); },
  'open-sundar': () => { S.profile = 'sundar'; if (S.route !== 'profile') go('profile'); },
  connect: (el, e) => { e.stopPropagation(); connect(el.dataset.id, el); },
  'pv-tab': (el) => { S.pvTab = el.dataset.id; S.pvTabFor = S.route === 'mybiz' ? 'me' : S.profile; render(false); },
  save: (el, e) => { e.stopPropagation(); const id = el.dataset.id; const on = !S.saved.has(id); on ? S.saved.add(id) : S.saved.delete(id); render(false);
    app.querySelectorAll(`[data-act="save"][data-id="${id}"]`).forEach((x) => x.classList.add('is-pop')); toastFor(on ? `Saved ${B[id].name}` : 'Removed from saved', on ? ['View', 'to-saved'] : null); },
  'to-saved': () => { S.net = 'saved'; go('network'); },
  more: () => openSheet('more'),
  'menu-share': () => closeSheet(() => toastFor('Link copied')), 'menu-contact': () => closeSheet(() => toastFor('Contact details requested')),
  'menu-report': () => closeSheet(() => toastFor('Thanks. We’ll review this profile')), 'menu-block': () => closeSheet(() => { toastFor(`${(B[S.profile] || B.sundar).name} blocked`); back(); }),
  product: (el) => { S.product = +el.dataset.i; openSheet('product'); },
  'save-product': () => { S.prodSaved = !S.prodSaved; render(false); },
  copy: (el) => toastFor(`${el.dataset.v} copied`),
  enquiry: (el) => { S.profile = el.dataset.id || S.profile; S.enq = { product: el.dataset.p != null && el.dataset.p !== '' ? +el.dataset.p : null, qty: '', pick: false }; if (S.sheet) swapSheet('enquiry'); else openSheet('enquiry'); },
  'enq-open': () => { S.enq.pick = !S.enq.pick; render(false); }, 'enq-pick': (el) => { S.enq.product = +el.dataset.i; S.enq.pick = false; render(false); },
  'enq-send': (el) => busy(el, 800, () => closeSheet(() => toastFor(`Enquiry sent to ${(B[S.profile] || B.sundar).name}`, ['View', 'enq-view']))),
  'enq-view': () => { S.chat = 'aarav'; go('messages'); },
  'msg-f': (el) => { S.msgF = el.dataset.v; app.querySelector('[data-threads]').innerHTML = threadRows(); app.querySelector('[data-msgchips]').innerHTML = msgChips(); },
  'chat-with': (el, e) => { e?.stopPropagation(); const id = el.dataset.id; S.readT.add(id); if (!PEOPLE[id] && B[id]) PEOPLE[id] = { name: B[id].name, logo: B[id].logo }; S.chat = id; S.typing = false; go('chat'); },
  'chat-more': () => openSheet('chatMore'),
  'mb-more': () => openSheet('mbMore'),
  'mb-preview': () => swapSheet('preview'),
  'mb-edit': () => closeSheet(() => go('edit')), 'mb-privacy': () => closeSheet(() => go('privacy')),
  'mb-soon': () => closeSheet(() => toastFor('Coming soon')),
  'cm-quote': () => { S.quote = { product: null, qty: '', rate: '', gst: '', pick: false }; S.revising = false; swapSheet('quote'); },
  'cm-profile': () => closeSheet(() => { S.profile = B[S.chat] ? S.chat : 'aarav'; go('profile'); }),
  'cm-search': () => closeSheet(() => toastFor('Search in chat is coming soon')),
  'cm-mute': () => closeSheet(() => { S.muted = !S.muted; toastFor(S.muted ? 'Notifications muted' : 'Notifications on'); }),
  'cm-delete': () => closeSheet(() => { S.msgs[S.chat] = []; toastFor('Chat deleted'); go('messages'); }),
  'cm-block': () => closeSheet(() => { toastFor(`${(PEOPLE[S.chat] || PEOPLE.aarav).name} blocked`); go('messages'); }),
  'cm-report': () => closeSheet(() => toastFor('Thanks. We’ll review this chat')),
  'cat-request': (el) => { S.catReq.add(el.dataset.id); render(false); toastFor('Catalogue requested'); },
  contact: () => openSheet('contact'), 'contact-profile': () => closeSheet(() => { S.profile = 'aarav'; go('profile'); }),
  quote: () => { S.quote = { product: null, qty: '', rate: '', gst: '', pick: false }; S.revising = false; if (S.sheet) swapSheet('quote'); else openSheet('quote'); },
  'quote-revise': () => { const last = (S.msgs[S.chat] || []).filter((m) => m.q).pop(); S.quote = { ...last.q, qty: String(last.q.qty), rate: String(last.q.rate), pick: false }; S.revising = true; openSheet('quote'); },
  'q-open': () => { S.quote.pick = !S.quote.pick; render(false); }, 'q-pick': (el) => { S.quote.product = +el.dataset.i; S.quote.pick = false; if (!S.quote.gst) S.quote.gst = '5%'; render(false); },
  'q-gst': () => { const o = ['5%', '12%', '0%']; S.quote.gst = o[(o.indexOf(S.quote.gst) + 1) % 3]; render(false); },
  'q-send': (el) => busy(el, 800, () => { const Q = S.quote; const msg = { q: { product: Q.product, qty: +Q.qty, rate: +Q.rate, gst: Q.gst }, at: 'Just now', fresh: true, revised: S.revising };
    (S.msgs[S.chat] ||= []).forEach((m) => { m.fresh = false; }); S.msgs[S.chat].push(msg); closeSheet(() => toastFor(S.revising ? 'Revised quotation sent' : 'Quotation sent to Aarav Ethnic Wear')); }),
  send: () => sendText(),
  'net-tab': (el) => { S.net = el.dataset.id; render(false); app.querySelector('[data-netlist]')?.classList.add('is-swap'); },
  'req-filter': (el) => { S.reqF = el.dataset.id; render(false); app.querySelector('.dh-reqs')?.classList.add('is-swap'); },
  'req-yes': (el) => { const r = S.reqs.find((x) => x.id === el.dataset.id); const card = el.closest('.dh-req');
    card.querySelector('.dh-req__acts').innerHTML = `<p class="dh-req__done">${icon('check-circle', 16)}${{ connect: `Connected with ${nameOf(r.who)}`, message: 'Moved to Messages', catalogue: 'Catalogue shared', bmr: 'BMR score shared' }[r.type]}</p>`;
    collapse(card, 'is-accepted', () => { S.reqs = S.reqs.filter((x) => x !== r); render(false); if (r.type === 'message') toastFor('Message request accepted', ['Reply', 'reply-krishna']); }); },
  'req-no': (el) => { const r = S.reqs.find((x) => x.id === el.dataset.id); collapse(el.closest('.dh-req'), 'is-ignored', () => { S.reqs = S.reqs.filter((x) => x !== r); S.lastReq = r; render(false); toastFor('Request removed', ['Undo', 'req-undo']); }); },
  'req-undo': () => { if (S.lastReq) { S.reqs.push(S.lastReq); S.reqs.sort((a, b) => a.id.localeCompare(b.id)); S.lastReq = null; S.toast = null; render(false); } },
  'reply-krishna': () => { S.chat = 'krishna'; go('chat'); },
  'mb-view': (el) => { if (S.mbView === el.dataset.id) return; S.mbView = el.dataset.id; const cat = app.querySelector('.dh-mbcat'); if (reduced || !cat) { render(false); return; } cat.classList.add('is-out'); setTimeout(() => { render(false); app.querySelector('.dh-mbcat')?.classList.add('is-in'); }, 160); },
  'mb-toggle': (el) => { const i = +el.dataset.i; const on = el.checked; const it = S.mycat[i]; if (it.img == null && on) { el.checked = false; toastFor(`Add a photo before showing ${it.name}`); return; } on ? S.mbHidden.delete(i) : S.mbHidden.add(i); toastFor(on ? `${it.name} is on your listing` : `${it.name} hidden from buyers`); },
  'mb-filter': () => { S.mbFd = fCopy(S.mbF); openSheet('mbFilter'); },
  'mbf-vis': (el) => { S.mbFd.vis = el.dataset.v; render(false); },
  'mbf-type': (el) => { const t = el.dataset.v; S.mbFd.type.has(t) ? S.mbFd.type.delete(t) : S.mbFd.type.add(t); render(false); },
  'mbf-photo': () => { S.mbFd.nophoto = !S.mbFd.nophoto; render(false); },
  'mbf-clear': () => { S.mbFd = MBF0(); render(false); },
  'mbf-apply': () => { S.mbF = fCopy(S.mbFd); S.mbNew = null; closeSheet(); },
  'mbf-reset': () => { S.mbF = MBF0(); render(false); },
  'mbf-x': (el) => { const k = el.dataset.k; if (k === 'vis') S.mbF.vis = 'all'; else if (k === 'nophoto') S.mbF.nophoto = false; else S.mbF.type.delete(el.dataset.v); S.mbNew = null; render(false); },
  'mb-add': () => { S.ap = apNew(); openSheet('addProduct'); },
  'ap-photo': () => { const pool = [42, 44, 31, 43, 33, 50, 36, 47]; const n = pool.find((x) => !S.ap.photos.includes(x)); if (n) S.ap.photos.push(n); render(false); },
  'ap-photo-main': (el) => { const [n] = S.ap.photos.splice(+el.dataset.k, 1); S.ap.photos.unshift(n); render(false); },
  'ap-photo-x': (el) => { S.ap.photos.splice(+el.dataset.k, 1); render(false); },
  'ap-unit': (el) => { S.ap.unit = el.dataset.v; render(false); },
  'mb-cert': () => { S.cd = null; openSheet('addCert'); },
  'cd-type': (el) => { S.cd.type = el.dataset.v; render(false); }, 'cd-file': () => { S.cd.file = true; render(false); }, 'cd-file-x': () => { S.cd.file = false; render(false); },
  'cd-save': (el) => { const c = S.cd; busy(el, 600, () => { S.certs.push([c.type, `No. ${c.no.trim()}${c.valid.trim() ? ` · Valid till ${c.valid.trim()}` : ''}`]); S.certNew = S.certs.length - 1; S.cd = null; closeSheet(() => toastFor(`${c.type} added to your profile`)); }); },
  'save-edit': (el) => busy(el, 700, () => { S.editDirty = false; toastFor('Profile saved'); back(); }),
  'save-privacy': (el) => busy(el, 700, () => { S.privDirty = false; toastFor('Privacy settings saved'); back(); }),
  'priv-pick': (el) => { S.privKey = el.dataset.id; openSheet('privPick'); }, 'priv-set': (el) => { S.privacy[S.privKey] = el.dataset.id; S.privDirty = true; closeSheet(() => toastFor(`${S.privKey}: ${el.dataset.id}`)); },
  'priv-acc': (el) => { S.priv = el.checked; toastFor(S.priv ? 'Your account is private' : 'Your account is public'); },
  unblock: (el) => { const n = el.dataset.id; collapse(el.closest('.dh-brow'), 'is-ignored', () => { S.blocked = S.blocked.filter((x) => x[0] !== n); S.privDirty = true; render(false); toastFor(`${n} unblocked`); }); },
  // onboarding
  'go-live': () => openSheet('intro'), 'ob-start': () => { S.sheet = null; go('ob-details'); },
  'ob-back': () => openSheet('exit'), 'ob-saveexit': () => { S.sheet = null; stack.length = 0; S.route = 'home'; S.toast = { text: 'Progress saved. Pick up from Go live', id: Date.now() }; move('back', render); },
  'ob-preview': () => openSheet('preview'),
  'ob-next': () => { const order = ['ob-details', 'ob-locations', 'ob-products', 'ob-buy']; let i = order.indexOf(S.route); if (S.route === 'ob-catalogue' || S.route === 'ob-review') i = 2; go(order[i + 1]); },
  'ob-skip': () => go('ob-buy'),
  'ob-vis': (el) => { S.ob.vis[el.dataset.k] = +el.dataset.i; },
  'ob-vispick': (el) => { S.ob.visKey = el.dataset.k; S.ob.visO = el.dataset.o; openSheet('obVis'); },
  'ob-visset': (el) => { S.ob.vis[S.ob.visKey] = +el.dataset.i; closeSheet(); },
  'ob-ai': () => { if (S.ob.aiBusy) return; S.ob.aiBusy = true; render(false); const ta = app.querySelector('[data-input="about"]'); const n = app.querySelector('[data-about-n]'); let k = 0; ta.value = '';
    const step = () => { k = Math.min(AI_ABOUT.length, k + (reduced ? AI_ABOUT.length : 3)); ta.value = AI_ABOUT.slice(0, k); n.textContent = `${k} / 300`; if (k < AI_ABOUT.length) setTimeout(step, 18); else { S.ob.about = AI_ABOUT; S.ob.aiBusy = false; render(false); toastFor('AI Mitra wrote this from your GST and catalogue'); } }; step(); },
  'ob-hideaddr': (el) => { S.ob.hideAddr = !S.ob.hideAddr; app.querySelectorAll('.dh-addr-line').forEach((x) => x.classList.toggle('is-hidden', S.ob.hideAddr)); el.querySelector('span').textContent = S.ob.hideAddr ? 'Show addresses' : 'Hide addresses'; },
  'ob-place': (el) => { const i = +el.dataset.i; S.ob.places[i] = el.checked; const row = el.closest('.dh-place'); row.classList.toggle('is-off', !el.checked); row.querySelector('.dh-place__i').classList.toggle('is-on', el.checked); },
  'ob-flag': (el) => { S.ob[el.dataset.i] = el.checked; },
  'ob-upload': () => { S.ob.upload = 1; render(false); },
  'ob-reupload': () => { S.ob.upload = 1; go('ob-products', { replace: true }); },
  'ob-add': () => { S.ap = apNew(); openSheet('addProduct'); },
  'add-save': (el) => { const a = S.ap; const name = a.name.trim(); if (S.route === 'mybiz') { busy(el, 600, () => { const unit = a.unit; S.mycat.unshift({ name, sub: a.det.trim() || typeOf(a.hsn), img: a.photos[0] ?? null, hsn: a.hsn, moq: `${digits(+a.moq)} ${unit}` });
      S.mbHidden = new Set([...S.mbHidden].map((i) => i + 1)); if (!a.photos.length) S.mbHidden.add(0); S.mbNew = 0; S.mbF = MBF0(); S.ap = null; S.pvTab = 'work'; S.pvTabFor = 'me';
      closeSheet(() => toastFor(a.photos.length ? `${name} added to your catalogue` : `${name} added. Add a photo to show it to buyers`)); }); return; }
    busy(el, 600, () => { S.ob.manual = name; S.ob.added = Math.max(S.ob.added, 28) + 1; S.sheet = null; if (S.route !== 'ob-catalogue') go('ob-catalogue', { replace: S.route === 'ob-products' }); else render(false); toastFor(`${name} added`); }); },
  'ob-fix': (el, e) => { e.preventDefault(); const i = +el.dataset.i; S.ob.fixed.has(i) ? S.ob.fixed.delete(i) : S.ob.fixed.add(i); render(false); app.querySelector(`[data-row="n${i}"]`)?.classList.add('is-flash'); bumpAdd(); },
  'ob-check': (el) => { const i = +el.dataset.i; el.checked ? S.ob.unchecked.delete(i) : S.ob.unchecked.add(i); render(false); bumpAdd(); },
  'ob-selall': () => { S.ob.unchecked.clear(); render(false); bumpAdd(); },
  'ob-more': () => { S.ob.more = !S.ob.more; render(false); },
  'ob-addall': (el) => busy(el, 900, () => { S.ob.added = reviewChecked(); go('ob-catalogue', { replace: true }); toastFor(`${S.ob.added} products added to your catalogue`); }),
  'ob-to-review': () => go('ob-review'),
  'ob-cattab': (el) => { S.ob.catTab = el.dataset.id; render(false); },
  'ob-group': (el) => { const g = el.dataset.id; S.ob.open.has(g) ? S.ob.open.delete(g) : S.ob.open.add(g); const acc = el.closest('.dh-acc'); acc.classList.toggle('is-open'); el.setAttribute('aria-expanded', String(acc.classList.contains('is-open'))); },
  'ob-buy-add': (el) => { const t = el.dataset.id; const on = !S.ob.buys.has(t); on ? S.ob.buys.add(t) : S.ob.buys.delete(t); if (on && S.ob.buyQ) S.ob.buyQ = ''; render(false); if (on) app.querySelector(`.dh-picked [data-id="${CSS.escape(t)}"]`)?.classList.add('is-pop'); },
  'ob-svc-add': (el) => { const t = el.dataset.id; const on = !S.ob.svcs.has(t); on ? S.ob.svcs.add(t) : S.ob.svcs.delete(t); render(false); if (on) app.querySelector(`.dh-picked [data-id="${CSS.escape(t)}"]`)?.classList.add('is-pop'); },
  'buy-clear': () => { S.ob.buyQ = ''; render(false); },
  'ob-cert': (el) => busy(el, 900, () => { S.ob.certs += 1; render(false); }),
  'ob-golive': (el) => busy(el, 1100, () => { S.live = true; S.homeEntered = true; stack.length = 0; S.route = 'home'; S.sheet = 'liveDone'; move('back', render); }),
  'live-mine': () => closeSheet(() => go('mybiz')),
};
function bumpAdd() { const b = app.querySelector('[data-addn] span'); if (!b) return; const from = +(b.textContent.match(/\d+/) || [0])[0]; tween(b, from, reviewChecked(), (v) => `Add ${Math.round(v)} products`, 360); }
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el || !app.contains(el)) return;
  if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;
  if (el.tagName === 'INPUT' && el.type !== 'checkbox' && el.type !== 'radio') return;
  const fn = ACT[el.dataset.act]; if (fn) fn(el, e);
});
app.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="link"], [role="button"]:not(button)')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Enter' && e.target.matches('[data-input="q"]')) { S.q = e.target.value.trim() || 'cotton'; S.results = 'loading'; go('results', { replace: true }); }
  if (e.key === 'Enter' && e.target.matches('[data-input="compose"]')) sendText();
  if (e.key === 'Escape' && S.sheet) closeSheet();
});
// HSN is checked when you leave the field, not while you type
app.addEventListener('focusout', (e) => { if (!e.target.matches?.('[data-input="ap-hsn"]') || !S.ap) return; const n = S.ap.hsn.length; const h = app.querySelector('[data-aphsn]'); if (n && ![4, 6, 8].includes(n)) { h?.classList.add('is-error'); const hh = h?.querySelector('[data-help]'); if (hh) hh.textContent = 'HSN codes have 4, 6 or 8 digits'; } });
app.addEventListener('input', (e) => {
  const k = e.target.dataset.input; if (!k) return; const v = e.target.value;
  if (k === 'q') { S.q = v; refreshSugg(); }
  if (k === 'net') { S.netQ = v; app.querySelector('[data-netlist]').innerHTML = networkList(); }
  if (k === 'msg') { S.msgQ = v; app.querySelector('[data-threads]').innerHTML = threadRows(); }
  if (k === 'about') { S.ob.about = v; const n = app.querySelector('[data-about-n]'); if (n) n.textContent = `${v.length} / 300`; }
  if (k === 'edit-about') { const n = app.querySelector('[data-edit-n]'); if (n) n.textContent = `${v.length} / 300`; S.editDirty = true; const b = app.querySelector('[data-save]'); if (b) b.disabled = false; }
  if (k === 'buy') { S.ob.buyQ = v; app.querySelector('[data-buyres]').innerHTML = buyResults(); }
  if (k === 'cat-ob') { S.ob.catQ = v; app.querySelector('[data-catlist]').innerHTML = catGroups(); }
  if (k === 'compose') { const s = app.querySelector('.dh-send'); if (s) { const ready = !!v.trim(); if (ready !== !s.disabled) { s.disabled = !ready; s.classList.toggle('is-ready', ready); } } }
  if (k.startsWith('ap-') && S.ap) { const f = k.slice(3); const val = f === 'hsn' || f === 'moq' ? v.replace(/\D/g, '') : v; if (val !== v) e.target.value = val; S.ap[f] = val; const sv = app.querySelector('[data-apsave]'); if (sv) sv.disabled = !apOk(S.ap);
    if (f === 'hsn') { const h = app.querySelector('[data-aphsn]'); h?.classList.remove('is-error'); const hh = h?.querySelector('[data-help]'); if (hh) hh.textContent = [4, 6, 8].includes(val.length) ? typeOf(val) : '4, 6 or 8 digits, as on your invoices'; } }
  if ((k === 'cd-no' || k === 'cd-valid') && S.cd) { S.cd[k === 'cd-no' ? 'no' : 'valid'] = v; const sv = app.querySelector('[data-act="cd-save"]'); if (sv) sv.disabled = !(S.cd.type && S.cd.no.trim() && S.cd.file); }
  if (k === 'enq-qty') { S.enq.qty = v.replace(/\D/g, ''); liveField('enq'); }
  if (k === 'q-qty' || k === 'q-rate') { S.quote[k === 'q-qty' ? 'qty' : 'rate'] = v.replace(k === 'q-qty' ? /\D/g : /[^\d.]/g, ''); liveField('quote'); }
});
// Quantity and rate update in place (focus stays in the field): helper line, error state and totals.
function liveField(which) {
  const isQ = which === 'quote'; const st = isQ ? S.quote : S.enq; const p = st.product != null ? (isQ ? MINE : catOf(B[S.profile] || B.sundar))[st.product] : null; const q = +st.qty || 0;
  const field = app.querySelector(`[data-qfield="${isQ ? 'q-qty' : 'enq-qty'}"]`);
  const err = p && q > 0 && q < p.moq; const was = field?.classList.contains('is-error');
  if (field) { field.classList.toggle('is-error', !!err); field.querySelector('.dh-field').classList.toggle('is-error', !!err); if (err && !was && !reduced) { field.classList.remove('is-shake'); void field.offsetWidth; field.classList.add('is-shake'); } }
  const help = field?.querySelector('[data-help]'); if (help) help.textContent = qtyHelp(p, q, isQ);
  const send = app.querySelector('[data-send]');
  if (isQ) { const m = qMath(); const ok = p && q >= p.moq && m.r > 0 && st.gst; if (send) send.disabled = !ok;
    const labels = app.querySelectorAll('[data-sum] > div > span'); if (labels.length) { labels[0].textContent = ok ? 'Subtotal · 1 product' : 'Subtotal (1 product)'; labels[1].textContent = ok ? 'IGST 5% · interstate' : 'IGST (5%)'; }
    for (const key of ['sub', 'gst', 'total']) { const el = app.querySelector(`[data-s="${key}"]`); if (!el) continue; const to = ok ? m[key] : 0; const from = +(el.dataset.v || 0); el.dataset.v = to; if (key === 'total') el.classList.toggle('is-fig', !!ok); if (!to) el.textContent = '—'; else tween(el, from, to, inr, 380); } }
  else if (send) send.disabled = !(p && q >= p.moq);
}
function refreshSugg() { const box = app.querySelector('[data-sugg]'); if (box) box.innerHTML = suggBody(); const lab = app.querySelector('.dh-appbar .dh-field'); const x = lab?.querySelector('.dh-field__x'); if (x && !S.q) x.remove(); }

/* ---------------- Presenter jumps ---------------- */
const PRESETS = {
  home: () => ({}), search: () => ({ route: 'search', q: 'cotton' }), results: () => ({ route: 'results', q: 'cotton' }), filters: () => ({ route: 'filters' }),
  'ob-intro': () => ({ sheet: 'intro' }), 'ob-details': () => ({ route: 'ob-details' }), 'ob-preview': () => ({ route: 'ob-details', sheet: 'preview' }),
  'ob-locations': () => ({ route: 'ob-locations' }), 'ob-exit': () => ({ route: 'ob-locations', sheet: 'exit' }),
  'ob-products': () => ({ route: 'ob-products' }), 'ob-add': () => ({ route: 'ob-products', sheet: 'addProduct' }),
  'ob-review': () => ({ route: 'ob-review' }), 'ob-catalogue': () => ({ route: 'ob-catalogue' }),
  'ob-buy': () => ({ route: 'ob-buy' }), 'ob-buy-search': () => ({ route: 'ob-buy', buyQ: 'yarn' }),
  'ob-live': () => ({ live: true, sheet: 'liveDone' }),
  profile: () => ({ route: 'profile', profile: 'sundar' }), 'profile-about': () => ({ route: 'profile', profile: 'sundar', pvTab: 'about', pvTabFor: 'sundar' }), 'profile-private': () => ({ route: 'profile', profile: 'ambica' }), 'profile-nocat': () => ({ route: 'profile', profile: 'navrang' }), 'home-notify': () => ({ route: 'home', notify: true }), service: () => ({ route: 'profile', profile: 'patel' }), 'service-more': () => ({ route: 'profile', profile: 'patel', sheet: 'more' }),
  connected: () => ({ route: 'profile', profile: 'sundar', conn: true }), 'product-sheet': () => ({ route: 'profile', profile: 'sundar', conn: true, sheet: 'product' }),
  enquiry: () => ({ route: 'profile', profile: 'sundar', conn: true, sheet: 'enquiry' }), 'enquiry-pick': () => ({ route: 'profile', profile: 'sundar', conn: true, sheet: 'enquiry', enq: { product: null, qty: '', pick: true } }),
  'enquiry-ready': () => ({ route: 'profile', profile: 'sundar', conn: true, sheet: 'enquiry', enq: { product: 0, qty: '100', pick: false } }),
  quote: () => ({ route: 'chat', sheet: 'quote' }), 'quote-pick': () => ({ route: 'chat', sheet: 'quote', quote: { product: null, qty: '', rate: '', gst: '', pick: true } }),
  'quote-error': () => ({ route: 'chat', sheet: 'quote', quote: { product: 0, qty: '100', rate: '40', gst: '5%', pick: false } }),
  'quote-ready': () => ({ route: 'chat', sheet: 'quote', quote: { product: 0, qty: '1000', rate: '40', gst: '5%', pick: false } }),
  'quote-sent': () => ({ route: 'chat', sent: true }),
  network: () => ({ route: 'network' }), requests: () => ({ route: 'requests' }), messages: () => ({ route: 'messages' }), chat: () => ({ route: 'chat' }), 'chat-more': () => ({ route: 'chat', sheet: 'chatMore' }), contact: () => ({ route: 'chat', sheet: 'contact' }),
  mybiz: () => ({ route: 'mybiz' }), 'mybiz-grid': () => ({ route: 'mybiz', mbView: 'grid' }), 'mybiz-about': () => ({ route: 'mybiz', pvTab: 'about', pvTabFor: 'me' }), 'mybiz-filter': () => ({ route: 'mybiz', sheet: 'mbFilter' }), 'mybiz-add': () => ({ route: 'mybiz', sheet: 'addProduct' }), 'mybiz-cert': () => ({ route: 'mybiz', pvTab: 'about', pvTabFor: 'me', sheet: 'addCert' }), 'mybiz-more': () => ({ route: 'mybiz', sheet: 'mbMore' }), edit: () => ({ route: 'edit' }), privacy: () => ({ route: 'privacy' }),
};
let booted = false; // the first fromHash is the page you arrived on; later ones are presenter jumps
function fromHash() {
  const id = location.hash.slice(1) || 'home'; const p = PRESETS[id]; if (!p) return;
  if (booted) away(); booted = true; depth = 0;
  const keepSaved = S.saved; S = fresh(); S.saved = keepSaved; S.homeEntered = id !== 'home' && id !== 'home-notify';
  const o = p(); stack.length = 0;
  if (o.route && o.route !== 'home') stack.push(o.route === 'chat' ? 'messages' : 'home');
  S.route = o.route || 'home'; S.sheet = o.sheet || null;
  if (o.profile) S.profile = o.profile; if (o.pvTab) { S.pvTab = o.pvTab; S.pvTabFor = o.pvTabFor; } if (o.conn) S.conn.add(S.profile); if (o.buyQ) S.ob.buyQ = o.buyQ;
  if (o.enq) S.enq = o.enq; if (o.quote) S.quote = o.quote; if (o.q != null) S.q = o.q; if (o.live) S.live = true; if (o.notify) S.notify = true; if (o.mbView) S.mbView = o.mbView;
  if (o.sent) S.msgs.aarav = [{ q: { product: 0, qty: 1000, rate: 40, gst: '5%' }, at: 'Just now' }];
  prevRoute = null; render();
}
function currentJump() {
  const r = S.route; const sh = S.sheet;
  if (r === 'home') return sh === 'intro' ? 'ob-intro' : sh === 'liveDone' ? 'ob-live' : S.notify ? 'home-notify' : 'home';
  if (r === 'ob-details') return sh === 'preview' ? 'ob-preview' : 'ob-details';
  if (r === 'ob-locations') return sh === 'exit' ? 'ob-exit' : 'ob-locations';
  if (r === 'ob-products') return sh === 'addProduct' ? 'ob-add' : 'ob-products';
  if (r === 'ob-buy') return S.ob.buyQ ? 'ob-buy-search' : 'ob-buy';
  if (r === 'profile') { if (B[S.profile]?.kind === 'service') return sh === 'more' ? 'service-more' : 'service'; if (sh === 'enquiry') { const ep = S.enq.product != null ? catOf(B[S.profile] || B.sundar)[S.enq.product] : null; return S.enq.pick ? 'enquiry-pick' : ep && +S.enq.qty >= ep.moq ? 'enquiry-ready' : 'enquiry'; } if (sh === 'product') return 'product-sheet'; if (S.conn.has(S.profile)) return 'connected'; return S.profile === 'ambica' ? 'profile-private' : S.profile === 'navrang' ? 'profile-nocat' : S.pvTabFor === 'sundar' && S.pvTab === 'about' ? 'profile-about' : 'profile'; }
  if (r === 'chat') { if (sh === 'contact') return 'contact'; if (sh === 'chatMore') return 'chat-more'; if (sh === 'quote') { const p = S.quote.product; const q = +S.quote.qty; return S.quote.pick ? 'quote-pick' : p != null && q && q < MINE[p].moq ? 'quote-error' : p != null && q >= MINE[p].moq && +S.quote.rate ? 'quote-ready' : 'quote'; } return (S.msgs.aarav || []).some((m) => m.q) ? 'quote-sent' : 'chat'; }
  if (r === 'mybiz') return sh === 'mbMore' ? 'mybiz-more' : sh === 'mbFilter' ? 'mybiz-filter' : sh === 'addProduct' ? 'mybiz-add' : sh === 'addCert' ? 'mybiz-cert' : S.pvTabFor === 'me' && S.pvTab === 'about' ? 'mybiz-about' : S.mbView === 'grid' ? 'mybiz-grid' : 'mybiz';
  return r;
}
function markJump(cur) { document.querySelectorAll('[data-jump]').forEach((a) => { if (a.dataset.jump === cur) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); }); document.querySelector('.pres')?.sync?.(); }
window.addEventListener('hashchange', () => { if (location.hash.slice(1) !== currentJump()) fromHash(); });
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-jump]'); if (!a || location.hash.slice(1) !== a.dataset.jump) return; e.preventDefault(); fromHash(); });
document.querySelector('[data-reset]')?.addEventListener('click', () => { location.hash = '#home'; location.reload(); });

/* Presenter panel: the Finance Hub pattern (sections open one at a time, the current step's opens itself; Shift+P hides it). */
(function presPanel() {
  const pres = document.querySelector('.pres'); const stage = document.querySelector('.stage'); if (!pres || !stage) return;
  const KEY = 'opl-pres-hidden';
  const head = pres.querySelector('.pres__head'); const title = head.querySelector('.pres__title');
  const top = document.createElement('div'); top.className = 'pres__top'; title.replaceWith(top); top.append(title);
  const tools = document.createElement('div'); tools.className = 'pres__tools'; top.append(tools);
  const reset = pres.querySelector('[data-reset]');
  if (reset) { reset.className = 'iconbtn iconbtn--ghost iconbtn--sm'; reset.innerHTML = icon('refresh', 16); reset.setAttribute('aria-label', 'Reset prototype'); reset.title = 'Reset prototype'; tools.append(reset); }
  tools.insertAdjacentHTML('beforeend', ui.iconButton({ name: 'sidebar-minimalistic', label: 'Hide steps (Shift+P)', size: 'sm', attrs: { 'data-pres': 'hide' } }));
  const steps = document.createElement('div'); steps.className = 'pres__steps';
  [...pres.children].forEach((n) => { if (n !== head) steps.append(n); }); pres.append(steps);
  steps.querySelectorAll(':scope > .pres__group').forEach((g, k) => {
    const label = g.querySelector(':scope > .pres__label'); const rows = [...g.children].filter((n) => n !== label);
    const n = g.querySelectorAll('[data-jump]').length; const id = `pres-sec-${k}`;
    const body = document.createElement('div'); body.className = 'pres__items'; body.id = id; rows.forEach((r) => body.append(r));
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pres__sec'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', id);
    b.innerHTML = `<span>${label?.textContent || ''}</span>${n ? `<span class="pres__count">${n}</span>` : ''}${icon('alt-arrow-down', 16)}`; label?.remove(); g.append(b, body);
  });
  const open = (g) => steps.querySelectorAll('.pres__sec').forEach((b) => b.setAttribute('aria-expanded', String(b.parentElement === g)));
  steps.addEventListener('click', (e) => { const b = e.target.closest('.pres__sec'); if (!b) return; const was = b.getAttribute('aria-expanded') === 'true'; steps.querySelectorAll('.pres__sec').forEach((x) => x.setAttribute('aria-expanded', 'false')); b.setAttribute('aria-expanded', String(!was)); });
  let curGroup = null;
  pres.sync = () => { const cur = steps.querySelector('[aria-current="step"]'); const g = cur?.closest('.pres__group'); if (g && g !== curGroup) { curGroup = g; open(g); cur.scrollIntoView({ block: 'nearest' }); } };
  stage.insertAdjacentHTML('afterbegin', `<button type="button" class="pres-show" data-pres="show" aria-label="Show steps (Shift+P)" title="Show steps (Shift+P)">${icon('sidebar-minimalistic', 20)}</button>`);
  const set = (hide, save = true) => { document.documentElement.toggleAttribute('data-pres-hidden', hide); if (save) { try { localStorage.setItem(KEY, hide ? '1' : '0'); } catch (_) { /* private mode */ } } };
  let saved = false; try { saved = localStorage.getItem(KEY) === '1'; } catch (_) { /* private mode */ }
  set(saved, false);
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-pres]'); if (b) set(b.dataset.pres === 'hide'); });
  document.addEventListener('keydown', (e) => { if (e.shiftKey && e.key === 'P' && !e.target.closest?.('input, textarea, [contenteditable]')) set(!document.documentElement.hasAttribute('data-pres-hidden')); });
})();

if (location.hash && PRESETS[location.hash.slice(1)]) fromHash(); else render();
