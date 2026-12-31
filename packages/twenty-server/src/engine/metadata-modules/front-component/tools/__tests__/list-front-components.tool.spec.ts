import { ListFrontComponentsTool } from 'src/engine/metadata-modules/front-component/tools/list-front-components.tool';

const WORKSPACE_ID = 'workspace';

const buildFrontComponent = (id: string) => ({
  id,
  name: id,
  applicationId: `application-of-${id}`,
  isHeadless: false,
  widgetAvailability: [],
  sourceComponentPath: 'private/source.tsx',
});

describe('ListFrontComponentsTool', () => {
  it('should only list the components of the applications the caller can use', async () => {
    const frontComponents = [
      buildFrontComponent('reachable'),
      buildFrontComponent('unreachable'),
    ];
    const application = { id: 'calling-application' };
    const authContext = { workspace: { id: WORKSPACE_ID } };
    const filterReachable = jest.fn().mockResolvedValue([frontComponents[0]]);
    const tool = new ListFrontComponentsTool(
      { findAll: jest.fn().mockResolvedValue(frontComponents) } as never,
      { filterReachable } as never,
    );

    const { result } = await tool.execute({
      input: {},
      context: {
        workspaceId: WORKSPACE_ID,
        application: application as never,
        authContext: authContext as never,
      },
    });

    expect(filterReachable).toHaveBeenCalledTimes(1);
    expect(filterReachable).toHaveBeenCalledWith({
      items: frontComponents,
      authContext,
      callingApplication: application,
      operation: 'read',
    });
    expect(result).toEqual([
      {
        id: 'reachable',
        name: 'reachable',
        applicationId: 'application-of-reachable',
        isHeadless: false,
        widgetAvailability: [],
      },
    ]);
  });
});
