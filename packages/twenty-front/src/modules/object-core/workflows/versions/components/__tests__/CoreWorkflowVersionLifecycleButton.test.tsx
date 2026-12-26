import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { CoreWorkflowVersionLifecycleButton } from '@/object-core/workflows/versions/components/CoreWorkflowVersionLifecycleButton';
import { CoreWorkflowVersionStatus } from '~/generated/graphql';
import { messages } from '~/locales/generated/en';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const mockActivateWorkflowVersion = jest.fn();
const mockDeactivateWorkflowVersion = jest.fn();
const mockEnqueueToast = jest.fn();

let mockIsApplicationManaged = false;
let mockIsWorkflowLoaded = true;

jest.mock('@apollo/client/react', () => ({
  useQuery: () => ({
    data: mockIsWorkflowLoaded
      ? {
          coreWorkflow: {
            lastPublishedCoreWorkflowVersionId: 'last-published',
            applicationId: 'application',
          },
        }
      : undefined,
  }),
}));
jest.mock('@/object-metadata/hooks/useApolloCoreClient', () => ({
  useApolloCoreClient: () => ({}),
}));
jest.mock('@/applications/hooks/useIsThirdPartyApplication', () => ({
  useIsThirdPartyApplication: () => mockIsApplicationManaged,
}));
jest.mock('twenty-ui/components/feedback', () => ({
  useToast: () => ({ enqueueToast: mockEnqueueToast }),
}));
jest.mock('@/workflow/hooks/useActivateWorkflowVersion', () => ({
  useActivateWorkflowVersion: () => ({
    activateWorkflowVersion: mockActivateWorkflowVersion,
  }),
}));
jest.mock('@/workflow/hooks/useDeactivateWorkflowVersion', () => ({
  useDeactivateWorkflowVersion: () => ({
    deactivateWorkflowVersion: mockDeactivateWorkflowVersion,
  }),
}));

const renderButton = ({
  coreWorkflowVersionId,
  status,
}: {
  coreWorkflowVersionId: string;
  status: CoreWorkflowVersionStatus;
}) =>
  render(
    <I18nProvider i18n={i18n}>
      <CoreWorkflowVersionLifecycleButton
        workflowId="workflow"
        coreWorkflowVersionId={coreWorkflowVersionId}
        status={status}
      />
    </I18nProvider>,
  );

describe('CoreWorkflowVersionLifecycleButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsApplicationManaged = false;
    mockIsWorkflowLoaded = true;
  });

  it('deactivates the active version', async () => {
    renderButton({
      coreWorkflowVersionId: 'last-published',
      status: CoreWorkflowVersionStatus.ACTIVE,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Deactivate' }));

    expect(mockDeactivateWorkflowVersion).toHaveBeenCalledTimes(1);

    expect(mockDeactivateWorkflowVersion).toHaveBeenCalledWith({
      workflowVersionId: 'last-published',
    });
  });

  it('activates the last published version once deactivated', async () => {
    renderButton({
      coreWorkflowVersionId: 'last-published',
      status: CoreWorkflowVersionStatus.DEACTIVATED,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Activate' }));

    expect(mockActivateWorkflowVersion).toHaveBeenCalledTimes(1);

    expect(mockActivateWorkflowVersion).toHaveBeenCalledWith({
      coreWorkflowId: 'workflow',
      workflowVersionId: 'last-published',
    });
  });

  it('reports a failed deactivation', async () => {
    mockDeactivateWorkflowVersion.mockRejectedValueOnce(new Error('Failed'));

    renderButton({
      coreWorkflowVersionId: 'last-published',
      status: CoreWorkflowVersionStatus.ACTIVE,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Deactivate' }));

    expect(mockEnqueueToast).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Deactivate' })).toBeEnabled();
  });

  it('offers nothing until the workflow is loaded', () => {
    mockIsWorkflowLoaded = false;

    renderButton({
      coreWorkflowVersionId: 'last-published',
      status: CoreWorkflowVersionStatus.ACTIVE,
    });

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('offers nothing on a workflow managed by an installed application', () => {
    mockIsApplicationManaged = true;

    renderButton({
      coreWorkflowVersionId: 'last-published',
      status: CoreWorkflowVersionStatus.ACTIVE,
    });

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('offers nothing on versions the server cannot activate', () => {
    renderButton({
      coreWorkflowVersionId: 'older',
      status: CoreWorkflowVersionStatus.DEACTIVATED,
    });
    renderButton({
      coreWorkflowVersionId: 'archived',
      status: CoreWorkflowVersionStatus.ARCHIVED,
    });
    renderButton({
      coreWorkflowVersionId: 'draft',
      status: CoreWorkflowVersionStatus.DRAFT,
    });

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
