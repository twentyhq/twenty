import { type CurrentWorkspace } from '@/auth/states/currentWorkspaceState';
import { getViewKind } from '@/views/utils/getViewKind';

const currentWorkspace = {
  installedApplications: [
    { id: 'custom-app', universalIdentifier: 'custom' },
    { id: 'telegram-app', universalIdentifier: 'telegram' },
  ],
  workspaceCustomApplication: { id: 'custom-app' },
} as unknown as CurrentWorkspace;

describe('getViewKind', () => {
  it('should call a private view private even when an app owns it', () => {
    expect(
      getViewKind({
        view: { isPrivate: true, applicationId: 'telegram-app' },
        currentWorkspace,
      }),
    ).toBe('private');
  });

  it('should tell the views of an installed app apart', () => {
    expect(
      getViewKind({
        view: { isPrivate: false, applicationId: 'telegram-app' },
        currentWorkspace,
      }),
    ).toBe('app');
  });

  it('should call the views of the workspace itself workspace views', () => {
    expect(
      getViewKind({
        view: { isPrivate: false, applicationId: 'custom-app' },
        currentWorkspace,
      }),
    ).toBe('workspace');
    expect(
      getViewKind({
        view: { isPrivate: false, applicationId: undefined },
        currentWorkspace,
      }),
    ).toBe('workspace');
  });
});
