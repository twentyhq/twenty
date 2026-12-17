import { FrontComponentApplicationVariablesService } from 'src/engine/metadata-modules/front-component/services/front-component-application-variables.service';

jest.mock(
  'src/engine/core-modules/application/application-variable/application-variable.service',
  () => ({}),
);
jest.mock(
  'src/engine/core-modules/application/application-variable/user-application-variable-value.service',
  () => ({}),
);

it('shares concurrent variable reads within one application and user request', async () => {
  const getPublicEnvVariables = jest.fn(
    async ({ userWorkspaceId }: { userWorkspaceId: string }) => ({
      userWorkspaceId,
    }),
  );
  const service = new FrontComponentApplicationVariablesService(
    { getPublicEnvVariables: jest.fn().mockResolvedValue({}) } as never,
    { getPublicEnvVariables } as never,
  );
  const load = service.createPublicVariablesLoader('workspace', 'alice');

  await Promise.all([load('app'), load('other'), load('app')]);
  expect(getPublicEnvVariables).toHaveBeenCalledTimes(2);

  const next = service.createPublicVariablesLoader('workspace', 'bob');

  await expect(next('app')).resolves.toEqual({ userWorkspaceId: 'bob' });
});
