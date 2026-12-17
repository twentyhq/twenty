import { useListenToMetadataOperationBrowserEvent } from '@/browser-event/hooks/useListenToMetadataOperationBrowserEvent';
import { useUpdateFrontComponentApolloCache } from '@/front-components/hooks/useUpdateFrontComponentApolloCache';
import {
  AllMetadataName,
  type FrontComponent,
} from '~/generated-metadata/graphql';

type UseOnFrontComponentUpdatedArgs = {
  frontComponentId: string;
};

export const useOnFrontComponentUpdated = ({
  frontComponentId,
}: UseOnFrontComponentUpdatedArgs) => {
  const { updateFrontComponentApolloCache } =
    useUpdateFrontComponentApolloCache({
      frontComponentId,
    });

  useListenToMetadataOperationBrowserEvent<FrontComponent>({
    metadataName: AllMetadataName.frontComponent,
    onMetadataOperationBrowserEvent: updateFrontComponentApolloCache,
  });
};
