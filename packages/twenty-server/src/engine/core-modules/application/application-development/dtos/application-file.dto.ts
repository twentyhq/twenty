import { Field, ObjectType } from '@nestjs/graphql';

import { FileFolder } from 'twenty-shared/types';

@ObjectType('ApplicationFile')
export class ApplicationFileDTO {
  @Field(() => FileFolder)
  fileFolder: FileFolder;

  @Field()
  path: string;

  @Field(() => String, {
    nullable: true,
    description: 'Base64 CRC-64/NVME of the content, as S3 reports it.',
  })
  crc64Nvme: string | null;
}
