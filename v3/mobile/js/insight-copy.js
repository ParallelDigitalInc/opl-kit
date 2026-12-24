// What AI Mitra says when an insight is clicked: the figures behind it as a small table, what they mean and what to do next. All
// worked out from js/books.js and the figures the page passes in, so it always agrees with the insight and the page.
// Each returns { title, icon, think, done, txt, table: { cols, rows, foot }, next, fu }.
import { book, prevOf, full, short, lakh, money, BUYERS, CREDIT, GBASE, unclOf, claimBy } from './books.js';

const sum = (a) => a.reduce((m, v) => m + v, 0);
const rs = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const list = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const and = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

export function sales({ fy, total, was: before, when }) { // total: the sales on screen, ₹ Lakh. A period sends its own months (when) and what the same months were last year (was)
  const B = book(fy); const P = book(prevOf(fy)); const was = before ?? total * (P.rev / B.rev); const top = BUYERS.slice(0, 5); const share = sum(top.map((b) => b[1]));
  return { title: 'GST returns', icon: 'money-bag-rupee', think: 'Adding up your sales by buyer', done: 'Read your GST returns',
    txt: `You sold <b>${money(total)}</b> ${when ? `from ${when}, ${total >= was ? 'up' : 'down'} <b>${money(Math.abs(total - was))}</b> on the same months last year` : `in ${full(fy)}, up <b>${money(total - was)}</b> on the year before`}. But <b>${money(total * share / 100)}</b> of it came from just 5 of your 43 buyers.`,
    table: { cols: ['Buyer', 'Share', 'Sales'], rows: top.map(([n, p]) => [n, `${p}%`, money(total * p / 100)]), foot: ['Top 5 buyers', `${share}%`, money(total * share / 100)] },
    next: `If ${top[0][0]} buys less next year, you feel it straight away. Two things help:${list(['Agree a yearly order plan with your 5 big buyers', 'Offer more of your range to your smaller buyers'])}`,
    fu: ['How can I grow my sales?', 'How much of my money is with buyers?'] };
}

const CQ = [['Apr to Jun', 3.4, 0.6], ['Jul to Sep', 3.9, 1.0], ['Oct to Dec', 3.6, 0.5], ['Jan to Mar', 4.4, 1.1]]; // the GST page's quarters
export function credit({ fy, k = 1, uk = unclOf(fy) / CREDIT.uncl, when, rows, of }) { // k: the share of the books on screen, as the GST page scales them; uk: the same for what's unclaimed. A period sends its own rows and totals
  const [avail, claimed, uncl, open, late] = of || [CREDIT.avail * k + CREDIT.uncl * (uk - k), CREDIT.claimed * k, CREDIT.uncl * uk, 0, CREDIT.late * uk]; const by = rows || CQ.map(([q, c, u]) => [q, c * k, u * uk]); const months = rows && !/^Q/.test(rows[0][0]);
  return { title: 'Input tax credit', icon: 'wallet-money', think: `Checking your GST credit by ${months ? 'month' : 'quarter'}`, done: 'Read your GST returns',
    txt: `You had <b>${lakh(avail)}</b> of GST credit ${when ? `from ${when}` : `in ${full(fy)}`} and claimed <b>${lakh(claimed)}</b>. That leaves <b>${lakh(uncl)}</b> unclaimed.`,
    table: { cols: [months ? 'Month' : 'Quarter', 'Claimed', 'Unclaimed'], rows: by.map(([q, c, u]) => [q, lakh(c), lakh(u)]), foot: [when ? 'Total' : 'Full year', lakh(claimed), lakh(uncl)] },
    next: `${open ? '' : 'None of this can be claimed now:'}${list([...(open ? [`<b>${lakh(open)}</b> can still be claimed until ${claimBy('2026-27')}. Ask your CA to add it to your next GSTR-3B`] : []), ...(late ? [`<b>${lakh(late)}</b> wasn’t claimed by ${claimBy(open ? '2025-26' : fy)}, the deadline`] : []), `<b>${lakh(uncl - open - late)}</b> is blocked. GST gives no credit on things like vehicles, food and staff welfare`])}${open ? '' : 'To avoid this next time, ask your CA to match your GSTR-2B with your purchase bills every month.'}`,
    fu: ['How can I claim my tax credit?'] };
}

