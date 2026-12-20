type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown>;

/** Builds an element. Text is always inserted as text, never parsed as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: (Child | Child[])[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value as EventListener);
    else if (key === 'class') el.className = String(value);
    else if (key in el) (el as any)[key] = value;
    else el.setAttribute(key, String(value));
  }
  for (const child of children.flat()) {
    if (child || child === '') el.append(child);
  }
  return el;
}

const urls: string[] = [];

export function blobUrl(blob: Blob): string {
  const url = URL.createObjectURL(blob);
  urls.push(url);
  return url;
}

export function releaseBlobUrls(): void {
  urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
}
