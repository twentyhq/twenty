import { type ColoredIconProps } from '../src/components/data-display/ColoredIcon/types/ColoredIconProps';

export const COLORED_ICON_PROP_DESCRIPTIONS = {
  Icon: 'Icon component to render, such as IconBuildingSkyscraper.',
  color: 'Theme color name. Missing or unrecognized names fall back to gray.',
  size: 'Icon size in pixels. Defaults to the medium icon size from the theme.',
  stroke: 'Stroke width. Defaults to the medium icon stroke from the theme.',
} satisfies Record<keyof ColoredIconProps, string>;
