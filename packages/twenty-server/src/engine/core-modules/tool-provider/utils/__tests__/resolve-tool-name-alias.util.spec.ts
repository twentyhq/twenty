import {
  resolveToolCallAlias,
  resolveToolNameAlias,
} from 'src/engine/core-modules/tool-provider/utils/resolve-tool-name-alias.util';

describe('resolveToolNameAlias', () => {
  it('maps a renamed tool to its current name', () => {
    expect(resolveToolNameAlias('get_views')).toBe('list_views');
    expect(resolveToolNameAlias('create_field_metadata')).toBe('create_fields');
  });

  it('leaves current names unchanged', () => {
    expect(resolveToolNameAlias('list_views')).toBe('list_views');
  });

  it('ignores inherited object keys', () => {
    expect(resolveToolNameAlias('toString')).toBe('toString');
  });
});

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

  it('renames the array argument of an old many-item tool', () => {
    expect(
      resolveToolCallAlias({
        toolName: 'create_many_view_sorts',
        toolArguments: { sorts: [{ viewId: 'view-id', fieldName: 'name' }] },
      }),
    ).toEqual({
      toolName: 'create_view_sorts',
      toolArguments: {
        viewSorts: [{ viewId: 'view-id', fieldName: 'name' }],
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