export function filing({ fy, n, late, fees, diff, name, when }) { // late: [{ st, m, late, fee }], diff: [[month, rupees]], name: month -> its full name
  if (!n) return { title: 'GST compliance', icon: 'shield-check', think: 'Checking your returns', done: 'Checked your returns', txt: 'No return is due in this period yet, so there’s no score to show.', next: 'A quarterly GSTIN files once the quarter ends. Your October to December return is due by <b>22 January 2027</b>.', fu: ['Why do late GST returns pull my rank down?'] };
  const d = sum(diff.map((x) => x[1])); const gap = d ? `Your GSTR-3B also shows more sales than your GSTR-1: ${and(diff.map(([m, v]) => `<b>${rs(v)}</b> in ${name(m)}`))}. Ask your CA which return is right and correct the other.` : 'Your GSTR-1 and GSTR-3B show the same sales, so there’s nothing to correct.';
  return { title: 'GST compliance', icon: 'shield-check', think: `Checking ${plural(n, 'return')} against their due dates`, done: `Checked ${plural(n, 'return')}`,
    txt: late.length ? `You filed ${plural(n - late.length, 'return')} on time and <b>${late.length} late</b> ${when ? `from ${when}` : `in ${full(fy)}`}. ${late.length === 1 && when ? 'It' : 'The late ones'} cost you <b>${rs(fees)}</b> in fees.` : `You filed all ${plural(n, 'return')} on time ${when ? `from ${when}` : `in ${full(fy)}`}, so you paid no late fees.`,
    table: late.length ? { cols: ['Return', 'Late by', 'Late fee'], rows: late.map((f) => [`${f.st}<small>${name(f.m)}</small>`, plural(f.late, 'day'), rs(f.fee)]), foot: ['Total', '', rs(fees)] } : null,
    next: gap, fu: ['Why do late GST returns pull my rank down?'] };
}

const COSTS = [['mat', 'Materials'], ['mfg', 'Manufacturing expenses'], ['emp', 'Salaries and wages'], ['adm', 'Admin and selling expenses'], ['dep', 'Depreciation'], ['int', 'Loan interest']];
export function profit({ fy, latest }) {
  const B = book(fy); const y = prevOf(fy); const P = y && book(y); const base = { title: 'Income tax returns', icon: 'bill', done: `Read your ITR for ${full(fy)}` };
  if (!P) return { ...base, think: 'Reading your profit and loss', txt: `In ${full(fy)} your revenue was <b>${money(B.rev)}</b> and your net profit was <b>${lakh(B.pat)}</b>, or ${B.r.nm.toFixed(1)}% of revenue.`,
    next: 'It’s your oldest return here, so there’s no year before it to compare with. Choose a newer year to see what changed.', fu: ['How is my business doing?'] };
  const dr = B.rev - P.rev; const dp = B.pat - P.pat; const up = COSTS.map(([k, l]) => [l, P[k], B[k]]).sort((a, b) => (b[2] - b[1]) - (a[2] - a[1])).slice(0, 3);
  const say = (v) => `${v >= 0 ? 'rose' : 'fell'} by <b>${lakh(Math.abs(v))}</b>`;
  return { ...base, think: `Comparing ${short(fy)} with ${short(y)}`,
    txt: `Your revenue ${say(dr)}, and your expenses and tax ${say(dr - dp)}. That’s why your net profit ${say(dp)}.`,
    table: { cols: ['', short(y), short(fy)], rows: [['Revenue', money(P.rev), money(B.rev)], ...up.map(([l, a, b]) => [l, money(a), money(b)])], foot: ['Net profit', lakh(P.pat), lakh(B.pat)] },
    next: dp < 0 ? `These three costs grew the most. To bring profit back up:${list(['Agree prices with your main suppliers for the year', 'Bring cash credit use under 30% to cut interest', 'Get a second quote for power and job work'])}`
      : `These three costs grew the most. Your net profit margin was ${B.r.nm.toFixed(1)}%, against ${P.r.nm.toFixed(1)}% the year before.`,
    fu: latest ? ['How can I reduce my costs?', 'How can I improve my margins?'] : ['How is my business doing?'] };
}

export function bank({ months, inn, out, bounced = 0, period, part = false }) {
  const i = sum(inn); const o = sum(out); const best = inn.map((v, k) => [v - out[k], months[k]]).sort((a, b) => b[0] - a[0]);
  return { title: 'Bank statements', icon: 'buildings', think: 'Adding up your money in and out', done: 'Read your bank statements',
    txt: `From ${period}, <b>${money(i)}</b> came in and <b>${money(o)}</b> went out. ${i >= o ? `Your net cash flow was <b>${lakh(i - o)}</b>` : `You spent <b>${lakh(o - i)}</b> more than you received`}, and ${best[0][1]} was your best month.${part ? ' November doesn’t have your Bank of Baroda account yet.' : ''}`,
    table: { cols: ['Month', 'Money in', 'Money out'], rows: months.map((m, k) => [m, lakh(inn[k]), lakh(out[k])]), foot: ['Total', money(i), money(o)] },
    next: bounced ? `<b>${bounced} of your own cheques bounced</b> in November, because your SBI account ••4821 didn’t have enough money that day. Keep the amount in the account until each cheque clears.` : 'None of your cheques bounced in this time. Lenders like to see that.',
    fu: bounced ? ['How can I avoid bounces?', 'Why is my balance down?'] : ['Why is my balance down?'] };
}

