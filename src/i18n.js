// Every visible sentence goes through t(). The lookup text is the English sentence itself; lang/<code>.json holds the translation.
// Adding a language means adding one file in lang/. No code to change.

export const tx = text => text;                       // marks a sentence that is translated later
export const msg = (text, vars) => ({ text, vars });  // a sentence and its values, translated when it is shown

let translations = {};
let language = 'en';
let locale = 'en-US';

export const languages = () => ['en', ...Object.keys(translations)];
export const currentLanguage = () => language;
export const setDictionaries = d => { translations = d; };

export function setLanguage(wanted, browser = 'en-US') {
  const code = !wanted || wanted === 'auto' ? browser.slice(0, 2).toLowerCase() : wanted;
  language = languages().includes(code) ? code : 'en';
  locale = browser.toLowerCase().startsWith(language) ? browser : language === 'en' ? 'en-US' : language;
}

// French typography: non-breaking spaces before double punctuation and inside quotation marks.
const typography = s => language !== 'fr' ? s : s.replace(/ ([:;?!»])/g, '\u00A0$1').replace(/« /g, '«\u00A0');

export function t(text, vars = {}) {
  const sentence = typography((language !== 'en' && translations[language]?.[text]) || text);
  return sentence.replace(/\{(\w+)\}/g, (all, name) => name in vars ? show(vars[name]) : all);
}
const show = v => typeof v === 'number' ? num(v, 2) : v && typeof v === 'object' ? t(v.text, v.vars) : String(v ?? '');

export const num = (n, decimals = 0) => n == null ? '' : n.toLocaleString(locale, { maximumFractionDigits: decimals });
export const percent = (part, total) => total ? (part / total).toLocaleString(locale, { style: 'percent', maximumFractionDigits: part && part / total < 0.1 ? 1 : 0 }) : '';
const formatDate = (iso, options) => { const s = new Date(iso + 'T00:00:00Z').toLocaleDateString(locale, { timeZone: 'UTC', ...options }); return language === 'fr' ? s.replace(/^1 /, '1er ') : s; };
export const longDate = iso => iso ? formatDate(iso, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export const monthName = (month, style = 'short') => formatDate(`${month}-01`, { month: style, ...(style === 'long' && { year: 'numeric' }) }).replace(/^1er /, '');
export const shortDate = iso => formatDate(iso, { day: 'numeric', month: 'short' });
