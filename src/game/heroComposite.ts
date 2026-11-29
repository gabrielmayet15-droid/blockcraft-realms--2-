/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Dresses the hero. Every figure in public/sprites/hero/ is the same character
 * in the same pose wearing one item, cut from the equipment showcase and lined
 * up on a 196x232 canvas. A full outfit is assembled by taking each body region
 * from the figure wearing the item in that slot.
 *
 * The result is split into a back layer (cape, pack, quiver) and a body layer,
 * so the legs can be animated without cutting the cape in two.
 */

import { BlockType, EquipSlot } from '../types/game';
import { drawGearIcon, getGearIconSheet, getImage } from './spriteAssets';

export const FIGURE_WIDTH = 196;
export const FIGURE_HEIGHT = 232;
/** Where the feet meet the ground, and the horizontal middle of the body. */
export const FIGURE_FEET_Y = 229;
export const FIGURE_CENTER_X = 99;
/** Height from the top of the hair to the soles. */
export const FIGURE_BODY_HEIGHT = 209;

type Equipment = Partial<Record<EquipSlot, BlockType>>;
type Point = [number, number];

export interface HeroLayers {
  back: HTMLCanvasElement;
  body: HTMLCanvasElement;
}

const rect = (x0: number, y0: number, x1: number, y1: number): Point[] => [
  [x0, y0], [x1, y0], [x1, y1], [x0, y1],
];

/** The head, from the top of any crest down to the collar. */
const HEAD: Point[] = [
  [30, 0], [168, 0], [168, 78], [138, 86], [126, 97], [110, 101], [90, 101], [76, 94], [66, 86], [30, 78],
];
const GLOVE_BACK: Point[] = [[36, 128], [57, 124], [71, 150], [75, 173], [62, 181], [39, 175], [32, 148]];
const GLOVE_FRONT: Point[] = [[127, 129], [147, 125], [158, 140], [164, 160], [157, 177], [133, 178], [124, 160], [137, 147]];

/** Line below which boots take over from the body armor. */
const BOOT_LINE = 176;

const SHIELDS: Partial<Record<BlockType, Point[]>> = {
  [BlockType.WOODEN_SHIELD]: [
    [99, 124], [108, 108], [122, 97], [142, 94], [161, 101], [176, 118], [183, 141], [181, 166], [167, 183],
    [148, 193], [130, 189], [114, 176], [103, 160], [97, 142],
  ],
  [BlockType.IRON_SHIELD]: [
    [100, 106], [112, 98], [140, 94], [161, 99], [177, 106], [173, 136], [166, 159], [151, 179], [138, 191],
    [124, 181], [111, 165], [102, 140],
  ],
  [BlockType.GOLD_SHIELD]: [
    [95, 103], [115, 101], [137, 88], [158, 101], [177, 105], [175, 147], [158, 181], [137, 196], [116, 184],
    [101, 160], [95, 127],
  ],
  [BlockType.DIAMOND_SHIELD]: [
    [111, 113], [147, 82], [167, 99], [179, 117], [172, 158], [147, 196], [129, 181], [114, 148],
  ],
};

/** The part of a cape or cloak that drapes over the front of the shoulders. */
const BLUE_DRAPE: Point[] = [
  [56, 100], [72, 92], [90, 101], [105, 107], [136, 97], [143, 104], [149, 122], [139, 121], [126, 111],
  [108, 119], [94, 114], [76, 115], [64, 127], [52, 130],
];
const GREEN_DRAPE: Point[] = [
  [52, 104], [72, 92], [90, 102], [104, 110], [134, 98], [146, 106], [150, 126], [138, 122], [126, 113],
  [108, 121], [90, 117], [74, 118], [58, 132], [46, 136],
];
const HOOD: Point[] = [
  [0, 0], [196, 0], [196, 106], [150, 126], [138, 122], [126, 113], [108, 121], [90, 117], [74, 118],
  [58, 132], [40, 136], [0, 106],
];
const BLACK_FRONT: Point[] = [
  [58, 101], [76, 93], [92, 101], [110, 101], [134, 94], [146, 108], [166, 196], [168, 232], [22, 232],
  [20, 190],
];

