import { Test, type TestingModule } from '@nestjs/testing';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { ViewQueryParamsService } from 'src/engine/metadata-modules/view/services/view-query-params.service';
import { AddPeopleToMessageListJobService } from 'src/modules/emailing/services/add-people-to-message-list-job.service';
import { CreateMessageListMembersTool } from 'src/modules/emailing/tools/create-message-list-members.tool';

describe('CreateMessageListMembersTool', () => {
  let tool: CreateMessageListMembersTool;
  let triggerAddPeopleToMessageListJob: jest.Mock;
  let resolveViewToQueryParams: jest.Mock;

  const messageListId = '20202020-0000-4000-8000-000000000001';
  const viewId = '20202020-0000-4000-8000-000000000002';
  const authContext = {
    type: 'user',
    workspace: { id: 'workspace-1' },
    userWorkspaceId: 'user-workspace-1',
  } as WorkspaceAuthContext;
  const context: ToolContext = { workspaceId: 'workspace-1', authContext };

  beforeEach(async () => {
    triggerAddPeopleToMessageListJob = jest
      .fn()
      .mockResolvedValue({ jobId: 'job-1' });
    resolveViewToQueryParams = jest.fn();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateMessageListMembersTool,
        {
          provide: AddPeopleToMessageListJobService,
          useValue: { triggerAddPeopleToMessageListJob },
        },
        {
          provide: ViewQueryParamsService,
          useValue: { resolveViewToQueryParams },
        },
      ],
    }).compile();

    tool = module.get(CreateMessageListMembersTool);
  });

  it('should add the people a person view shows', async () => {
    resolveViewToQueryParams.mockResolvedValue({
      objectNameSingular: 'person',
      filter: { city: { eq: 'Paris' } },
    });

    const output = await tool.execute({
      input: { messageListId, viewId },
      context,
    });

    expect(output).toMatchObject({
      success: true,
      result: { messageListId, jobId: 'job-1' },
    });
    expect(resolveViewToQueryParams).toHaveBeenCalledTimes(1);
    expect(resolveViewToQueryParams).toHaveBeenCalledWith({
      viewId,
      workspaceId: 'workspace-1',
      currentWorkspaceMemberId: undefined,
    });
    expect(triggerAddPeopleToMessageListJob).toHaveBeenCalledTimes(1);
    expect(triggerAddPeopleToMessageListJob).toHaveBeenCalledWith({
      messageListId,
      personFilter: { city: { eq: 'Paris' } },
      authContext,
    });
  });

  it('should refuse a view of another object', async () => {
    resolveViewToQueryParams.mockResolvedValue({
      objectNameSingular: 'company',
      filter: {},
    });

    const output = await tool.execute({
      input: { messageListId, viewId },
      context,
    });

    expect(output).toMatchObject({
      success: false,
      error: `View ${viewId} does not show people`,
    });
    expect(resolveViewToQueryParams).toHaveBeenCalledTimes(1);
    expect(triggerAddPeopleToMessageListJob).not.toHaveBeenCalled();
  });

  it('should refuse both a filter and a view', async () => {
    const output = await tool.execute({
      input: { messageListId, viewId, personFilter: {} },
      context,
    });

    expect(output).toMatchObject({
      success: false,
      error: 'Give exactly one of personFilter or viewId',
    });
    expect(resolveViewToQueryParams).not.toHaveBeenCalled();
    expect(triggerAddPeopleToMessageListJob).not.toHaveBeenCalled();
  });
});
