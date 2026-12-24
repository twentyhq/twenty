import { useRender } from '@base-ui/react/use-render';
import { clsx } from 'clsx';

import { getIconTileColorShades } from '@ui/components/data-display/TintedIconTile/utils/getIconTileColorShades';
import { DEFAULT_THEME_COLOR_FALLBACK } from '@ui/theme';

import styles from './TintedIconTile.module.scss';
import { type TintedIconTileProps } from './types/TintedIconTileProps';

export const TintedIconTile = ({
  icon,
  backgroundColor = DEFAULT_THEME_COLOR_FALLBACK,
  iconColor,
  size = 'md',
  shape = 'rounded-square',
  className,
  style,
  render,
  ref,
  ...props
}: TintedIconTileProps) => {
  const backgroundColorShades = getIconTileColorShades(backgroundColor);
  const iconColorShades = getIconTileColorShades(iconColor ?? backgroundColor);

  return useRender({
    render,
    ref,
    props: {
      ...props,
      'data-size': size,
      'data-shape': shape,
      className: clsx(styles.root, className),
      style: {
        backgroundColor: backgroundColorShades.backgroundColor,
        color: iconColorShades.iconColor,
        ...style,
      },
      children: <span aria-hidden="true">{icon}</span>,
    },
  });
};