/** Items that cover the whole head, replacing hair and face. */
const FULL_HELMETS: BlockType[] = [
  BlockType.LEATHER_CAP,
  BlockType.IRON_HELMET,
  BlockType.GOLD_HELMET,
  BlockType.DIAMOND_HELMET,
];

const spriteName = (id: BlockType) => BlockType[id].toLowerCase();
const figureSrc = (name: string) => `/sprites/hero/${name}.png`;

/** Figures needed to draw an outfit. */
function requiredFigures(equipped: Equipment): string[] {
  const names = new Set<string>(['base']);
  for (const id of Object.values(equipped)) {
    if (id === undefined) continue;
    switch (id) {
      case BlockType.RED_CAPE:
        names.add('blue_cape');
        break;
      case BlockType.GREEN_CLOAK:
        names.add('green_cloak');
        names.add('green_cloak_hood');
        break;
      case BlockType.RING:
      case BlockType.NECKLACE:
      case BlockType.GLASSES:
      case BlockType.SCARF:
      case BlockType.EYEPATCH:
      case BlockType.FLOWER_HAT:
      case BlockType.BANDANA:
      case BlockType.BACKPACK:
        break; // drawn from the icon sheet
      default:
        names.add(spriteName(id));
    }
  }
  return [...names];
}

/** Draws the part of an image inside a polygon. */
function drawRegion(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  polygon: Point[],
  replace = false
): void {
  ctx.save();
  ctx.beginPath();
  polygon.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.clip();
  if (replace) ctx.clearRect(0, 0, FIGURE_WIDTH, FIGURE_HEIGHT);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

function newCanvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = FIGURE_WIDTH;
  canvas.height = FIGURE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2d context for the hero');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return [canvas, ctx];
}

/** The blue cape figure with its navy cloth re-dyed crimson. */
function redDye(img: HTMLImageElement): HTMLCanvasElement {
  const [canvas, ctx] = newCanvas();
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, FIGURE_WIDTH, FIGURE_HEIGHT);
  const p = data.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i];
    const g = p[i + 1];
    const b = p[i + 2];
    if (p[i + 3] > 0 && b > r * 1.25 && b >= g && r < 110) {
      p[i] = Math.min(255, Math.round(b * 1.25));
      p[i + 1] = Math.round(r * 0.55);
      p[i + 2] = Math.round(g * 0.5);
    }
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

