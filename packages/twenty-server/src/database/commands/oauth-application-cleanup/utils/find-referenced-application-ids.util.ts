import { type DataSource } from 'typeorm';

import { ApplicationAuthorizationEntity } from 'src/engine/core-modules/application/application-authorization/application-authorization.entity';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { RoleTargetEntity } from 'src/engine/metadata-modules/role-target/role-target.entity';
import { RoleApplicationEntity } from 'src/engine/metadata-modules/role-application/role-application.entity';

const isDeletableWithApplication = ({
  target,
  columnName,
}: {
  target: string | Function;
  columnName: string;
}): boolean =>
  target === ApplicationAuthorizationEntity ||
  (target === RoleApplicationEntity &&
    columnName === 'authorizedApplicationId') ||
  (target === RoleTargetEntity && columnName === 'targetApplicationId');

export const findReferencedApplicationIds = async ({
  dataSource,
  applicationIds,
  workspaceId,
}: {
  dataSource: DataSource;
  applicationIds: string[];
  workspaceId: string;
}): Promise<Set<string>> => {
  const referencedApplicationIds = new Set<string>();

  for (const entityMetadata of dataSource.entityMetadatas) {
    const columnNames = entityMetadata.foreignKeys
      .filter(
        ({ referencedEntityMetadata }) =>
          referencedEntityMetadata.target === ApplicationEntity,
      )
      .flatMap(({ columns }) => columns.map(({ propertyName }) => propertyName))
      .filter(
        (columnName) =>
          !isDeletableWithApplication({
            target: entityMetadata.target,
            columnName,
          }),
      );

    for (const columnName of columnNames) {
      const queryBuilder = dataSource
        .getRepository(entityMetadata.target)
        .createQueryBuilder('entity')
        .select(`entity.${columnName}`, 'applicationId')
        .distinct(true)
        .withDeleted()
        .where(`entity.${columnName} IN (:...applicationIds)`, {
          applicationIds,
        });

      if (entityMetadata.findColumnWithPropertyName('workspaceId')) {
        queryBuilder.andWhere('entity.workspaceId = :workspaceId', {
          workspaceId,
        });
      }

      const rows = await queryBuilder.getRawMany<{ applicationId: string }>();

      rows.forEach(({ applicationId }) =>
        referencedApplicationIds.add(applicationId),
      );
    }
  }

  return referencedApplicationIds;
};
