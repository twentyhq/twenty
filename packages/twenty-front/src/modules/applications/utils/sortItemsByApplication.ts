import { isDefined } from 'twenty-shared/utils';
import { type Application } from '~/generated-metadata/graphql';

type SortItemsByApplicationArgs<TItem> = {
  items: TItem[];
  installedApplications: Pick<Application, 'id' | 'createdAt'>[];
  getLabel: (item: TItem) => string;
};

export const sortItemsByApplication = <
  TItem extends { applicationId?: string | null },
>({
  items,
  installedApplications,
  getLabel,
}: SortItemsByApplicationArgs<TItem>): TItem[] => {
  const applicationCreatedAtTimeById = new Map(
    installedApplications.map((application) => [
      application.id,
      new Date(application.createdAt).getTime(),
    ]),
  );

  const getApplicationCreatedAtTime = (item: TItem) =>
    isDefined(item.applicationId)
      ? (applicationCreatedAtTimeById.get(item.applicationId) ?? 0)
      : 0;

  return [...items].sort(
    (itemA, itemB) =>
      getApplicationCreatedAtTime(itemB) - getApplicationCreatedAtTime(itemA) ||
      // Applications installed in the same transaction share createdAt
      (itemA.applicationId ?? '').localeCompare(itemB.applicationId ?? '') ||
      getLabel(itemA).localeCompare(getLabel(itemB)),
  );
};
