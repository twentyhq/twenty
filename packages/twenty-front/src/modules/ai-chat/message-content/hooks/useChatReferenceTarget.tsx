import { type ChatReferenceIdentity } from 'twenty-shared/ai';
import { isNonEmptyString } from '@sniptt/guards';
import { type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppPath, SettingsPath } from 'twenty-shared/types';
import {
  assertUnreachable,
  getAppPath,
  getSettingsPath,
  isDefined,
} from 'twenty-shared/utils';
import { IconApps, IconLock } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { useTheme } from 'twenty-ui/theme';

import { CHAT_REFERENCE_PERMISSION_FLAG_BY_KIND } from '@/ai-chat/message-content/constants/ChatReferencePermissionFlagByKind';
import { useOpenSettingsPage } from '@/ai-chat/message-content/hooks/useOpenSettingsPage';
import { useIsAiChatArtifactSurface } from '@/ai-chat/hooks/useIsAiChatArtifactSurface';
import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { objectMetadataItemsByIdMapSelector } from '@/object-metadata/states/objectMetadataItemsByIdMapSelector';
import { getLinkToShowPage } from '@/object-metadata/utils/getLinkToShowPage';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { useOpenRoutedPageInSidePanel } from '@/side-panel/routing/hooks/useOpenRoutedPageInSidePanel';
import { DEFAULT_SKILL_ICON } from '@/skill-suggestion/constants/DefaultSkillIcon';
import { useSkillIcon } from '@/skill-suggestion/hooks/useSkillIcon';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useViewById } from '@/views/hooks/useViewById';

const PROPOSED_OBJECT_METADATA_ICON = 'IconListNumbers';
const PROPOSED_FIELD_METADATA_ICON = 'IconTag';

type ChatReferenceDestination = {
  path: string | undefined;
  leftComponent: ReactNode;
};

type ChatReferenceTarget = ChatReferenceDestination & {
  to: string | undefined;
  onClick: (() => void) | undefined;
};

