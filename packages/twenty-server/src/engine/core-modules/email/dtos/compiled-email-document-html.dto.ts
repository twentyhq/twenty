import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType('CompiledEmailDocumentHtml')
export class CompiledEmailDocumentHtmlDTO {
  @Field(() => String)
  html: string;
}
