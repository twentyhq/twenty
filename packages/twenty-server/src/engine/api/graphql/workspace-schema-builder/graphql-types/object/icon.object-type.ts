import { GraphQLObjectType, GraphQLString } from 'graphql';

import { FilesObjectType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/object/files.object-type';

export const IconObjectType = new GraphQLObjectType({
  name: 'IconObject',
  fields: {
    iconName: { type: GraphQLString },
    iconColor: { type: GraphQLString },
    emoji: { type: GraphQLString },
    backgroundColor: { type: GraphQLString },
    files: { type: FilesObjectType },
  },
});
