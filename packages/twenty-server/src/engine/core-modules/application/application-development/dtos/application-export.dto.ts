import { Field, ObjectType } from '@nestjs/graphql';

import GraphQLJSON from 'graphql-type-json';
import { type Manifest } from 'twenty-shared/application';
import { type ApplicationExportCoverageName } from 'src/engine/core-modules/application/application-manifest/types/application-export.type';

import { InstalledApplicationDeclarationDTO } from 'src/engine/core-modules/application/application-development/dtos/installed-application-declaration.dto';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { ApplicationExportCoverageStatus } from 'src/engine/core-modules/application/enums/application-export-coverage-status.enum';

@ObjectType('ApplicationExportApplication')
export class ApplicationExportApplicationDTO {
  @Field(() => String)
  universalIdentifier: string;

  @Field(() => String)
  displayName: string;

  @Field(() => ApplicationRegistrationSourceType)
  sourceType: ApplicationRegistrationSourceType;
}

@ObjectType('ApplicationExportCoverageEntry')
export class ApplicationExportCoverageEntryDTO {
  @Field(() => String)
  metadataName: ApplicationExportCoverageName;

  @Field(() => String)
  universalIdentifier: string;

  @Field(() => ApplicationExportCoverageStatus)
  status: ApplicationExportCoverageStatus;

  @Field(() => String, { nullable: true })
  reason?: string;
}

@ObjectType('ApplicationExportFile')
export class ApplicationExportFileDTO {
  @Field(() => String)
  folder: string;

  @Field(() => String)
  path: string;

  @Field(() => String, {
    description:
      'Base64 for public-asset files or when encoding is base64, otherwise UTF-8 text.',
  })
  content: string;

  @Field(() => String, { nullable: true })
  encoding?: 'base64';
}

@ObjectType('ApplicationExport')
export class ApplicationExportDTO {
  @Field(() => ApplicationExportApplicationDTO)
  application: ApplicationExportApplicationDTO;

  @Field(() => GraphQLJSON)
  manifest: Manifest;

  @Field(() => [InstalledApplicationDeclarationDTO], {
    nullable: true,
    description:
      'Null unless the workspace manages its installed applications as code.',
  })
  installedApplications?: InstalledApplicationDeclarationDTO[];

  @Field(() => [ApplicationExportCoverageEntryDTO])
  coverage: ApplicationExportCoverageEntryDTO[];

  @Field(() => [ApplicationExportFileDTO])
  files: ApplicationExportFileDTO[];
}
