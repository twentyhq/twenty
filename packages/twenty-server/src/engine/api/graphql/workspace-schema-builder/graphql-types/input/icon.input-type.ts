import { GraphQLInputObjectType, GraphQLString } from 'graphql';

import { FilesInputType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/input/files.input-type';

export const IconInputType = new GraphQLInputObjectType({
  name: 'IconInput',
  fields: {
    iconName: { type: GraphQLString },
    iconColor: { type: GraphQLString },
    emoji: { type: GraphQLString },
    backgroundColor: { type: GraphQLString },
    files: { type: FilesInputType },
  },
});
