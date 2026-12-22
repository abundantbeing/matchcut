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

export const inked = (canvas) => {
  const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  let n = 0;
  for (let i = 0; i < data.length; i += 4) if (Math.abs(data[i] - data[0]) + Math.abs(data[i + 1] - data[1]) + Math.abs(data[i + 2] - data[2]) > 48) n += 1;
  return n / (data.length / 4);
};
