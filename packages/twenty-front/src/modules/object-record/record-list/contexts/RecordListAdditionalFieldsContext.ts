import { createContext } from 'react';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';

export const RecordListAdditionalFieldsContext = createContext<
  (objectMetadataItem: EnrichedObjectMetadataItem) => string[]
>(() => []);
