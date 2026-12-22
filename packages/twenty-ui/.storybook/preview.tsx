import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';

import { type Preview } from '@storybook/react-vite';
import '@ui/styles/base/reset.scss';
import '@ui/theme/theme-light.css';
import '@ui/theme/theme-dark.css';
import { ThemeProvider } from '@ui/theme';
import { waitForStorybookFontsLoaded } from '@ui/testing';

import { ICON_NAMES, isIconProp, madeOfDecorator } from './madeOfDecorator';
import './setupMonacoEnvironment';

// Prototype: Storybook edits a ReactNode prop as JSON, so a plain text needs
// quotes. Text props get a text field instead.
const textControlForNodes: NonNullable<
  Preview['argTypesEnhancers']
>[number] = ({ argTypes, initialArgs }) =>
  Object.fromEntries(
    Object.entries(argTypes).map(([name, argType]) => {
      const typeText = JSON.stringify(argType.type ?? {});
      const isNode =
        typeof initialArgs[name] === 'string' || typeText.includes('ReactNode');
      const control = argType.control;
      const isJson =
        control === undefined ||
        (typeof control === 'object' &&
          control !== null &&
          control.type === 'object');

      return [
        name,
        isNode && isJson ? { ...argType, control: { type: 'text' } } : argType,
      ];
    }),
  );

// Prototype: when a story has a list of { value, label } options, the props
// holding one of those values become a choice among them.
const choiceControlForValues: NonNullable<
  Preview['argTypesEnhancers']
>[number] = ({ argTypes, initialArgs }) => {
  const options: unknown = initialArgs.options;

  if (
    !Array.isArray(options) ||
    !options.every((option) => typeof option?.value === 'string')
  ) {
    return argTypes;
  }

  const control = {
    type: 'select' as const,
    labels: Object.fromEntries(
      options.map((option) => [option.value, String(option.label)]),
    ),
  };
  const values = options.map((option) => option.value);

  return Object.fromEntries(
    Object.entries(argTypes).map(([name, argType]) => [
      name,
      name === 'value' || name === 'defaultValue'
        ? { ...argType, control, options: values }
        : argType,
    ]),
  );
};

// Prototype: an icon prop becomes a choice among the icons of Twenty UI. A
// story's own icon is left untouched.
const iconControl: NonNullable<Preview['argTypesEnhancers']>[number] = ({
  argTypes,
}) =>
  Object.fromEntries(
    Object.entries(argTypes).map(([name, argType]) => [
      name,
      isIconProp(name)
        ? {
            ...argType,
            control: { type: 'select' as const },
            options: ICON_NAMES,
          }
        : argType,
    ]),
  );

const preview: Preview = {
  argTypesEnhancers: [textControlForNodes, choiceControlForValues, iconControl],
  tags: ['autodocs'],
  loaders: [waitForStorybookFontsLoaded],
  parameters: {
    a11y: {
      test: 'error',
      context: { exclude: ['[role="img"][data-variant="button"]'] },
    },
  },
  globalTypes: {
    colorScheme: {
      description: 'Color scheme applied by ThemeProvider',
      toolbar: {
        title: 'Color scheme',
        icon: 'circlehollow',
        items: [
          { value: 'light', title: 'Light', icon: 'sun' },
          { value: 'dark', title: 'Dark', icon: 'moon' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    colorScheme: 'light',
  },
  decorators: [
    madeOfDecorator,
    (Story, context) => {
      const colorScheme =
        context.globals.colorScheme === 'dark' ? 'dark' : 'light';

      return (
        <ThemeProvider colorScheme={colorScheme}>
          <Story />
        </ThemeProvider>
      );
    },
  ],
};

export default preview;
