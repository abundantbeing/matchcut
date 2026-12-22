export type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;

export type CanvasFactory = (width: number, height: number) => AnyCanvas;

const browserFactory: CanvasFactory = (width, height) => {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c;
  }
  throw new Error('matchcut: no canvas here. In Node, call setCanvasFactory with createCanvas from @napi-rs/canvas.');
};

let factory: CanvasFactory = browserFactory;

export const setCanvasFactory = (next: CanvasFactory | null): void => {
  factory = next ?? browserFactory;
};

export const createCanvas = (width: number, height: number): AnyCanvas => factory(width, height);

let texture = 0;

export const paintingTexture = (): boolean => texture > 0;

export const asTexture = <T>(paint: () => T): T => {
  texture += 1;
  try {
    return paint();
  } finally {
    texture -= 1;
  }
};
