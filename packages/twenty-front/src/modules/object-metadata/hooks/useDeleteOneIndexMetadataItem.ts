import { useMutation } from '@apollo/client/react';
import { CrudOperationType } from 'twenty-shared/types';

import { useMetadataErrorHandler } from '@/metadata-error-handler/hooks/useMetadataErrorHandler';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { type MetadataRequestResult } from '@/object-metadata/types/MetadataRequestResult';
import { DeleteOneIndexMetadataItemDocument } from '~/generated-metadata/graphql';

export const useDeleteOneIndexMetadataItem = () => {
  const [deleteOneIndexMetadataItemMutation] = useMutation(
    DeleteOneIndexMetadataItemDocument,
  );

  const { handleMetadataError } = useMetadataErrorHandler();
  const { removeFromDraft, applyChanges } = useUpdateMetadataStoreDraft();

  const deleteOneIndexMetadataItem = async ({
    idToDelete,
  }: {
    idToDelete: string;
  }): Promise<
    MetadataRequestResult<
      Awaited<ReturnType<typeof deleteOneIndexMetadataItemMutation>>
    >
  > => {
    try {
      const response = await deleteOneIndexMetadataItemMutation({
        variables: {
          idToDelete,
        },
      });

      removeFromDraft({ key: 'indexMetadataItems', itemIds: [idToDelete] });
      applyChanges();

      return {
        status: 'successful',
        response,
      };
    } catch (error) {
      handleMetadataError(error, {
        primaryMetadataName: 'index',
        operationType: CrudOperationType.DELETE,
      });

      return {
        status: 'failed',
        error,
      };
    }
  };

  return {
    deleteOneIndexMetadataItem,
  };
};
