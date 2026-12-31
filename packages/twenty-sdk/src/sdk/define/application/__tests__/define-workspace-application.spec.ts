import { vi } from 'vitest';

import {
  defineWorkspaceApplication,
  getWorkspaceApplicationUniversalIdentifier,
  type WorkspaceApplicationConfig,
} from '@/sdk/define';

const UNIVERSAL_IDENTIFIER = 'a9faf5f8-cf7e-4f24-9d37-fd523c30febe';
const CONFIG = { displayName: 'Workspace app', description: 'Our workspace' };

describe('defineWorkspaceApplication', () => {
  beforeEach(() => {
    vi.stubEnv(
      'TWENTY_WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER',
      UNIVERSAL_IDENTIFIER,
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('should use the identifier given by the CLI', () => {
    const result = defineWorkspaceApplication(CONFIG);

    expect(result.success).toBe(true);
    expect(result.config).toMatchObject({
      ...CONFIG,
      universalIdentifier: UNIVERSAL_IDENTIFIER,
    });
    expect(getWorkspaceApplicationUniversalIdentifier()).toBe(
      UNIVERSAL_IDENTIFIER,
    );
  });

  it.each([
    ['universalIdentifier', 'takes no universalIdentifier'],
    ['category', 'does not support `category`'],
    ['billing', 'does not support `billing`'],
  ])('should refuse %s', (property, message) => {
    const config: WorkspaceApplicationConfig = {
      ...CONFIG,
      [property]: UNIVERSAL_IDENTIFIER,
    };
    const result = defineWorkspaceApplication(config);

    expect(result.success).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([expect.stringContaining(message)]),
    );
  });

  it('should throw when no identifier was given', () => {
    vi.stubEnv('TWENTY_WORKSPACE_APPLICATION_UNIVERSAL_IDENTIFIER', undefined);

    expect(getWorkspaceApplicationUniversalIdentifier).toThrow(
      'The workspace application has no identifier here',
    );
  });
});
