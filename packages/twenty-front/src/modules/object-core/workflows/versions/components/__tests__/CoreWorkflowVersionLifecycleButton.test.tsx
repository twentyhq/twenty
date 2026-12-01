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

jest.mock('@/object-core/workflows/hooks/useCoreWorkflowForShowPage', () => ({
  useCoreWorkflowForShowPage: () => ({
    coreWorkflow: { lastPublishedVersionId: 'last-published' },
    versions: [],
  }),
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
  });

  it('deactivates the active version', async () => {
    renderButton({
      coreWorkflowVersionId: 'last-published',
      status: CoreWorkflowVersionStatus.ACTIVE,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Deactivate' }));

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

    expect(mockActivateWorkflowVersion).toHaveBeenCalledWith({
      workflowVersionId: 'last-published',
    });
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
