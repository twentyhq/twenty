import { type JunctionObjectMetadataItem } from '@/object-record/record-field/ui/utils/junction/types/JunctionObjectMetadataItem';
import { resolveJunctionConfig as sharedResolveJunctionConfig } from 'twenty-shared/utils';

const resolve = sharedResolveJunctionConfig<JunctionObjectMetadataItem>;

export const resolveJunctionConfig = ({
  objectMetadataItems,
  ...args
}: Omit<Parameters<typeof resolve>[0], 'findObject'> & {
  objectMetadataItems: JunctionObjectMetadataItem[];
}) =>
  resolve({
    ...args,
    findObject: (id) => objectMetadataItems.find((object) => object.id === id),
  });
