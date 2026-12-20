import { h } from './dom';
import { canvasBlob } from './image';

/** A finger sketch pad. `save()` returns null if nothing was drawn. */
export function sketchPad(initial: Blob | null = null) {
  const canvas = h('canvas', { class: 'sketch', width: 600, height: 600, 'aria-label': 'Sketch pad' });
  const ctx = canvas.getContext('2d')!;
  let dirty = false;
  let hasInk = false;
  let drawing = false;

  const paper = () => {
    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };
  paper();
  if (initial) {
    const url = URL.createObjectURL(initial);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      hasInk = true;
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  const point = (e: PointerEvent): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) * canvas.width) / r.width, ((e.clientY - r.top) * canvas.height) / r.height];
  };
  const line = (from: [number, number], to: [number, number]) => {
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.stroke();
    dirty = hasInk = true;
  };

  let last: [number, number] = [0, 0];
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    drawing = true;
    last = point(e);
    line(last, last);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const next = point(e);
    line(last, next);
    last = next;
  });
  const end = () => (drawing = false);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  const clear = () => {
    paper();
    dirty = true;
    hasInk = false;
  };
  const element = h('div', {}, canvas, h('button', { type: 'button', class: 'quiet', onclick: clear }, 'Clear sketch'));

  return {
    element,
    isDirty: () => dirty,
    save: async (): Promise<Blob | null> => (hasInk ? canvasBlob(canvas, 'image/png') : null),
  };
}