export function balance({ avg, was, months, bal, part }) { // BMR insights: the average over the last six months, and the months it comes from
  return { title: 'Bank balance', icon: 'wallet-money', think: 'Comparing your balance with last year', done: 'Read your bank statements',
    txt: `You kept <b>${lakh(avg)}</b> in the bank on average, against <b>${lakh(was)}</b> in the same months last year. Lenders see a healthy balance as a sign that you can pay your EMIs on time.`,
    table: { cols: ['Month', '', 'Average balance'], rows: months.map((m, k) => [m, '', lakh(bal[k])]) },
    next: `${part ? 'November isn’t in the table because your Bank of Baroda statement is still to be added. ' : ''}To build your balance back up:${list(['Ask your buyers to pay a little sooner', 'Keep the money for EMIs and cheques in the account before they’re due'])}`,
    fu: ['Why is my balance down?', 'How can I avoid bounces?'] };
}

export function bounces({ n, wrote }) {
  return { title: 'Bank statements', icon: 'buildings', think: 'Checking the cheques you wrote', done: 'Read your bank statements',
    txt: `You wrote <b>${wrote} cheques</b> since June and <b>${n} bounced</b>, both in November. Your SBI account ••4821 didn’t have enough money on the days they came in.`,
    next: `If either one is still unpaid, send the money by bank transfer. Lenders look at bounced cheques, so it helps to:${list(['Keep the money in the account until the cheque clears', 'Date your cheques for after your buyers pay you'])}`,
    fu: ['Why is my balance down?', 'How much of my money is with buyers?'] };
}

export function rank({ n, late }) {
  return { title: 'Bharat MSME Rank', icon: 'round-graph', think: 'Checking the records lenders look at', done: 'Read your business records',
    txt: `Lenders look at how you repay, your cash flow and how regularly you file. You’re strong on the first two, so you’re at <b>BMR 1</b>.${late ? ' Late GST returns are the one weak spot.' : ''}`,
    table: { cols: ['What lenders check', '', 'You'], rows: [['EMIs paid on time', '', '24 of 24'], ['Months with positive cash flow', '', '6 of 6'], ['GST returns on time', '', `${n - late} of ${n}`]] },
    next: 'File your next GST returns by their due dates and nothing holds your rank back.', fu: ['How can I improve my BMR?', 'Why do late GST returns pull my rank down?'] };
}

/* The mobile Dashboard's three glance lines */
export function dip() {
  const avg = sum(GBASE) / 12;
  return { title: 'Sales', icon: 'money-bag-rupee', think: 'Comparing your sales by month', done: 'Read your GST returns',
    txt: `You sold <b>${lakh(GBASE[11])}</b> in March, your lowest month of FY 2025-26. An average month is <b>${lakh(avg)}</b>.`,
    table: { cols: ['Month', '', 'Sales'], rows: [['January', '', lakh(GBASE[9])], ['February', '', lakh(GBASE[10])], ['March', '', lakh(GBASE[11])]] },
    next: `Your EMIs and wages stay the same in a slow month, so it helps to:${list(['Collect January and February payments before March', 'Hold big purchases until April'])}`, fu: ['How much of my money is with buyers?', 'How can I grow my sales?'] };
}
export const paid = () => ({ title: 'Payments', icon: 'buildings', think: 'Checking your payments in November', done: 'Read your bank statements',
  txt: 'Your biggest payment in November was <b>₹18 Lakh</b> to Shah Yarns. They’re also your biggest supplier, at 24% of what you buy.',
  next: `When this much goes to one supplier, you can ask for better terms:${list(['A lower price for a yearly order', 'More days to pay, so your buyers pay you first'])}`, fu: ['How can I reduce my costs?', 'Why is my balance down?'] });
export const slower = () => ({ title: 'Bank balance', icon: 'wallet-money', think: 'Comparing your sales with your balance', like: 'Why is my balance down?' }); // AI Mitra already has this answer

// Bureau rank sheet: the move that lifts the rank most. pay, owed and limit as the sheet writes them
export const lift = ({ pay, owed, limit, from, to, rank: r }) => ({ title: 'Bureau rank', icon: 'round-graph', think: 'Checking your cash credit use', done: 'Read your bureau report',
  txt: `You’ve drawn <b>${owed}</b> of your ${limit} cash credit limit. That’s ${from}%, and lenders like to see it under ${to}%.`,
  table: { cols: ['Cash credit', '', ''], rows: [['Drawn now', `${from}%`, owed], ['Pay back', '', pay]], foot: ['After that', `${to}%`, ''] },
  next: `Pay <b>${pay}</b> back when your buyers pay you, even in parts. CIBIL updates your rank every month, and lower use is the quickest way to rank ${r}.`, fu: ['Can I lower my EMI?', 'How much of my money is with buyers?'] });
