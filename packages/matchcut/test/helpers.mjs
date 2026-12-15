import { createCanvas } from '@napi-rs/canvas';
import * as mc from '../dist/index.js';
import { nodeCanvas } from '../dist/node/index.js';

await nodeCanvas();

export { mc, createCanvas };

export const brightness = (canvas) => {
  const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += data[i] + data[i + 1] + data[i + 2];
  return sum / (data.length / 4) / 765;
};
