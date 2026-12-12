import { resolveToolCallAlias } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-call-alias.util';

describe('resolveToolCallAlias', () => {
  it('keeps the arguments of a renamed tool with the same shape', () => {
    expect(
      resolveToolCallAlias({
        toolName: 'create_many_field_metadata',
        toolArguments: { fields: [{ name: 'tier' }] },
      }),
    ).toEqual({
      toolName: 'create_fields',
      toolArguments: { fields: [{ name: 'tier' }] },
    });
  });

  it('wraps the arguments of a single-item tool in a one-item array', () => {
    expect(
      resolveToolCallAlias({
        toolName: 'update_object_metadata',
        toolArguments: { id: 'object-id', labelSingular: 'Deal' },
      }),
    ).toEqual({
      toolName: 'update_objects',
      toolArguments: { objects: [{ id: 'object-id', labelSingular: 'Deal' }] },
    });
  });

  it('nests the target side of an old relation under relationCreationPayload', () => {
    expect(
      resolveToolCallAlias({
        toolName: 'create_many_relation_fields',
        toolArguments: {
          relations: [
            {
              objectName: 'person',
              name: 'employer',
              label: 'Employer',
              type: 'MANY_TO_ONE',
              targetObjectName: 'company',
              targetFieldLabel: 'Employees',
              targetFieldIcon: 'IconUsers',
            },
          ],
        },
      }),
    ).toEqual({
      toolName: 'create_fields',
      toolArguments: {
        fields: [
          {
            objectName: 'person',
            name: 'employer',
            label: 'Employer',
            type: 'RELATION',
            relationCreationPayload: {
              type: 'MANY_TO_ONE',
              targetObjectName: 'company',
              targetFieldLabel: 'Employees',
              targetFieldIcon: 'IconUsers',
            },
          },
        ],
      },
    });
  });

  it('renames the view id argument of an old view child listing tool', () => {
    expect(
      resolveToolCallAlias({
        toolName: 'list_view_sorts',
        toolArguments: { viewId: 'view-id' },
      }),
    ).toEqual({ toolName: 'get_view', toolArguments: { id: 'view-id' } });
  });

  it('turns the column names of create_view into save_view columns', () => {
    expect(
      resolveToolCallAlias({
        toolName: 'create_view',
        toolArguments: {
          name: 'Pipeline',
          objectName: 'opportunity',
          fieldNames: ['name', 'amount'],
        },
      }),
    ).toEqual({
      toolName: 'save_view',
      toolArguments: {
        name: 'Pipeline',
        objectName: 'opportunity',
        fields: [{ fieldName: 'name' }, { fieldName: 'amount' }],
      },
    });
  });

  it('leaves current tools unchanged', () => {
    const toolArguments = { objects: [] };

    expect(
      resolveToolCallAlias({ toolName: 'create_objects', toolArguments }),
    ).toEqual({ toolName: 'create_objects', toolArguments });
  });
});
