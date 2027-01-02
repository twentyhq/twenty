import { useMutation } from '@apollo/client/react';
import { CrudOperationType } from 'twenty-shared/types';

import { useMetadataErrorHandler } from '@/metadata-error-handler/hooks/useMetadataErrorHandler';
import {
  type CreateRelatedRecordPathInput,
  CreateRelatedRecordPathDocument,
  DeleteRelatedRecordPathDocument,
  FindManyRelatedRecordPathsDocument,
} from '~/generated-metadata/graphql';

const REFETCH_OPTIONS = {
  refetchQueries: [{ query: FindManyRelatedRecordPathsDocument }],
  awaitRefetchQueries: true,
};

export const useRelatedRecordPathMutations = () => {
  const { handleMetadataError } = useMetadataErrorHandler();

  const [createMutation, { loading: isCreating }] = useMutation(
    CreateRelatedRecordPathDocument,
    REFETCH_OPTIONS,
  );
  const [deleteMutation, { loading: isDeleting }] = useMutation(
    DeleteRelatedRecordPathDocument,
    REFETCH_OPTIONS,
  );

  const handleError = ({
    error,
    operationType,
  }: {
    error: unknown;
    operationType: CrudOperationType;
  }) => {
    handleMetadataError(error, {
      primaryMetadataName: 'relatedRecordPath',
      operationType,
    });
  };

  const createRelatedRecordPath = async (
    input: CreateRelatedRecordPathInput,
  ) => {
    try {
      await createMutation({ variables: { input } });
    } catch (error) {
      handleError({ error, operationType: CrudOperationType.CREATE });
    }
  };

  const deleteRelatedRecordPath = async (id: string) => {
    try {
      await deleteMutation({ variables: { id } });
    } catch (error) {
      handleError({ error, operationType: CrudOperationType.DELETE });
    }
  };

  return {
    createRelatedRecordPath,
    deleteRelatedRecordPath,
    isSaving: isCreating || isDeleting,
  };
};
