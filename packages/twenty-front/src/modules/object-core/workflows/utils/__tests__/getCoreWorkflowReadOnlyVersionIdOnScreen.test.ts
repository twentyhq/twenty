import { getCoreWorkflowReadOnlyVersionIdOnScreen } from '@/object-core/workflows/utils/getCoreWorkflowReadOnlyVersionIdOnScreen';

describe('getCoreWorkflowReadOnlyVersionIdOnScreen', () => {
  it('returns the version opened on the workflow page', () => {
    expect(
      getCoreWorkflowReadOnlyVersionIdOnScreen({
        pathname: '/workflow/workflow-id',
        search: '?version=version-id',
        coreWorkflowId: 'workflow-id',
      }),
    ).toBe('version-id');
  });

  it('ignores the editable view of the workflow page', () => {
    expect(
      getCoreWorkflowReadOnlyVersionIdOnScreen({
        pathname: '/workflow/workflow-id',
        search: '',
        coreWorkflowId: 'workflow-id',
      }),
    ).toBeUndefined();
  });

  it('ignores another workflow and other pages', () => {
    expect(
      getCoreWorkflowReadOnlyVersionIdOnScreen({
        pathname: '/workflow/other-workflow-id',
        search: '?version=version-id',
        coreWorkflowId: 'workflow-id',
      }),
    ).toBeUndefined();
    expect(
      getCoreWorkflowReadOnlyVersionIdOnScreen({
        pathname: '/workflows',
        search: '?version=version-id',
        coreWorkflowId: 'workflow-id',
      }),
    ).toBeUndefined();
  });
});
