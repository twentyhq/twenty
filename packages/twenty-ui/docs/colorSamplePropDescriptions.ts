import { type ColorSampleProps } from '../src/primitives/data-display/ColorSample/types/ColorSampleProps';

export const COLOR_SAMPLE_PROP_DESCRIPTIONS = {
  colorName:
    'Theme color used for the background and border. Required even when `color` overrides the background.',
  color:
    'CSS color that overrides the background; the border still uses `colorName`.',
  size: 'Circle size: sm (14px) or md (16px). Both occupy a 16px icon box, so labels after a swatch line up with labels after an icon.',
  className: 'CSS class merged with the swatch class.',
  style:
    'Native styles merged with the swatch color defaults. Explicit styles win.',
  ref: 'Ref to the swatch div, or the element supplied through render.',
  render: 'Element or render callback composed through Base UI useRender.',
  'aria-hidden':
    'Mark decorative swatches as hidden from assistive technology.',
  'aria-label': 'Accessible name when the caller supplies role="img".',
} satisfies Partial<Record<keyof ColorSampleProps, string>>;