function compose(equipped: Equipment, figures: Map<string, HTMLImageElement>): HeroLayers {
  const [back, bctx] = newCanvas();
  const [body, ctx] = newCanvas();
  const figure = (id: BlockType) => figures.get(spriteName(id))!;
  const base = figures.get('base')!;
  const { helmet, chest, gloves, boots, shield, accessory, back: cape } = equipped;
  const coveredHead = helmet !== undefined && FULL_HELMETS.includes(helmet);
  const hooded = cape === BlockType.GREEN_CLOAK && helmet === undefined;

  // Back layer: things that hang behind the body
  const capeFigure =
    cape === BlockType.BLUE_CAPE
      ? figures.get('blue_cape')!
      : cape === BlockType.RED_CAPE
      ? redDye(figures.get('blue_cape')!)
      : cape === BlockType.GREEN_CLOAK
      ? figures.get(hooded ? 'green_cloak_hood' : 'green_cloak')!
      : null;
  if (capeFigure) bctx.drawImage(capeFigure, 0, 0);
  if (cape === BlockType.QUIVER) {
    drawRegion(bctx, figure(cape), [[18, 50], [66, 50], [78, 100], [66, 128], [36, 112], [18, 84]]);
  }
  if (cape === BlockType.BACKPACK) drawGearIcon(bctx, cape, 22, 92, 74);

  // Torso and legs
  const torso = chest !== undefined ? figure(chest) : base;
  drawRegion(ctx, torso, rect(0, 0, FIGURE_WIDTH, BOOT_LINE));
  drawRegion(ctx, boots !== undefined ? figure(boots) : base, rect(0, BOOT_LINE, FIGURE_WIDTH, FIGURE_HEIGHT));

  // Head
  if (coveredHead) drawRegion(ctx, figure(helmet!), HEAD, true);
  else if (hooded) drawRegion(ctx, capeFigure!, HOOD, true);

  // Cloaks over the shoulders
  if (cape === BlockType.BLUE_CAPE || cape === BlockType.RED_CAPE) drawRegion(ctx, capeFigure!, BLUE_DRAPE);
  if (cape === BlockType.GREEN_CLOAK && !hooded) drawRegion(ctx, capeFigure!, GREEN_DRAPE);
  if (cape === BlockType.BLACK_CLOAK) drawRegion(ctx, figure(cape), BLACK_FRONT);

  // Belts
  if (cape === BlockType.TOOL_BELT) {
    const img = figure(cape);
    drawRegion(ctx, img, [[66, 143], [135, 141], [135, 172], [112, 174], [112, 158], [93, 158], [93, 180], [67, 178]]);
    drawRegion(ctx, img, [[30, 142], [50, 142], [50, 168], [74, 168], [74, 190], [62, 192], [62, 208], [40, 208], [46, 176], [30, 164]]);
    drawRegion(ctx, img, [[68, 96], [82, 96], [88, 112], [90, 140], [74, 140], [70, 114]]);
  }

  if (gloves !== undefined) {
    const img = figure(gloves);
    // Without body armor, clear the bare hands first so they can't peek out
    drawRegion(ctx, img, GLOVE_BACK, chest === undefined);
    drawRegion(ctx, img, GLOVE_FRONT, chest === undefined);
  }

  if (cape === BlockType.MINING_LAMP_BELT) {
    const img = figure(cape);
    drawRegion(ctx, img, rect(66, 143, 132, 158));
    drawRegion(ctx, img, rect(67, 142, 90, 178));
    drawRegion(ctx, img, rect(33, 168, 65, FIGURE_HEIGHT));
  }

  // Hats and head accessories
  if (helmet === BlockType.FEATHER_HAT) {
    const img = figure(helmet);
    ctx.drawImage(img, 30, 8, 120, 66, 50, 4, 98, 54);
  } else if (helmet === BlockType.FLOWER_HAT) {
    drawGearIcon(ctx, helmet, 58, -4, 82);
  } else if (helmet === BlockType.BANDANA) {
    drawGearIcon(ctx, helmet, 55, 6, 78);
  }

  if (accessory !== undefined) {
    switch (accessory) {
      case BlockType.CROWN:
        drawRegion(ctx, figure(accessory), [[69, 8], [143, 8], [143, 38], [125, 44], [95, 44], [72, 37]]);
        break;
      case BlockType.MINER_HEADLAMP:
        drawRegion(ctx, figure(accessory), [
          [61, 52], [80, 45], [104, 37], [112, 28], [127, 25], [141, 33], [152, 42], [149, 54], [137, 58],
          [126, 59], [112, 55], [95, 56], [78, 61], [63, 66],
        ]);
        break;
      case BlockType.GOGGLES:
        drawRegion(ctx, figure(accessory), [
          [61, 48], [95, 35], [112, 34], [136, 38], [141, 50], [139, 64], [133, 76], [121, 81], [108, 77],
          [98, 81], [87, 77], [85, 65], [63, 61],
        ]);
        break;
      case BlockType.GLASSES:
        if (!coveredHead) drawGearIcon(ctx, accessory, 80, 46, 50);
        break;
      case BlockType.EYEPATCH:
        if (!coveredHead) drawGearIcon(ctx, accessory, 77, 50, 38);
        break;
      case BlockType.SCARF:
        drawGearIcon(ctx, accessory, 70, 78, 60);
        break;
      case BlockType.NECKLACE:
        drawGearIcon(ctx, accessory, 87, 94, 32);
        break;
      case BlockType.RING:
        drawGearIcon(ctx, accessory, 135, 153, 14);
        break;
    }
  }

  // The shield is held in front of everything
  if (shield !== undefined) drawRegion(ctx, figure(shield), SHIELDS[shield]!);

  return { back, body };
}

const cache = new Map<string, HeroLayers>();

