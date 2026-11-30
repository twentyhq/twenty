import { isCoreWorkflowVersionActivatable } from '@/object-core/workflows/utils/isCoreWorkflowVersionActivatable';

describe('isCoreWorkflowVersionActivatable', () => {
  it('allows a draft', () => {
    expect(
      isCoreWorkflowVersionActivatable({
        coreWorkflowVersion: { id: 'draft', status: 'DRAFT' },
        lastPublishedVersionId: 'published',
      }),
    ).toBe(true);
  });

  it('allows only the last published version once deactivated', () => {
    expect(
      isCoreWorkflowVersionActivatable({
        coreWorkflowVersion: { id: 'published', status: 'DEACTIVATED' },
        lastPublishedVersionId: 'published',
      }),
    ).toBe(true);
    expect(
      isCoreWorkflowVersionActivatable({
        coreWorkflowVersion: { id: 'older', status: 'DEACTIVATED' },
        lastPublishedVersionId: 'published',
      }),
    ).toBe(false);
  });

  it('refuses active and archived versions', () => {
    expect(
      isCoreWorkflowVersionActivatable({
        coreWorkflowVersion: { id: 'published', status: 'ACTIVE' },
        lastPublishedVersionId: 'published',
      }),
    ).toBe(false);
    expect(
      isCoreWorkflowVersionActivatable({
        coreWorkflowVersion: { id: 'archived', status: 'ARCHIVED' },
        lastPublishedVersionId: 'published',
      }),
    ).toBe(false);
  });
});
