import { isString } from '@sniptt/guards';

import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

type TestForm = {
  values: {
    name: string;
    description?: string;
    color: string | null;
    count: number;
    secret?: string;
    total?: string;
  };
  colors: string[];
  hasTotal?: boolean;
};

const buildIntegration = ({
  onUpdate = jest.fn(),
  hasTotal = false,
  isValueAccepted,
}: {
  onUpdate?: jest.Mock;
  hasTotal?: boolean;
  isValueAccepted?: (
    key: keyof TestForm['values'],
    update: Partial<TestForm['values']>,
  ) => boolean;
} = {}) =>
  buildSettingsFormAiIntegration<TestForm>({
    definition: {
      name: {
        label: { id: 'name', message: 'Name' },
        ai: { type: 'TEXT', isNullable: false },
      },
      description: {
        label: { id: 'description', message: 'Description' },
        ai: { type: 'TEXT', isNullable: true },
      },
      color: {
        label: { id: 'color', message: 'Color' },
        ai: {
          type: 'SELECT',
          isNullable: true,
          getOptions: ({ colors }) =>
            colors.map((color) => ({ value: color, label: color })),
          toAiValue: (color) => color,
          fromAiValue: (color) => (isString(color) ? color : null),
        },
      },
      count: {
        label: { id: 'count', message: 'Count' },
        ai: {
          type: 'TEXT',
          isNullable: false,
          toAiValue: String,
          fromAiValue: (count) =>
            Number.isNaN(Number(count)) ? undefined : Number(count),
        },
      },
      secret: {
        label: { id: 'secret', message: 'Secret' },
        ai: 'NOT_FILLED',
      },
      total: {
        label: { id: 'total', message: 'Total' },
        ai: {
          type: 'TEXT',
          isNullable: false,
          isAvailable: ({ hasTotal }) => hasTotal === true,
        },
      },
    },
    form: {
      values: { name: 'Deals', color: null, count: 2, secret: 'hidden' },
      colors: ['red', 'blue'],
      hasTotal,
    },
    formType: SettingsFormAiFormType.OBJECT,
    examplePrompt: '',
    validationErrors: [],
    context: {},
    isValueAccepted,
    onUpdate,
  });

describe('buildSettingsFormAiIntegration', () => {
  it('should give the AI every field it fills, with its value', () => {
    const { editableFields, values } = buildIntegration();

    expect(editableFields.map(({ name, label }) => [name, label])).toEqual([
      ['name', 'Name'],
      ['description', 'Description'],
      ['color', 'Color'],
      ['count', 'Count'],
    ]);
    expect(editableFields[2].options).toEqual([
      { value: 'red', label: 'red' },
      { value: 'blue', label: 'blue' },
    ]);
    expect(values).toEqual({
      name: 'Deals',
      description: null,
      color: null,
      count: '2',
    });
  });

  it('should convert what the AI fills into form values', () => {
    const onUpdate = jest.fn();

    buildIntegration({ onUpdate }).onUpdate({
      name: 'Leads',
      color: 'red',
      count: '3',
    });

    expect(onUpdate).toHaveBeenCalledWith({
      name: 'Leads',
      color: 'red',
      count: 3,
    });
  });

  it('should clear only the fields that can be empty', () => {
    const onUpdate = jest.fn();

    expect(
      buildIntegration({ onUpdate }).onUpdate({
        name: null,
        description: null,
        color: null,
        count: 'many',
      }),
    ).toEqual({ appliedFieldNames: ['description', 'color'] });
    expect(onUpdate).toHaveBeenCalledWith({ description: '', color: null });
  });

  it('should only apply the values the form accepts', () => {
    const onUpdate = jest.fn();

    expect(
      buildIntegration({
        onUpdate,
        isValueAccepted: (key, update) =>
          key !== 'count' || update.name === 'Deals',
      }).onUpdate({ name: 'Leads', count: '3' }),
    ).toEqual({ appliedFieldNames: ['name'] });
    expect(onUpdate).toHaveBeenCalledWith({ name: 'Leads' });
  });

  it('should leave out a field the form does not show', () => {
    const onUpdate = jest.fn();
    const hidden = buildIntegration({ onUpdate });

    expect(hidden.values).not.toHaveProperty('total');
    expect(hidden.onUpdate({ total: '12' })).toEqual({ appliedFieldNames: [] });
    expect(onUpdate).not.toHaveBeenCalled();

    const shown = buildIntegration({ onUpdate, hasTotal: true });

    expect(shown.values).toHaveProperty('total');
    shown.onUpdate({ total: '12' });
    expect(onUpdate).toHaveBeenLastCalledWith({ total: '12' });
  });

  it('should ignore a field the AI does not fill', () => {
    const onUpdate = jest.fn();

    expect(
      buildIntegration({ onUpdate }).onUpdate({
        secret: 'other',
        unknown: 'value',
      }),
    ).toEqual({ appliedFieldNames: [] });
    expect(onUpdate).not.toHaveBeenCalled();
  });
});
