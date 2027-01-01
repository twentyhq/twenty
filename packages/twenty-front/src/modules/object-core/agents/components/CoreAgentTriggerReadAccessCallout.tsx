import { useLingui } from '@lingui/react/macro';
import { type RoleManifest } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Callout } from 'twenty-ui/components/feedback';
import { IconLock } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { getGrantsWithRecordOperation } from '@/ai/permissions/utils/getGrantsWithRecordOperation';
import { useCoreAgentRole } from '@/object-core/agents/hooks/useCoreAgentRole';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { canCoreAgentRoleReadObject } from '@/object-core/agents/utils/canCoreAgentRoleReadObject';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useTriggersOfTarget } from '@/triggers/hooks/useTriggersOfTarget';

type CoreAgentTriggerReadAccessCalloutProps = {
  agent: Pick<CoreAgent, 'id' | 'roleId'>;
  isReadOnly: boolean;
};

const formatObjectLabels = (
  objectMetadataItems: Pick<EnrichedObjectMetadataItem, 'labelPlural'>[],
) => objectMetadataItems.map(({ labelPlural }) => labelPlural).join(', ');

const getRoleWithReadAccess = ({
  role,
  objectMetadataItems,
}: {
  role: RoleManifest;
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'universalIdentifier'
  >[];
}) =>
  objectMetadataItems.reduce<RoleManifest>(
    (grants, { universalIdentifier }) =>
      getGrantsWithRecordOperation({
        grants,
        operation: 'canReadAllRecords',
        isEnabled: true,
        objectUniversalIdentifier: universalIdentifier,
      }),
    role,
  );

export const CoreAgentTriggerReadAccessCallout = ({
  agent,
  isReadOnly,
}: CoreAgentTriggerReadAccessCalloutProps) => {
  const { t } = useLingui();
  const { role, savedRole, updateRole, canEditRole } = useCoreAgentRole(agent);
  const { triggers } = useTriggersOfTarget({ agentId: agent.id });
  const { activeObjectMetadataItems } = useFilteredObjectMetadataItems();

  if (!isDefined(role) || !isDefined(savedRole)) {
    return null;
  }

  const triggerObjectMetadataIds = triggers.flatMap(({ isActive, settings }) =>
    isActive && settings.__typename === 'TriggerDatabaseEventSettings'
      ? [settings.objectMetadataId]
      : [],
  );

  const triggerObjectMetadataItems = activeObjectMetadataItems.filter(
    ({ id }) => triggerObjectMetadataIds.includes(id),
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

    const grantableObjectMetadataItems =
      isReadOnly || !canEditRole
        ? []
        : unreadableObjectMetadataItems.filter(
            (objectMetadataItem) =>
              objectMetadataItem.isUIEditable &&
              canCoreAgentRoleReadObject({
                role: getRoleWithReadAccess({
                  role,
                  objectMetadataItems: [objectMetadataItem],
                }),
                objectMetadataItem,
              }),
          );
    const canGrantAccess = isNonEmptyArray(grantableObjectMetadataItems);
    const grantableObjectLabels = formatObjectLabels(
      grantableObjectMetadataItems,
    );

    const handleGrantAccess = () =>
      updateRole((currentRole) =>
        getRoleWithReadAccess({
          role: currentRole,
          objectMetadataItems: grantableObjectMetadataItems,
        }),
      );

    return (
      <Callout
        status="warning"
        icon={icon}
        title={t`This agent can't see ${objectLabels}`}
        description={
          canGrantAccess
            ? t`Its triggers on these records may not run. Giving access lets it see all ${grantableObjectLabels}.`
            : t`Its triggers on these records may not run until it can see them.`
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
