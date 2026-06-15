import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';

const cacheFile = resolve(process.cwd(), '.build-cache');
const entry = `${new Date().toISOString()} build completed\n`;
appendFileSync(cacheFile, entry, { encoding: 'utf8' });
console.log('Appended build cache entry.');
