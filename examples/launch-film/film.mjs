import { readFileSync } from 'node:fs';
import { createFilm } from './shots.mjs';

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));

const film = createFilm(read('./film.json'), read('./brand.json'));

export const spec = film.spec;

export default film.scene;
