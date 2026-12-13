export const ADDON_ID = 'twenty/made-of';
export const INSPECT = `${ADDON_ID}/inspect`;
export const RESULT = `${ADDON_ID}/result`;

export type Inspection = { storyId: string; primitives: string[] };

export const getPrimitiveNames = (canvas: HTMLElement) => {
  const names = new Set<string>();

  canvas.querySelectorAll('[class*="primitive_"]').forEach((element) => {
    element.classList.forEach((className) => {
      const name = className.match(/^primitive_([A-Z]\w*?)__/)?.[1];

      if (name) {
        names.add(name);
      }
    });
  });

  return Array.from(names).sort();
};
