import { useApolloClient, useMutation } from '@apollo/client/react';
import {
  type CreateObjectInput,
  CreateOneObjectMetadataItemDocument,
  FindManyCommandMenuItemsDocument,
  FindManyNavigationMenuItemsDocument,
} from '~/generated-metadata/graphql';

import { useMetadataErrorHandler } from '@/metadata-error-handler/hooks/useMetadataErrorHandler';
import { useInvalidateMetadataStore } from '@/metadata-store/hooks/useInvalidateMetadataStore';
import { useLoadMetadataRelations } from '@/metadata-store/hooks/useLoadMetadataRelations';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { type FlatFieldMetadataItem } from '@/metadata-store/types/FlatFieldMetadataItem';
import { type FlatObjectMetadataItem } from '@/metadata-store/types/FlatObjectMetadataItem';
import { type MetadataRequestResult } from '@/object-metadata/types/MetadataRequestResult';
import { useLoadCurrentUser } from '@/users/hooks/useLoadCurrentUser';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { CrudOperationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { useLingui } from '@lingui/react/macro';

export const useCreateOneObjectMetadataItem = () => {
  const { t } = useLingui();
  const [createOneObjectMetadataItemMutation] = useMutation(
    CreateOneObjectMetadataItemDocument,
  );

  const client = useApolloClient();
  const { handleMetadataError } = useMetadataErrorHandler();
  const { enqueueToast } = useToast();
  const { addToDraft, replaceDraft, applyChanges } =
    useUpdateMetadataStoreDraft();
  const { invalidateMetadataStore } = useInvalidateMetadataStore();
  const { loadRelation } = useLoadMetadataRelations();
  const { loadCurrentUser } = useLoadCurrentUser();

  const createOneObjectMetadataItem = async (
    input: CreateObjectInput,
  ): Promise<
    MetadataRequestResult<
      Awaited<ReturnType<typeof createOneObjectMetadataItemMutation>>
    >
  > => {
    try {
      const createdObjectMetadata = await createOneObjectMetadataItemMutation({
        variables: {
          input: { object: input },
        },
      });

      const createdObject = createdObjectMetadata.data?.createOneObject;

      if (isDefined(createdObject)) {
        const {
          __typename: _objectTypename,
          fieldsList,
          ...objectData
        } = createdObject;

        addToDraft({
          key: 'objectMetadataItems',
          items: [objectData as FlatObjectMetadataItem],
        });

        const flatFields = fieldsList.map((field) => {
          const { __typename: _fieldTypename, ...fieldData } = field;

          return {
            ...fieldData,
            objectMetadataId: createdObject.id,
          } as FlatFieldMetadataItem;
        });

        addToDraft({ key: 'fieldMetadataItems', items: flatFields });

        applyChanges();

        const [, navItemsResult, commandMenuItemsResult] = await Promise.all([
          loadRelation({ relation: 'views', parentId: createdObject.id }),
          client.query({
            query: FindManyNavigationMenuItemsDocument,
            fetchPolicy: 'network-only',
          }),
          client.query({
            query: FindManyCommandMenuItemsDocument,
            fetchPolicy: 'network-only',
          }),
        ]);

        replaceDraft(
          'navigationMenuItems',
          navItemsResult.data?.navigationMenuItems ?? [],
        );

        replaceDraft(
          'commandMenuItems',
          commandMenuItemsResult.data?.commandMenuItems ?? [],
        );

        applyChanges();

        await loadCurrentUser();

        invalidateMetadataStore();
      }

      return {
        status: 'successful',
        response: createdObjectMetadata,
      };
    } catch (error) {
      if (CombinedGraphQLErrors.is(error)) {
        handleMetadataError(error, {
          primaryMetadataName: 'objectMetadata',
          operationType: CrudOperationType.CREATE,
        });
      } else {
        enqueueToast({ status: 'error', children: t`An error occurred.` });
      }

      return {
        status: 'failed',
        error,
      };
    }
  };

  return {
    createOneObjectMetadataItem,
  };
};
