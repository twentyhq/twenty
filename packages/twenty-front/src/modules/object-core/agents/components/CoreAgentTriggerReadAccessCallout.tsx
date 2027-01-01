import { useLingui } from '@lingui/react/macro';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Callout } from 'twenty-ui/components/feedback';
import { IconLock } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { getGrantsWithRecordOperation } from '@/ai/permissions/utils/getGrantsWithRecordOperation';
import { useCoreAgentRole } from '@/object-core/agents/hooks/useCoreAgentRole';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { canCoreAgentRoleReadObject } from '@/object-core/agents/utils/canCoreAgentRoleReadObject';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useObjectMetadataItemsThatCanHavePermission } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectMetadataItemsThatCanHavePermission';
import { getObjectDisabledOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectDisabledOperations';
import { useTriggersOfTarget } from '@/triggers/hooks/useTriggersOfTarget';

type CoreAgentTriggerReadAccessCalloutProps = {
  agent: Pick<CoreAgent, 'id' | 'roleId'>;
  isReadOnly: boolean;
};

const formatObjectLabels = (
  objectMetadataItems: Pick<EnrichedObjectMetadataItem, 'labelPlural'>[],
) => objectMetadataItems.map(({ labelPlural }) => labelPlural).join(', ');

export const CoreAgentTriggerReadAccessCallout = ({
  agent,
  isReadOnly,
}: CoreAgentTriggerReadAccessCalloutProps) => {
  const { t } = useLingui();
  const { role, savedRole, updateRole, canEditRole } = useCoreAgentRole(agent);
  const { triggers } = useTriggersOfTarget({ agentId: agent.id });
  const { objectMetadataItemsThatCanHavePermission } =
    useObjectMetadataItemsThatCanHavePermission();

  if (!isDefined(role) || !isDefined(savedRole)) {
    return null;
  }

  const triggerObjectMetadataIds = triggers.flatMap(({ isActive, settings }) =>
    isActive && settings.__typename === 'TriggerDatabaseEventSettings'
      ? [settings.objectMetadataId]
      : [],
  );

  const triggerObjectMetadataItems =
    objectMetadataItemsThatCanHavePermission.filter(({ id }) =>
      triggerObjectMetadataIds.includes(id),
    );

  const unreadableObjectMetadataItems = triggerObjectMetadataItems.filter(
    (objectMetadataItem) =>
      !canCoreAgentRoleReadObject({ role, objectMetadataItem }),
  );

  const icon = (
    <IconLock size={themeCssVariables.icon.size.md} aria-hidden={true} />
  );

  if (isNonEmptyArray(unreadableObjectMetadataItems)) {
    const objectLabels = formatObjectLabels(unreadableObjectMetadataItems);

    const canGrantAccess =
      !isReadOnly &&
      canEditRole &&
      unreadableObjectMetadataItems.every(
        (objectMetadataItem) =>
          !getObjectDisabledOperations(objectMetadataItem).includes(
            'canReadAllRecords',
          ),
      );

    const handleGrantAccess = () =>
      updateRole((currentRole) =>
        unreadableObjectMetadataItems.reduce(
          (grants, { universalIdentifier }) =>
            getGrantsWithRecordOperation({
              grants,
              operation: 'canReadAllRecords',
              isEnabled: true,
              objectUniversalIdentifier: universalIdentifier,
            }),
          currentRole,
        ),
      );

    return (
      <Callout
        status="warning"
        icon={icon}
        title={t`This agent can't see ${objectLabels}`}
        description={
          canGrantAccess
            ? t`Its triggers on these records may not run. Giving access lets it see all of them.`
            : t`Its triggers on these records may not run until its role gives it access.`
        }
        action={
          canGrantAccess ? (
            <Callout.Action type="button" onClick={handleGrantAccess}>
              {t`Give read access`}
            </Callout.Action>
          ) : undefined
        }
        fullWidth
      />
    );
  }

  const unsavedObjectMetadataItems = triggerObjectMetadataItems.filter(
    (objectMetadataItem) =>
      !canCoreAgentRoleReadObject({ role: savedRole, objectMetadataItem }),
  );

  if (!isNonEmptyArray(unsavedObjectMetadataItems)) {
    return null;
  }

  const unsavedObjectLabels = formatObjectLabels(unsavedObjectMetadataItems);

  return (
    <Callout
      status="info"
      icon={icon}
      title={t`Save to let this agent see ${unsavedObjectLabels}`}
      description={t`Its triggers on these records may not run until you save.`}
      fullWidth
    />
  );
};
