import { isDefined } from 'twenty-shared/utils';

export const findViewChildren = <TFlatEntity extends { viewId: string }>({
  flatEntityMaps,
  viewId,
}: {
  flatEntityMaps: {
    byUniversalIdentifier: Partial<Record<string, TFlatEntity>>;
  };
  viewId: string;
}): TFlatEntity[] =>
  Object.values(flatEntityMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter((flatEntity) => flatEntity.viewId === viewId);
