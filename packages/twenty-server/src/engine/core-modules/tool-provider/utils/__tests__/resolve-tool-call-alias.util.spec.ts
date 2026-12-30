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

  it('gives the role-wide access of update_role under its save_role names', () => {
    expect(
      resolveToolCallAlias({
        toolName: 'update_role',
        toolArguments: {
          id: 'role-id',
          canReadAllObjectRecords: true,
          canDestroyAllObjectRecords: false,
          canAccessAllTools: true,
        },
      }),
    ).toEqual({
      toolName: 'save_role',
      toolArguments: {
        id: 'role-id',
        canReadAllRecords: true,
        canDestroyAllRecords: false,
        canAccessAllTools: true,
      },
    });
  });

  it('leaves current tools unchanged', () => {
    const toolArguments = { objects: [] };

    expect(
      resolveToolCallAlias({ toolName: 'create_objects', toolArguments }),
    ).toEqual({ toolName: 'create_objects', toolArguments });
  });

  it('adds the status an old activation tool implied', () => {
    expect(
      resolveToolCallAlias({
        toolName: 'deactivate_workflow_version',
        toolArguments: { coreWorkflowVersionId: 'version-id' },
      }),
    ).toEqual({
      toolName: 'update_workflow',
      toolArguments: {
        coreWorkflowVersionId: 'version-id',
        status: 'DEACTIVATED',
      },
    });
  });

  it('drops the arguments the new tool no longer takes', () => {
    expect(
      resolveToolCallAlias({
        toolName: 'create_complete_workflow',
        toolArguments: { name: 'Onboarding', description: 'Welcome emails' },
      }),
    ).toEqual({
      toolName: 'save_workflow',
      toolArguments: { name: 'Onboarding' },
    });
  });

  it.each([
    ['preview_campaign_send', { campaignId: 'campaign-id' }, true],
    [
      'send_campaign_test',
      { campaignId: 'campaign-id', toAddress: 'test@example.com' },
      false,
    ],
  ])(
    'maps the old campaignId of %s to id and pins dryRun',
    (toolName, toolArguments, dryRun) => {
      const { campaignId, ...otherArguments } = toolArguments;

      expect(
        resolveToolCallAlias({
          toolName,
          toolArguments: { ...toolArguments, dryRun: !dryRun },
        }),
      ).toEqual({
        toolName: 'send_campaign',
        toolArguments: { ...otherArguments, id: campaignId, dryRun },
      });
    },
  );

  it('keeps id when an old campaign tool is already called with it', () => {
    expect(
      resolveToolCallAlias({
        toolName: 'preview_campaign_send',
        toolArguments: { id: 'campaign-id' },
      }),
    ).toEqual({
      toolName: 'send_campaign',
      toolArguments: { id: 'campaign-id', dryRun: true },
    });
  });
});
