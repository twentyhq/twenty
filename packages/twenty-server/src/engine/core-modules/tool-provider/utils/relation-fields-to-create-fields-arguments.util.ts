import { isPlainObject } from 'twenty-shared/utils';

import { type ToolArguments } from 'src/engine/core-modules/tool-provider/types/tool-name-alias.type';

const isTargetEntry = ([key]: [string, unknown]) => key.startsWith('target');

// create_many_relation_fields took flat relations; create_fields nests the target side under relationCreationPayload
export const relationFieldsToCreateFieldsArguments = ({
  relations,
}: ToolArguments): ToolArguments => ({
  fields: Array.isArray(relations)
    ? relations.map((relation) => {
        if (!isPlainObject(relation)) {
          return relation;
        }

        const { type, ...fieldProperties } = relation;
        const entries = Object.entries(fieldProperties);

        return {
          ...Object.fromEntries(
            entries.filter((entry) => !isTargetEntry(entry)),
          ),
          type: 'RELATION',
          relationCreationPayload: {
            type,
            ...Object.fromEntries(entries.filter(isTargetEntry)),
          },
        };
      })
    : relations,
});
