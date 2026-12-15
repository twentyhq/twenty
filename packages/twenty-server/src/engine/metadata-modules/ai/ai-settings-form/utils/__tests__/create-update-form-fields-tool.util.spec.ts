import { createUpdateFormFieldsTool } from 'src/engine/metadata-modules/ai/ai-settings-form/utils/create-update-form-fields-tool.util';

const FIELD_ID = '20202020-0000-4000-8000-000000000001';

const buildTool = ({
  errorFieldOptions = [{ value: FIELD_ID, label: 'Amount' }],
}: {
  errorFieldOptions?: { value: string; label: string }[];
} = {}) => {
  const onUpdate = jest.fn();
  const tool = createUpdateFormFieldsTool({
    editableFields: [
      {
        name: 'expression',
        label: 'Condition',
        type: 'TEXT',
        isNullable: false,
      },
      {
        name: 'errorFieldMetadataId',
        label: 'Show on',
        type: 'SELECT',
        isNullable: true,
        options: errorFieldOptions,
      },
    ],
    isAutoSaved: false,
    onUpdate,
  });

  return { tool, onUpdate };
};

describe('createUpdateFormFieldsTool', () => {
  it('should accept values for editable fields only', () => {
    const { tool } = buildTool();

    expect(
      tool.inputSchema.safeParse({
        expression: 'isDefined(amount)',
        errorFieldMetadataId: FIELD_ID,
      }).success,
    ).toBe(true);
    expect(tool.inputSchema.safeParse({ isActive: false }).success).toBe(false);
  });

  it('should accept only select options, or null on a nullable field', () => {
    const { tool } = buildTool();

    expect(
      tool.inputSchema.safeParse({ errorFieldMetadataId: null }).success,
    ).toBe(true);
    expect(
      tool.inputSchema.safeParse({ errorFieldMetadataId: 'unknown' }).success,
    ).toBe(false);
    expect(tool.inputSchema.safeParse({ expression: null }).success).toBe(
      false,
    );
  });

  it('should accept only null on a nullable select with no options', () => {
    const { tool } = buildTool({ errorFieldOptions: [] });

    expect(
      tool.inputSchema.safeParse({ errorFieldMetadataId: null }).success,
    ).toBe(true);
    expect(
      tool.inputSchema.safeParse({ errorFieldMetadataId: FIELD_ID }).success,
    ).toBe(false);
  });

  it('should hand the passed fields to the form', async () => {
    const { tool, onUpdate } = buildTool();

    expect(
      await tool.execute({ expression: 'true', errorFieldMetadataId: null }),
    ).toMatchObject({ success: true });
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith({
      expression: 'true',
      errorFieldMetadataId: null,
    });
  });

  it('should clear a nullable field given an empty value', async () => {
    const { tool, onUpdate } = buildTool();

    await tool.execute({ errorFieldMetadataId: '' });

    expect(onUpdate).toHaveBeenCalledTimes(1);

    expect(onUpdate).toHaveBeenCalledWith({ errorFieldMetadataId: null });
  });

  it('should tell the model an icon field takes a Tabler icon name', () => {
    const tool = createUpdateFormFieldsTool({
      editableFields: [
        { name: 'icon', label: 'Icon', type: 'ICON', isNullable: false },
      ],
      isAutoSaved: false,
      onUpdate: jest.fn(),
    });

    expect(tool.inputSchema.shape.icon.description).toContain(
      'Tabler icon name',
    );
  });

  it('should ask for a fitting icon only on a form the person saves', () => {
    const [manuallySavedTool, autoSavedTool] = [false, true].map(
      (isAutoSaved) =>
        createUpdateFormFieldsTool({
          editableFields: [
            { name: 'icon', label: 'Icon', type: 'ICON', isNullable: false },
          ],
          isAutoSaved,
          onUpdate: jest.fn(),
        }),
    );

    expect(manuallySavedTool.inputSchema.shape.icon.description).toContain(
      'Whenever you fill or rename the form',
    );
    expect(autoSavedTool.inputSchema.shape.icon.description).not.toContain(
      'Whenever you fill or rename the form',
    );
    expect(autoSavedTool.description).toContain('They are saved right away.');
  });

  it('should accept a list of labels with one of the listed colors', () => {
    const tool = createUpdateFormFieldsTool({
      editableFields: [
        {
          name: 'options',
          label: 'Options',
          type: 'LIST',
          isNullable: false,
          itemColors: ['green', 'red'],
        },
      ],
      isAutoSaved: false,
      onUpdate: jest.fn(),
    });

    expect(
      tool.inputSchema.safeParse({
        options: [{ label: 'Won', color: 'green' }, { label: 'Lost' }],
      }).success,
    ).toBe(true);
    expect(
      tool.inputSchema.safeParse({
        options: [{ label: 'Won', color: 'gold' }],
      }).success,
    ).toBe(false);
    expect(
      tool.inputSchema.safeParse({ options: [{ label: ' ' }] }).success,
    ).toBe(false);
    expect(tool.inputSchema.shape.options.description).toContain(
      'Item colors: green, red.',
    );
  });

  it('should accept a selection of the listed options', () => {
    const tool = createUpdateFormFieldsTool({
      editableFields: [
        {
          name: 'fields',
          label: 'Fields',
          type: 'MULTI_SELECT',
          isNullable: false,
          options: [
            { value: 'name', label: 'Name' },
            { value: 'city', label: 'City' },
          ],
        },
      ],
      isAutoSaved: false,
      onUpdate: jest.fn(),
    });

    expect(
      tool.inputSchema.safeParse({ fields: ['city', 'name'] }).success,
    ).toBe(true);
    expect(tool.inputSchema.safeParse({ fields: [] }).success).toBe(true);
    expect(tool.inputSchema.safeParse({ fields: ['country'] }).success).toBe(
      false,
    );
  });

  it('should fail when no field is passed', async () => {
    const { tool, onUpdate } = buildTool();

    expect(await tool.execute({})).toMatchObject({ success: false });
    expect(onUpdate).not.toHaveBeenCalled();
  });
});
