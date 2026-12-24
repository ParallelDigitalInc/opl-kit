// The business's own facts, once, for the whole platform: Business profile (screens/business-profile) shows and edits them, and
// Discovery Hub (screens/discovery-desktop) reads and writes the same contacts and certificates (OPL, 23 Dec: align the two).
// Facts are onboarding's (screens/onboarding/app.js) and the books (js/books.js). What you change is kept for this tab.
import { book, YEARS, full, money } from './books.js';

const FY = YEARS[0];
// On the sky card; the main activity is under Industry and the state is beside the name
export const RECORDS = [['Organisation type', 'Private Limited'], ['Incorporated', '12 Mar 2016'], ['Enterprise size', 'Small'], [`Total revenue, ${full(FY)}`, money(book(FY).rev)]];
export const ADDRESSES = [['Ring Road, Surat', '12, Textile Market, Ring Road, Surat, Gujarat 395002', 'Udyam and GST'], ['Sachin GIDC, Surat', 'Plot 214, Sachin GIDC, Surat, Gujarat 394230', 'GST, Gujarat'], ['Bhiwandi, Thane', 'Gala 7, Kalher, Bhiwandi, Maharashtra 421302', 'GST, Maharashtra']];
export const maskPan = (p) => `${p.slice(0, 5)}••••${p.slice(-1)}`;
export const maskGstin = (g) => `${g.slice(0, 7)}••••${g.slice(11)}`;
export const IDS = [['Udyam registration number', 'UDYAM-GJ-22-0012345'], ['PAN', 'AABCR1234F', maskPan], ['CIN', 'U17110GJ2016PTC091234'], ['DIC registration number', 'DIC-GJ-SRT-2016-00892']];
export const GSTINS = [['Gujarat', '24AABCR1234F1Z5'], ['Maharashtra', '27AABCR1234F1Z3'], ['Rajasthan', '08AABCR1234F1Z9']];
export const INDUSTRY = [['Main activity', 'Manufacturing'], ['Industry', 'Textiles and apparel'], ['Sub-industry', 'Woven cotton fabrics']];
export const HSN = [['5208 11 90', 'Woven fabrics of cotton, unbleached'], ['5208 12 00', 'Plain woven, 85% or more cotton, over 100 g/m²'], ['5208 52 00', 'Printed plain woven cotton'], ['5513 11 00', 'Polyester-cotton blend fabric']];
export const fresh = () => ({
  own: { emp: '50–100', ops: '2016', exp: 'Yes', val: '' }, dpiit: '',
  special: { dis: 'No', agni: 'No', min: 'No' },
  people: [
    { id: 'as', name: 'Ankit Rameshbhai Shah', role: 'Director', pan: 'AAKPS4821K', dob: '14 Aug 1984', soc: 'General' },
    { id: 'ps', name: 'Priya Ankit Shah', role: 'Director', pan: 'BQRPS3307L', dob: '02 Mar 1987', soc: 'General' },
    { id: 'rp', name: 'Rakesh Mohanlal Patel', role: 'Authorised signatory', pan: 'AGHPP9152M', dob: '21 Nov 1979', soc: 'OBC' }],
  me: { name: 'Ankit Shah', phone: '+91 98765 43210', email: 'ankit@ratanfabrics.in' },
  contacts: [],
  // Settings: what to be told about, and whether WhatsApp gets it too
  alerts: { due: true, match: true, wa: false },
  // No pictures here: the ISO and ZED samples Discovery Hub shows are drawn (screens/discovery-desktop/img)
  certs: [
    { id: 'iso', name: 'ISO 9001:2015', by: 'TNV Global', till: 'Valid till Mar 2027' },
    { id: 'zed', name: 'ZED Gold', by: 'Ministry of MSME', till: 'Valid till Nov 2027' }],
});
const KEY = 'opl-bprofile';
export const load = () => { try { return { ...fresh(), ...JSON.parse(sessionStorage.getItem(KEY) || '{}') }; } catch (_) { return fresh(); } };
// a file you picked can't be kept past this page: its name stays, its picture doesn't
export const save = (D) => { try { sessionStorage.setItem(KEY, JSON.stringify({ ...D, certs: D.certs.map(({ blob, img, ...c }) => c) })); } catch (_) { /* private mode */ } };
export const clear = () => { try { sessionStorage.removeItem(KEY); } catch (_) { /* private mode */ } };
