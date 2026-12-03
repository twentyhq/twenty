import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';

import { IconInfoCircle } from '@ui/icon/components/TablerIcons';
import { THEME_DARK } from '@ui/theme/constants/ThemeDark';
import { THEME_LIGHT } from '@ui/theme/constants/ThemeLight';
import { themeCssVariables } from '@ui/theme/themeCssVariables';
import { ThemeProvider } from '@ui/theme/ThemeProvider';
import { useTheme } from '@ui/theme/useTheme';

const ThemeSizedIcon = () => {
  const theme = useTheme();

  return (
    <>
      <IconInfoCircle
        role="img"
        aria-label="Info"
        size={theme.icon.size.md}
        stroke={theme.icon.stroke.sm}
      />
      <output aria-label="Font color">{theme.font.color.primary}</output>
    </>
  );
};

const expectNumericIconWithHostColor = () => {
  const icon = screen.getByRole('img', { name: 'Info' });

  expect(icon).toHaveAttribute('width', String(THEME_LIGHT.icon.size.md));
  expect(icon).toHaveAttribute('height', String(THEME_LIGHT.icon.size.md));
  expect(icon).toHaveAttribute(
    'stroke-width',
    String(THEME_LIGHT.icon.stroke.sm),
  );
  expect(screen.getByLabelText('Font color')).toHaveTextContent(
    themeCssVariables.font.color.primary,
  );
};

const SpacingReadout = () => {
  const theme = useTheme();

  return (
    <>
      <output aria-label="Spacing">{theme.spacing[3]}</output>
      <output aria-label="Half spacing">{theme.spacing['0.5']}</output>
      <output aria-label="Font color">{theme.font.color.primary}</output>
    </>
  );
};

it('gives icons numeric sizes without a provider', () => {
  render(<ThemeSizedIcon />);

  expectNumericIconWithHostColor();
});

it('gives icons numeric sizes when theme CSS variables cannot be read', () => {
  render(
    <ThemeProvider colorScheme="light" applyToRoot={false}>
      <ThemeSizedIcon />
    </ThemeProvider>,
  );

  expectNumericIconWithHostColor();
});

it('exposes spacing entries when given static theme values', () => {
  render(
    <ThemeProvider colorScheme="dark" applyToRoot={false} theme={THEME_DARK}>
      <SpacingReadout />
    </ThemeProvider>,
  );

  expect(screen.getByLabelText('Spacing')).toHaveTextContent('12px');
  expect(screen.getByLabelText('Half spacing')).toHaveTextContent('2px');
  expect(screen.getByLabelText('Font color')).toHaveTextContent(
    THEME_DARK.font.color.primary,
  );
});

it('keeps explicit theme values inside nested providers', () => {
  render(
    <ThemeProvider colorScheme="dark" applyToRoot={false} theme={THEME_DARK}>
      <ThemeProvider
        colorScheme="dark"
        applyToRoot={false}
        overrides={{ '--t-font-color-primary': '#ededed' }}
      >
        <section aria-label="Inherited theme">
          <SpacingReadout />
        </section>
      </ThemeProvider>
      <ThemeProvider
        colorScheme="light"
        applyToRoot={false}
        theme={THEME_LIGHT}
      >
        <section aria-label="Replaced theme">
          <SpacingReadout />
        </section>
      </ThemeProvider>
    </ThemeProvider>,
  );

  const inheritedTheme = within(
    screen.getByRole('region', { name: 'Inherited theme' }),
  );
  const replacedTheme = within(
    screen.getByRole('region', { name: 'Replaced theme' }),
  );

  expect(inheritedTheme.getByLabelText('Spacing')).toHaveTextContent('12px');
  expect(inheritedTheme.getByLabelText('Font color')).toHaveTextContent(
    THEME_DARK.font.color.primary,
  );
  expect(replacedTheme.getByLabelText('Font color')).toHaveTextContent(
    THEME_LIGHT.font.color.primary,
  );
});

