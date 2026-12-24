export const WHO = [['public', 'Everyone'], ['conn', 'Connections'], ['none', 'No one']];
const ASK = [WHO[0], WHO[1], ['req', 'On request'], WHO[2]];
export const whoFor = (k) => (k === 'bmr' || k === 'ids' ? ASK : WHO);
export const SECTIONS = [['about', 'About'], ['catalogue', 'Catalogue'], ['bmr', 'BMR score'], ['places', 'Places of business'], ['certs', 'Certificates'], ['ids', 'GST, PAN and HSN', 1], ['contacts', 'Phone, email and key people', 1]];
const KEY = 'opl-privacy';
const START = { listed: true, priv: false, vis: { about: 'conn', catalogue: 'conn', bmr: 'conn', places: 'conn', certs: 'conn', ids: 'req', contacts: 'conn' }, unblocked: [] };
export function read() {
  let d = {}; try { d = JSON.parse(sessionStorage.getItem(KEY) || '{}'); } catch (_) { /* private mode */ }
  return { ...START, ...d, vis: { ...START.vis, ...d.vis } };
}
export const write = (d) => { try { sessionStorage.setItem(KEY, JSON.stringify(d)); } catch (_) { /* private mode */ } };
export const clear = () => { try { sessionStorage.removeItem(KEY); } catch (_) { /* private mode */ } };