/** The layers for an outfit, or null while its images are still loading. */
export function getHeroLayers(equipped: Equipment): HeroLayers | null {
  const ids = [
    equipped.helmet, equipped.chest, equipped.gloves, equipped.boots,
    equipped.shield, equipped.accessory, equipped.back,
  ];
  const key = ids.map((id) => id ?? 0).join(',');
  const cached = cache.get(key);
  if (cached) return cached;

  const figures = new Map<string, HTMLImageElement>();
  let ready = getGearIconSheet() !== null;
  for (const name of requiredFigures(equipped)) {
    const img = getImage(figureSrc(name));
    if (img) figures.set(name, img);
    else ready = false; // keep going so every missing image starts loading
  }
  if (!ready) return null;

  const layers = compose(equipped, figures);
  if (cache.size > 40) cache.delete(cache.keys().next().value!);
  cache.set(key, layers);
  return layers;
}

export interface HeroPose {
  /** Walk cycle position in radians, or null when not walking. */
  walk: number | null;
  airborne: boolean;
  /** Progress through a pickaxe/weapon swing (0-1), or null when not swinging. */
  swing: number | null;
}

const HIP_Y = 180;

/**
 * Draws a dressed hero, facing right, with the feet at (0, 0) in the current
 * transform and one figure pixel per unit. `held` is the item swung when attacking.
 */
export function drawHero(
  ctx: CanvasRenderingContext2D,
  layers: HeroLayers,
  pose: HeroPose,
  held: BlockType | null,
  drawHeld: (ctx: CanvasRenderingContext2D, id: BlockType, size: number) => void
): void {
  const bob = pose.walk !== null ? -Math.abs(Math.sin(pose.walk)) * 4 : 0;
  const lean =
    pose.swing !== null ? Math.sin(pose.swing * Math.PI) * 0.09 : pose.walk !== null ? 0.025 : 0;

  ctx.save();
  ctx.translate(-FIGURE_CENTER_X, -FIGURE_FEET_Y);

  // Cape sways from the shoulders, trailing behind when moving
  const sway = pose.walk !== null ? 0.07 + Math.sin(pose.walk * 2) * 0.025 : pose.airborne ? 0.16 : 0;
  ctx.save();
  ctx.translate(FIGURE_CENTER_X, 100 + bob);
  ctx.rotate(sway);
  ctx.drawImage(layers.back, -FIGURE_CENTER_X, -100);
  ctx.restore();

  // Legs, each swinging from its hip
  const legs: [number, number, number][] = [
    [0, FIGURE_CENTER_X, 82],
    [FIGURE_CENTER_X, FIGURE_WIDTH - FIGURE_CENTER_X, 116],
  ];
  legs.forEach(([x, width, pivot], i) => {
    const side = i === 0 ? 1 : -1;
    let angle = 0;
    let lift = 0;
    if (pose.airborne) {
      angle = side * 0.28;
      lift = i === 0 ? -9 : -4;
    } else if (pose.walk !== null) {
      angle = Math.sin(pose.walk) * 0.34 * side;
      lift = -Math.max(0, Math.cos(pose.walk) * side) * 8;
    }
    ctx.save();
    ctx.translate(pivot, HIP_Y + lift);
    ctx.rotate(angle);
    const top = HIP_Y - 6;
    ctx.drawImage(
      layers.body,
      x, top, width, FIGURE_HEIGHT - top,
      x - pivot, top - HIP_Y, width, FIGURE_HEIGHT - top
    );
    ctx.restore();
  });

  // Upper body over the tops of the legs
  ctx.save();
  ctx.translate(FIGURE_CENTER_X, HIP_Y + bob);
  ctx.rotate(lean);
  ctx.drawImage(
    layers.body,
    0, 0, FIGURE_WIDTH, HIP_Y + 3,
    -FIGURE_CENTER_X, -HIP_Y, FIGURE_WIDTH, HIP_Y + 3
  );

  // Item in the leading hand, arcing overhead when swung
  if (held !== null) {
    ctx.translate(145 - FIGURE_CENTER_X, 158 - HIP_Y);
    const angle = pose.swing !== null ? -1.5 + pose.swing * 2.5 : 0;
    ctx.rotate(angle);
    drawHeld(ctx, held, 76);
  }
  ctx.restore();
  ctx.restore();
}
