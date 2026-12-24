import { AppMenuItemIcon } from '@/applications/components/AppMenuItemIcon';
import { SidePanelGroup } from '@/side-panel/components/SidePanelGroup';
import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { useLingui } from '@lingui/react/macro';
import { WorkflowAiAgentPermissionsGrantRow } from './WorkflowAiAgentPermissionsGrantRow';

type WorkflowAiAgentPermissionsApplicationListProps = {
  applications: PermissionApplication[];
  enabledApplicationUniversalIdentifiers: string[];
  readonly: boolean;
  shouldShowDeleteButton?: boolean;
  onAddApplication?: (applicationUniversalIdentifier: string) => void;
  onDeleteApplication?: (applicationUniversalIdentifier: string) => void;
};

export const WorkflowAiAgentPermissionsApplicationList = ({
  applications,
  enabledApplicationUniversalIdentifiers,
  readonly,
  shouldShowDeleteButton = false,
  onAddApplication,
  onDeleteApplication,
}: WorkflowAiAgentPermissionsApplicationListProps) => {
  const { t } = useLingui();

  if (applications.length === 0) {
    return null;
  }

  return (
    <SidePanelGroup heading={t`Apps`}>
      {applications.map((application) => (
        <WorkflowAiAgentPermissionsGrantRow
          key={application.universalIdentifier}
          label={application.name}
          startIcon={<AppMenuItemIcon applicationId={application.id} />}
          isEnabled={enabledApplicationUniversalIdentifiers.includes(
            application.universalIdentifier,
          )}
          readonly={readonly}
          shouldShowDeleteButton={shouldShowDeleteButton}
          onAdd={() => onAddApplication?.(application.universalIdentifier)}
          onDelete={() =>
            onDeleteApplication?.(application.universalIdentifier)
          }
        />
      ))}
    </SidePanelGroup>
  );
};
