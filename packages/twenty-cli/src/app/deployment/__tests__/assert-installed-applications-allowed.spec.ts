import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  assertInstalledApplicationsAllowedOnTargetOrThrow,
  assertNoInstalledApplicationsOrThrow,
} from '@/app/deployment/assert-installed-applications-allowed';
import { fetchWorkspaceOrThrow } from '@/app/fetch-workspace-or-throw';
import { type ToolingBuild } from '@/app/types/tooling-result.type';
import { type ResolvedTarget } from '@/target/types/resolved-target.type';

vi.mock('@/app/fetch-workspace-or-throw', () => ({
  fetchWorkspaceOrThrow: vi.fn(),
}));

const APP_ID = '20202020-0000-4000-8000-000000000001';
const INSTALLED_APPLICATIONS = [
  { universalIdentifier: '20202020-0000-4000-8000-000000000003' },
];

const buildWith = (
  installedApplications: ToolingBuild['installedApplications'],
): ToolingBuild => ({
  buildId: 'build-id',
  contentHash: 'hash',
  application: { universalIdentifier: APP_ID, name: 'app', displayName: 'App' },
  manifestFormat: 'twenty-application',
  manifest: {},
  installedApplications,
  files: [],
});

const target: ResolvedTarget = {
  apiUrl: 'http://localhost:3000',
  bearerToken: 'token',
  credentialKind: 'apiKey',
  source: 'environment',
};
const signal = new AbortController().signal;

describe('assertNoInstalledApplicationsOrThrow', () => {
  it.each([undefined, []])('accepts %j', (installedApplications) => {
    expect(() =>
      assertNoInstalledApplicationsOrThrow({
        build: buildWith(installedApplications),
      }),
    ).not.toThrow();
  });

  it('refuses a project that lists installed applications', () => {
    expect(() =>
      assertNoInstalledApplicationsOrThrow({
        build: buildWith(INSTALLED_APPLICATIONS),
      }),
    ).toThrow(/only the workspace custom app can do/);
  });
});

describe('assertInstalledApplicationsAllowedOnTargetOrThrow', () => {
  beforeEach(() => {
    vi.mocked(fetchWorkspaceOrThrow).mockReset();
  });

  it('does not ask the workspace when the project lists no application', async () => {
    await assertInstalledApplicationsAllowedOnTargetOrThrow({
      build: buildWith([]),
      target,
      signal,
    });

    expect(fetchWorkspaceOrThrow).not.toHaveBeenCalled();
  });

  it('accepts the workspace custom app', async () => {
    vi.mocked(fetchWorkspaceOrThrow).mockResolvedValue({
      id: 'workspace-id',
      workspaceCustomApplication: { universalIdentifier: APP_ID.toUpperCase() },
    });

    await expect(
      assertInstalledApplicationsAllowedOnTargetOrThrow({
        build: buildWith(INSTALLED_APPLICATIONS),
        target,
        signal,
      }),
    ).resolves.toBeUndefined();
  });

  it('refuses any other app', async () => {
    vi.mocked(fetchWorkspaceOrThrow).mockResolvedValue({
      id: 'workspace-id',
      workspaceCustomApplication: {
        universalIdentifier: '20202020-0000-4000-8000-000000000002',
      },
    });

    await expect(
      assertInstalledApplicationsAllowedOnTargetOrThrow({
        build: buildWith(INSTALLED_APPLICATIONS),
        target,
        signal,
      }),
    ).rejects.toThrow(/only the workspace custom app can do/);
  });
});
