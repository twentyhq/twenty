import { type ApplicationAccessDraft } from '@/settings/applications/access/types/ApplicationAccessDraft';
import { type ApplicationAccess } from '@/settings/applications/access/utils/getApplicationAccess';
import { isDefined } from 'twenty-shared/utils';

export const applyApplicationAccessDraft = ({
  access,
  draft,
}: {
  access: ApplicationAccess;
  draft: ApplicationAccessDraft;
}): ApplicationAccess => {
  const savedObjectMetadataIds = access.objects.map(
    ({ objectMetadataId }) => objectMetadataId,
  );

  return {
    allObjects: {
      ...access.allObjects,
      granted: draft.allObjects ?? access.allObjects.granted,
    },
    objects: [
      ...access.objects,
      ...Object.keys(draft.objects)
        .filter(
          (objectMetadataId) =>
            !savedObjectMetadataIds.includes(objectMetadataId),
        )
        .map((objectMetadataId) => ({
          objectMetadataId,
          granted: [],
          required: [],
        })),
    ]
      .filter(
        ({ objectMetadataId }) => draft.objects[objectMetadataId] !== null,
      )
      .map((objectAccess) => {
        const draftOperations = draft.objects[objectAccess.objectMetadataId];

        return isDefined(draftOperations)
          ? { ...objectAccess, granted: draftOperations }
          : objectAccess;
      }),
  };
};
