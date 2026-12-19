import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import { LightIconButton } from '@ui/components/input/LightIconButton/LightIconButton';
import { IconPlus } from '@ui/icon';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

import { IconButton } from '../IconButton';
import { type IconButtonProps } from '../types/IconButtonProps';

const SIZES = ['xs', 'sm', 'md'] as const;
const STATES: Record<string, Partial<IconButtonProps>> = {
  rest: {},
  disabled: { disabled: true },
  pressed: { color: 'accent', 'aria-pressed': true },
};
const COMPARED_STYLES = [
  'width',
  'height',
  'color',
  'backgroundColor',
  'borderColor',
  'opacity',
] as const;

const EmphasisComparison = () => (
  <div style={{ display: 'grid', gap: 8 }}>
    {(['standard', 'subtle'] as const).flatMap((emphasis) =>
      SIZES.flatMap((size) =>
        Object.entries(STATES).map(([state, props]) => (
          <div
            key={emphasis + size + state}
            style={{ display: 'flex', gap: 8 }}
          >
            <LightIconButton
              {...props}
              aria-label={`light ${emphasis} ${size} ${state}`}
              emphasis={emphasis}
              size={size}
            >
              <IconPlus />
            </LightIconButton>
            <IconButton
              {...props}
              aria-label={`icon ${emphasis} ${size} ${state}`}
              variant="ghost"
              emphasis={emphasis === 'subtle' ? 'subtle' : 'light'}
              size={size}
            >
              <IconPlus />
            </IconButton>
          </div>
        )),
      ),
    )}
    <IconButton aria-label="default sm" variant="ghost" size="sm">
      <IconPlus />
    </IconButton>
  </div>
);

const meta: Meta<typeof EmphasisComparison> = {
  title: 'UI/Components/Input/IconButton/Interactions',
  component: EmphasisComparison,
  tags: ['!autodocs'],
  decorators: [ComponentDecorator],
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
};

export default meta;
type Story = StoryObj<typeof EmphasisComparison>;

const expectSameAppearance = async (light: HTMLElement, icon: HTMLElement) => {
  const lightStyle = getComputedStyle(light);
  const iconStyle = getComputedStyle(icon);

  for (const property of COMPARED_STYLES) {
    await expect(iconStyle[property]).toBe(lightStyle[property]);
  }
  await expect(icon.querySelector('svg')?.getBoundingClientRect().width).toBe(
    light.querySelector('svg')?.getBoundingClientRect().width,
  );
};

export const EmphasisMatchesLightIconButton: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    for (const emphasis of ['standard', 'subtle']) {
      for (const size of SIZES) {
        for (const state of Object.keys(STATES)) {
          const suffix = `${emphasis} ${size} ${state}`;
          const light = canvas.getByRole('button', { name: `light ${suffix}` });
          const icon = canvas.getByRole('button', { name: `icon ${suffix}` });

          await expectSameAppearance(light, icon);

          if (state === 'rest') {
            await userEvent.hover(light);
            const hoveredLight = getComputedStyle(light).backgroundColor;
            await userEvent.hover(icon);
            await expect(getComputedStyle(icon).backgroundColor).toBe(
              hoveredLight,
            );
          }
        }
      }
    }
  },
};

export const EmphasisIconSize: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const iconWidth = (name: string) =>
      canvas
        .getByRole('button', { name })
        .querySelector('svg')
        ?.getBoundingClientRect().width;

    await expect(iconWidth('icon standard xs rest')).toBe(14);
    await expect(iconWidth('icon standard sm rest')).toBe(14);
    await expect(iconWidth('icon standard md rest')).toBe(16);
    await expect(iconWidth('default sm')).toBe(16);
    await expect(
      canvas.getByRole('button', { name: 'default sm' }),
    ).not.toHaveAttribute('data-emphasis');
  },
};

export const EmphasisSubtleColor: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const light = canvas.getByRole('button', { name: 'icon standard sm rest' });
    const subtle = canvas.getByRole('button', { name: 'icon subtle sm rest' });

    await expect(getComputedStyle(subtle).color).not.toBe(
      getComputedStyle(light).color,
    );
  },
};

export const EmphasisMatchesLightIconButtonDark: Story = {
  ...EmphasisMatchesLightIconButton,
  globals: { colorScheme: 'dark' },
};
