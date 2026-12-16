import {
  getPrimitiveClassPrefix,
  PRIMITIVE_PREFIX,
} from '../build-tools/primitiveClassName';
import { isDefined } from '../src/utilities/utils/isDefined';

export const ADDON_ID = 'twenty/made-of';
export const INSPECT = `${ADDON_ID}/inspect`;
export const RESULT = `${ADDON_ID}/result`;

export type Inspection = { storyId: string; primitives: string[] };

const PRIMITIVE_PATTERN = new RegExp(
  `^${getPrimitiveClassPrefix(String.raw`([A-Z]\w*?)`)}`,
);

export const getPrimitiveHighlightSelector = (name: string) => {
  const prefix = getPrimitiveClassPrefix(name);
  const selector = `:is([class^="${prefix}"], [class*=" ${prefix}"])`;

  return `#storybook-root ${selector}:not(${selector} ${selector})`;
};

export const getPrimitiveNames = (canvas: HTMLElement) => {
  const names = new Set<string>();

  canvas
    .querySelectorAll(`[class*="${PRIMITIVE_PREFIX}"]`)
    .forEach((element) => {
      element.classList.forEach((className) => {
        const name = className.match(PRIMITIVE_PATTERN)?.[1];

        if (isDefined(name)) {
          names.add(name);
        }
      });
    });

  return Array.from(names).sort();
};
