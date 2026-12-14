import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { IconBuildingSkyscraper } from '@ui/icon';
import { THEME_COMMON, themeCssVariables } from '@ui/theme';

import { ColoredIcon } from '../ColoredIcon';

describe('ColoredIcon', () => {
  it('renders the icon directly with the theme size and stroke', () => {
    const { container } = render(
      <ColoredIcon Icon={IconBuildingSkyscraper} color="blue" />,
    );

    const icon = container.firstElementChild;

    expect(icon).toHaveAttribute('stroke', themeCssVariables.color.blue10);
    expect(icon).toHaveAttribute('width', String(THEME_COMMON.icon.size.md));
    expect(icon).toHaveAttribute(
      'stroke-width',
      String(THEME_COMMON.icon.stroke.md),
    );
  });

  it.each([undefined, null, 'unknown'])(
    'uses gray for %s and preserves custom dimensions',
    (color) => {
      const { container } = render(
        <ColoredIcon
          Icon={IconBuildingSkyscraper}
          color={color}
          size={20}
          stroke={1.6}
        />,
      );

      const icon = container.firstElementChild;

      expect(icon).toHaveAttribute('stroke', themeCssVariables.color.gray10);
      expect(icon).toHaveAttribute('width', '20');
      expect(icon).toHaveAttribute('stroke-width', '1.6');
    },
  );
});
