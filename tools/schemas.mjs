// Loads the descriptions of the exports, in display order.
import fs from 'node:fs';
const folder = new URL('../schemas/', import.meta.url);
export const schemas = fs.readdirSync(folder).filter(n => n.endsWith('.json')).map(n => JSON.parse(fs.readFileSync(new URL(n, folder), 'utf8'))).sort((a, b) => a.order - b.order);
