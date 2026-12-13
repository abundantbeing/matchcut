import brand from '../brand.json';
import film from '../film.json';
import { createFilm } from '../shots.mjs';

export const { spec, scene } = createFilm(film, brand);
