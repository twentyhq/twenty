import { type JunctionObjectMetadataItem } from '@/object-record/record-field/ui/utils/junction/types/JunctionObjectMetadataItem';
import { getJunctionConfig as sharedGetJunctionConfig } from 'twenty-shared/utils';

const resolve = sharedGetJunctionConfig<JunctionObjectMetadataItem>;

export const getJunctionConfig = ({
  objectMetadataItems,
  ...args
}: Omit<Parameters<typeof resolve>[0], 'findObject'> & {
  objectMetadataItems: JunctionObjectMetadataItem[];
}) =>
  resolve({
    ...args,
    findObject: (id) => objectMetadataItems.find((object) => object.id === id),
  });
