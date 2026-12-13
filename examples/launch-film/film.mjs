import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { nodeCanvas } from 'matchcut/node';
import { createFilm } from './shots.mjs';

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));

const brand = read('./brand.json');
const napi = await nodeCanvas();
const wordmark = await napi.loadImage(fileURLToPath(new URL(brand.assets.wordmark, import.meta.url)));

const film = createFilm(read('./film.json'), brand, { wordmark });

export const spec = film.spec;

export default film.scene;