it('points the accent tokens at the chosen palette until unmounted', () => {
  const rootStyle = document.documentElement.style;

  const { unmount } = render(
    <ThemeProvider colorScheme="dark" accentColor="red">
      <span />
    </ThemeProvider>,
  );

  expect(rootStyle.getPropertyValue('--t-accent-accent9')).toBe(
    'var(--t-color-red9)',
  );
  expect(rootStyle.getPropertyValue('--t-accent-transparent')).toBe(
    'var(--t-color-transparent-red4)',
  );

  unmount();

  expect(rootStyle.getPropertyValue('--t-accent-accent9')).toBe('');
  expect(rootStyle.getPropertyValue('--t-accent-transparent')).toBe('');
});

it("points a scoped provider's accent tokens at its own palette", () => {
  render(
    <ThemeProvider colorScheme="light" accentColor="red">
      <ThemeProvider colorScheme="light" accentColor="blue" applyToRoot={false}>
        <span data-testid="scoped" />
      </ThemeProvider>
    </ThemeProvider>,
  );

  const scopeWrapper = screen.getByTestId('scoped').parentElement;

  expect(scopeWrapper?.style.getPropertyValue('--t-accent-accent9')).toBe(
    'var(--t-color-blue9)',
  );
  expect(scopeWrapper?.style.getPropertyValue('--t-accent-transparent')).toBe(
    'var(--t-color-transparent-blue3)',
  );
  expect(
    document.documentElement.style.getPropertyValue('--t-accent-accent9'),
  ).toBe('var(--t-color-red9)');
});

it('keeps an outer custom accent inside a provider that only overrides other tokens', () => {
  render(
    <ThemeProvider
      colorScheme="light"
      accentColor="red"
      overrides={{ '--t-accent-accent9': '#123456' }}
    >
      <ThemeProvider
        colorScheme="light"
        overrides={{ '--t-font-color-primary': '#ededed' }}
      >
        <span data-testid="inner" />
      </ThemeProvider>
    </ThemeProvider>,
  );

  const innerWrapper = screen.getByTestId('inner').parentElement;

  expect(innerWrapper?.style.getPropertyValue('--t-accent-accent9')).toBe('');
  expect(
    innerWrapper?.parentElement?.style.getPropertyValue('--t-accent-accent9'),
  ).toBe('#123456');
});

it('keeps the outer accent inside a scoped provider without its own', () => {
  render(
    <ThemeProvider colorScheme="light" accentColor="red">
      <ThemeProvider colorScheme="dark" applyToRoot={false}>
        <span data-testid="scoped" />
      </ThemeProvider>
    </ThemeProvider>,
  );

  const scopeWrapper = screen.getByTestId('scoped').parentElement;

  expect(scopeWrapper?.style.getPropertyValue('--t-accent-accent9')).toBe(
    'var(--t-color-red9)',
  );
});

const AccentReadout = () => {
  const theme = useTheme();

  return <output aria-label="Accent">{theme.accent.accent9}</output>;
};

it('refreshes a nested provider theme when the outer accent changes', () => {
  const renderWithAccent = (accentColor: 'red' | 'blue') => (
    <ThemeProvider colorScheme="light" accentColor={accentColor}>
      <ThemeProvider
        colorScheme="light"
        overrides={{ '--t-font-color-primary': '#ededed' }}
      >
        <AccentReadout />
      </ThemeProvider>
    </ThemeProvider>
  );

  const { rerender } = render(renderWithAccent('red'));

  expect(screen.getByLabelText('Accent')).toHaveTextContent(
    'var(--t-color-red9)',
  );

  rerender(renderWithAccent('blue'));

  expect(screen.getByLabelText('Accent')).toHaveTextContent(
    'var(--t-color-blue9)',
  );
  expect(
    document.documentElement.style.getPropertyValue('--t-accent-accent9'),
  ).toBe('var(--t-color-blue9)');
});

it('gives an explicit theme the accent palette it is asked for', () => {
  render(
    <ThemeProvider
      colorScheme="light"
      applyToRoot={false}
      theme={THEME_LIGHT}
      accentColor="red"
    >
      <AccentReadout />
    </ThemeProvider>,
  );

  expect(screen.getByLabelText('Accent')).toHaveTextContent(
    THEME_LIGHT.color.red9,
  );
});
