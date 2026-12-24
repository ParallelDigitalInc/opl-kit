// Ratan Fabrics' books, in ₹ Lakh: one set of figures for Know your business and Dashboard, so the two can't disagree.
// Type a figure here once; every total, change and ratio on screen is worked out from it.

/* ---------------- Books (₹ Lakh) ---------------- */
// Statements as the return reports them. Everything else (profit lines, totals, ratios) is derived.
export const BOOKS = {
  '2025-26': { filed: '28 Oct 2026', rev: 418.0, mat: 296.8, mfg: 41.8, emp: 24.6, adm: 13.3, dep: 9.8, int: 9.4, tax: 5.6,
    cash: 5.2, debtors: 65.3, stock: 63.1, oca: 8.0, fa: 96.4, cred: 36.2, ocl: 12.4, stb: 49.0, ltb: 12.4, nw: 128.0 },
  '2024-25': { filed: '30 Oct 2025', rev: 373.2, mat: 259.6, mfg: 35.2, emp: 22.4, adm: 17.6, dep: 8.6, int: 4.8, tax: 6.3,
    cash: 7.4, debtors: 49.1, stock: 50.1, oca: 6.5, fa: 88.1, cred: 33.1, ocl: 10.8, stb: 30.0, ltb: 15.3, nw: 112.0 },
  '2023-24': { filed: '29 Oct 2024', rev: 341.5, mat: 240.4, mfg: 32.8, emp: 21.0, adm: 17.2, dep: 7.9, int: 7.6, tax: 3.7,
    cash: 8.1, debtors: 43.0, stock: 44.9, oca: 5.8, fa: 76.2, cred: 29.9, ocl: 9.6, stb: 26.0, ltb: 18.5, nw: 94.0 },
};
export const YEARS = Object.keys(BOOKS); // newest first
export const prevOf = (fy) => YEARS[YEARS.indexOf(fy) + 1] || null;
export const short = (fy) => `FY ${fy.slice(2)}`; // 2025-26 -> FY 25-26
export const full = (fy) => `FY ${fy}`;
export function book(fy) {
  const b = BOOKS[fy]; const cogs = b.mat + b.mfg; const gp = b.rev - cogs; const ebitda = gp - b.emp - b.adm; const ebit = ebitda - b.dep;
  const pbt = ebit - b.int; const pat = pbt - b.tax; const ca = b.cash + b.debtors + b.stock + b.oca; const cl = b.cred + b.ocl + b.stb; const debt = b.stb + b.ltb;
  return { ...b, cogs, gp, ebitda, ebit, pbt, pat, ca, cl, debt, ta: ca + b.fa,
    r: { gm: (gp / b.rev) * 100, om: (ebitda / b.rev) * 100, nm: (pat / b.rev) * 100, roe: (pat / b.nw) * 100, roa: (pat / (ca + b.fa)) * 100, roce: (ebit / (b.nw + debt)) * 100,
      inv: (b.stock / cogs) * 365, deb: (b.debtors / b.rev) * 365, cre: (b.cred / cogs) * 365, ccc: (b.stock / cogs) * 365 + (b.debtors / b.rev) * 365 - (b.cred / cogs) * 365,
      fat: (b.fa / b.rev) * 365, tat: ((ca + b.fa) / b.rev) * 365, eqd: (b.nw / b.rev) * 365,
      cr: ca / cl, qr: (ca - b.stock) / cl, cash: b.cash / cl, de: debt / b.nw, ic: ebit / b.int } };
}

/* Money, as the rest of the prototype writes it */
export const lakh = (n, d = 1) => `₹${n.toFixed(d)} Lakh`;
export const crore = (n) => `₹${(n / 100).toFixed(2)} Crore`;
export const money = (n) => (n >= 100 ? crore(n) : lakh(n));
export const moneyShort = (n) => (n >= 100 ? `₹${(n / 100).toFixed(2)} Cr` : `₹${n.toFixed(1)} L`); // chart labels only: L and Cr where a whole word has no room (Shreya, 20 Dec)
export const pct = (a, b) => ((a - b) / Math.abs(b)) * 100;

/* ---------------- GST returns and bank statements ---------------- */
export const GBASE = [33.0, 34.2, 35.6, 36.1, 36.8, 37.5, 38.0, 35.4, 33.2, 36.0, 34.8, 27.4]; // FY 2025-26, all GSTINs, ₹ Lakh
export const BUYERS = [['Mehta Garments', 21], ['Shree Krishna Apparel', 11], ['Navkar Fashions', 9], ['Patel Creations', 7], ['Jaipur Prints', 6], ['Kapoor Exports', 5], ['Surat Saree House', 4], ['Ambica Textiles', 4], ['Sai Uniforms', 3]];
export const BAL = [5.4, 6.0, 5.8, 6.6, 6.9, 5.9]; // month-end balance, Jun to Nov, ₹ Lakh
export const CHQ = { got: [18, 20, 19, 21, 22, 18], bounced: [0, 0, 0, 0, 0, 2] }; // cheques the business wrote (Shreya, 24 Dec: its own cheques bounced, not buyers')
// Input tax credit, FY 2025-26, all GSTINs. Half of what is unclaimed can still be claimed; the rest is blocked or too late
export const CREDIT = { avail: 18.5, claimed: 15.3, uncl: 3.2, open: 1.6, rev: 1.8 };

/* ---------------- Loans the business already has (in ₹, not Lakh) ---------------- */
// My loans, the Finance Hub overview and Dashboard all read this list. No lender or account number here: loans go by type.
export const LOANS = [
  { id: 'tl', name: 'Term loan', owed: 36.5e5, emi: 65171, day: 12, paid: 9, of: 84, c: 'navy' },
  { id: 'wc', name: 'Working capital term loan', owed: 13.72e5, emi: 49843, day: 5, paid: 3, of: 36, c: 'blue' },
  { id: 'cc', name: 'Cash credit', owed: 13.5e5, limit: 25e5, c: 'teal' },
  { id: 'card', name: 'Business credit card', owed: 1.2e5, limit: 5e5, day: 20, c: 'sky' },
];
// The credit report behind BMR insights (24 Dec): EMIs paid on time, years of credit, and loan enquiries in the last 2 years
// (the period was set on 24 Dec; Finance Hub's 2 enquiries are the last 90 days)
export const REPORT = { onTime: 100, years: 4, enquiries: 13, on: '1 December 2026' };
export const TODAY_D = 12; // 12 Dec 2026, the prototype's today (as Overview's "Due today")
export const dueOn = (day) => (day === TODAY_D ? 'Today' : day > TODAY_D ? `${day} Dec` : `${day} Jan`);