export const useChatReferenceTarget = (
  reference: ChatReferenceIdentity & { displayName: string; linkPath?: string },
): ChatReferenceTarget | null => {
  const theme = useTheme();
  const { getIcon } = useIcons();
  const isAiChatArtifactSurface = useIsAiChatArtifactSurface();
  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const { openRoutedPageInSidePanel } = useOpenRoutedPageInSidePanel();
  const navigate = useNavigate();
  const { openSettingsPage } = useOpenSettingsPage();
  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);
  const requiredPermissionFlag =
    CHAT_REFERENCE_PERMISSION_FLAG_BY_KIND[reference.kind];
  const hasPermission =
    !isDefined(requiredPermissionFlag) ||
    permissionFlagMap[requiredPermissionFlag];
  const objectMetadataItem = useAtomFamilySelectorValue(
    objectMetadataItemFamilySelector,
    {
      objectName:
        'objectNameSingular' in reference ? reference.objectNameSingular : '',
      objectNameType: 'singular',
    },
  );
  const objectMetadataItemsByIdMap = useAtomStateValue(
    objectMetadataItemsByIdMapSelector,
  );
  const { view } = useViewById(
    reference.kind === 'view' ? reference.viewId : null,
  );
  const skillIcon = useSkillIcon(
    reference.kind === 'skill' ? reference.skillId : null,
  );

  const iconSize = theme.icon.size.sm;
  const iconStroke = theme.icon.stroke.sm;

  const resolveDestination = (): ChatReferenceDestination | null => {
    switch (reference.kind) {
      case 'record': {
        if (
          !isDefined(objectMetadataItem) ||
          !isNonEmptyString(reference.recordId)
        ) {
          return null;
        }

        const recordPath = getLinkToShowPage(reference.objectNameSingular, {
          id: reference.recordId,
        });

        return {
          path: isNonEmptyString(recordPath) ? recordPath : undefined,
          leftComponent: (
            <Avatar
              name={reference.displayName}
              colorSeed={reference.recordId}
              shape="circle"
              src=""
              size="sm"
              imageProps={{ alt: '' }}
            />
          ),
        };
      }
      case 'records': {
        const recordsObjectMetadataItem = objectMetadataItemsByIdMap.get(
          reference.objectMetadataId,
        );

        if (!isDefined(recordsObjectMetadataItem)) {
          return null;
        }

        return {
          path: getAppPath(AppPath.RecordIndexPage, {
            objectNamePlural: recordsObjectMetadataItem.namePlural,
          }),
          leftComponent: (
            <ObjectMetadataIcon
              objectMetadataItem={recordsObjectMetadataItem}
              size={iconSize}
              stroke={iconStroke}
            />
          ),
        };
      }
      case 'object': {
        const ObjectIcon = getIcon(
          objectMetadataItem?.icon ?? PROPOSED_OBJECT_METADATA_ICON,
        );

        return {
          path: isDefined(objectMetadataItem)
            ? getSettingsPath(SettingsPath.ObjectDetail, {
                objectNamePlural: objectMetadataItem.namePlural,
              })
            : undefined,
          leftComponent: <ObjectIcon size={iconSize} stroke={iconStroke} />,
        };
      }
      case 'field': {
        const fieldMetadataItem = objectMetadataItem?.fields.find(
          (field) => field.name === reference.fieldName,
        );
        const Icon = getIcon(
          fieldMetadataItem?.icon ?? PROPOSED_FIELD_METADATA_ICON,
        );

        return {
          path:
            isDefined(objectMetadataItem) && isDefined(fieldMetadataItem)
              ? getSettingsPath(SettingsPath.ObjectFieldEdit, {
                  objectNamePlural: objectMetadataItem.namePlural,
                  fieldName: fieldMetadataItem.name,
                })
              : undefined,
          leftComponent: <Icon size={iconSize} stroke={iconStroke} />,
        };
      }
      case 'view': {
        const viewObjectMetadataItem = isDefined(view)
          ? objectMetadataItemsByIdMap.get(view.objectMetadataId)
          : undefined;

        if (!isDefined(view) || !isDefined(viewObjectMetadataItem)) {
          return null;
        }

        const Icon = getIcon(view.icon);

        return {
          path: getAppPath(
            AppPath.RecordIndexPage,
            { objectNamePlural: viewObjectMetadataItem.namePlural },
            { viewId: reference.viewId },
          ),
          leftComponent: <Icon size={iconSize} stroke={iconStroke} />,
        };
      }
      case 'role':
        return {
          path: getSettingsPath(SettingsPath.RoleDetail, {
            roleId: reference.roleId,
          }),
          leftComponent: <IconLock size={iconSize} stroke={iconStroke} />,
        };
      case 'app':
        return {
          path: getSettingsPath(SettingsPath.ApplicationDetail, {
            applicationId: reference.applicationId,
          }),
          leftComponent: <IconApps size={iconSize} stroke={iconStroke} />,
        };
      case 'skill': {
        const SkillIcon = getIcon(skillIcon ?? DEFAULT_SKILL_ICON);

        return {
          path: getSettingsPath(SettingsPath.AiSkillDetail, {
            skillId: reference.skillId,
          }),
          leftComponent: <SkillIcon size={iconSize} stroke={iconStroke} />,
        };
      }
      default:
        return assertUnreachable(reference);
    }
  };

  const getReferenceClickHandler = (path: string): (() => void) | undefined => {
    switch (reference.kind) {
      case 'object':
      case 'field':
      case 'role':
      case 'app':
      case 'skill':
        return () => openSettingsPage(path);
      case 'record': {
        const [, tab] = path.split('#');

        return isAiChatArtifactSurface
          ? () =>
              openRecordInSidePanel({
                recordId: reference.recordId,
                objectNameSingular: reference.objectNameSingular,
                tab: isNonEmptyString(tab)
                  ? decodeURIComponent(tab)
                  : undefined,
              })
          : undefined;
      }
      case 'records':
      case 'view':
        return isAiChatArtifactSurface
          ? () => {
              if (!isDefined(openRoutedPageInSidePanel({ path }))) {
                navigate(path);
              }
            }
          : undefined;
      default:
        return assertUnreachable(reference);
    }
  };

  const destination = resolveDestination();

  if (!isDefined(destination)) {
    return null;
  }

  const to =
    hasPermission && isDefined(destination.path)
      ? (reference.linkPath ?? destination.path)
      : undefined;

  return {
    ...destination,
    to,
    onClick: isNonEmptyString(to) ? getReferenceClickHandler(to) : undefined,
  };
};
