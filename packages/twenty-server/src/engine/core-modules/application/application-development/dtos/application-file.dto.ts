import { Field, ObjectType } from '@nestjs/graphql';

import { FileFolder } from 'twenty-shared/types';

@ObjectType('ApplicationFile')
export class ApplicationFileDTO {
  @Field(() => FileFolder)
  fileFolder: FileFolder;

  @Field()
  path: string;

  @Field(() => String, { nullable: true })
  sha256: string | null;
}
