import { matchPath } from 'react-router-dom';
import { type ChatReferenceIdentity } from 'twenty-shared/ai';
import { AppPath, SettingsPath } from 'twenty-shared/types';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { getRecordShowParamsFromPath } from '@/side-panel/routing/utils/getRecordShowParamsFromPath';

type ObjectMetadataNames = {
  id: string;
  nameSingular: string;
  namePlural: string;
  fields: { name: string }[];
};

const getSettingsPattern = (settingsPath: SettingsPath) =>
  `/${AppPath.Settings}/${settingsPath}`;

const findByNamePlural = ({
  objectMetadataItems,
  namePlural,
}: {
  objectMetadataItems: ObjectMetadataNames[];
  namePlural: string | undefined;
}) =>
  objectMetadataItems.find(
    (objectMetadataItem) => objectMetadataItem.namePlural === namePlural,
  );

const getRecordIndexReferenceIdentity = ({
  pathname,
  search,
  objectMetadataItems,
}: {
  pathname: string;
  search: string;
  objectMetadataItems: ObjectMetadataNames[];
}): ChatReferenceIdentity | null => {
  const recordIndexMatch = matchPath(AppPath.RecordIndexPage, pathname);

  if (!isDefined(recordIndexMatch)) {
    return null;
  }

  const viewId = new URLSearchParams(search).get('viewId');

  if (isNonEmptyString(viewId)) {
    return { kind: 'view', viewId };
  }

  const objectMetadataItem = findByNamePlural({
    objectMetadataItems,
    namePlural: recordIndexMatch.params.objectNamePlural,
  });

  return isDefined(objectMetadataItem)
    ? { kind: 'records', objectMetadataId: objectMetadataItem.id }
    : null;
};

const getDataModelReferenceIdentity = ({
  pathname,
  objectMetadataItems,
}: {
  pathname: string;
  objectMetadataItems: ObjectMetadataNames[];
}): ChatReferenceIdentity | null => {
  const fieldMatch = matchPath(
    getSettingsPattern(SettingsPath.ObjectFieldEdit),
    pathname,
  );
  const objectMatch = matchPath(
    getSettingsPattern(SettingsPath.ObjectDetail),
    pathname,
  );
  const objectMetadataItem = findByNamePlural({
    objectMetadataItems,
    namePlural: (fieldMatch ?? objectMatch)?.params.objectNamePlural,
  });

  if (!isDefined(objectMetadataItem)) {
    return null;
  }

  const field = objectMetadataItem.fields.find(
    (objectField) => objectField.name === fieldMatch?.params.fieldName,
  );

  if (isDefined(field)) {
    return {
      kind: 'field',
      objectNameSingular: objectMetadataItem.nameSingular,
      fieldName: field.name,
    };
  }

  return isDefined(objectMatch)
    ? { kind: 'object', objectNameSingular: objectMetadataItem.nameSingular }
    : null;
};

const getSettingsEntityReferenceIdentity = (
  pathname: string,
): ChatReferenceIdentity | null => {
  const roleId = matchPath(
    getSettingsPattern(SettingsPath.RoleDetail),
    pathname,
  )?.params.roleId;

  if (isDefined(roleId)) {
    return { kind: 'role', roleId };
  }

  const applicationId = matchPath(
    getSettingsPattern(SettingsPath.ApplicationDetail),
    pathname,
  )?.params.applicationId;

  if (isDefined(applicationId) && applicationId !== 'available') {
    return { kind: 'app', applicationId };
  }

  const skillId = matchPath(
    getSettingsPattern(SettingsPath.AiSkillDetail),
    pathname,
  )?.params.skillId;

  return isDefined(skillId) ? { kind: 'skill', skillId } : null;
};

export const getChatReferenceIdentityFromAppPath = ({
  appPath,
  objectMetadataItems,
}: {
  appPath: string;
  objectMetadataItems: ObjectMetadataNames[];
}): ChatReferenceIdentity | null => {
  const [appPathWithoutHash] = appPath.split('#');
  const recordShowParams = getRecordShowParamsFromPath(appPathWithoutHash);

  if (isDefined(recordShowParams)) {
    return {
      kind: 'record',
      objectNameSingular: recordShowParams.objectNameSingular,
      recordId: recordShowParams.objectRecordId,
    };
  }

  const [pathname, search = ''] = appPathWithoutHash.split('?');

  return (
    getRecordIndexReferenceIdentity({
      pathname,
      search,
      objectMetadataItems,
    }) ??
    getDataModelReferenceIdentity({ pathname, objectMetadataItems }) ??
    getSettingsEntityReferenceIdentity(pathname)
  );
};
