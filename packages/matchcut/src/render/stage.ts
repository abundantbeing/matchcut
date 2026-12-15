import { neutralBrand, palette as makePalette, type Brand, type Palette } from '../brand/brand.js';
import { asTexture } from '../canvas.js';
import { clearField, createField, knockoutLabels, type Field } from '../field/field.js';
import { makeLook, type Look, type LookSpec } from '../looks/index.js';
import type { Ctx2D } from '../looks/look.js';
import { applyPost, drawLabels, measureLabel, type LabelFonts, type PostOptions } from '../post/post.js';

export type Stage = { width: number; height: number; look: Look; palette: Palette; field: Field; labelFont: string; fonts: LabelFonts };

export type StageOptions = { width: number; height: number; look: LookSpec | Look; brand?: Brand; palette?: Palette };

export const createStage = (o: StageOptions): Stage => {
  const look = makeLook(o.look);
  const brand = o.brand ?? neutralBrand;
  return {
    width: o.width,
    height: o.height,
    look,
    palette: o.palette ?? makePalette(brand),
    field: createField(o.width, o.height, look.geometry(o.width, o.height)),
    labelFont: brand.fonts.mono,
    fonts: { mono: brand.fonts.mono, display: brand.fonts.display },
  };
};

export const restage = (stage: Stage, look: LookSpec | Look): Stage => {
  const next = makeLook(look);
  const g = next.geometry(stage.width, stage.height);
  const same = g.sampleW === stage.field.sampleW && g.sampleH === stage.field.sampleH;
  return { ...stage, look: next, field: same ? stage.field : createField(stage.width, stage.height, g) };
};

export type Draw = (field: Field, frame: number) => void;

export const renderFrame = (ctx: Ctx2D, stage: Stage, frame: number, draw: Draw, post: PostOptions | false = {}): void => {
  clearField(stage.field);
  draw(stage.field, frame);
  if (stage.field.labels.length) knockoutLabels(stage.field, (l) => measureLabel(ctx, l, stage.fonts));
  asTexture(() => stage.look.paint(ctx, stage.field, stage.palette, frame));
  if (stage.field.labels.length) drawLabels(ctx, stage.field, stage.palette, stage.fonts);
  if (post !== false) applyPost(ctx, stage.width, stage.height, frame, post, stage.palette);
};
