import { randomUUID } from 'node:crypto';

import {
  isValidUniversalIdentifier,
  type TriggerManifestDefinition,
} from 'twenty-shared/application';
import {
  FieldMetadataType,
  HTTPMethod,
  RelationOnDeleteAction,
  RelationType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { convertToLabel } from '@/app/convert-to-label';
import { APP_ADD_ENTITIES } from '@/app/add/constants/app-add-entities.constant';
import { createObjectCompanionFiles } from '@/app/add/create-object-companion-files';
import { type AppAddFile } from '@/app/add/types/app-add-file.type';
import { getFieldBaseFile } from '@/app/add/entity-field-template';
import { getFrontComponentBaseFile } from '@/app/add/entity-front-component-template';
import { getLogicFunctionBaseFile } from '@/app/add/entity-logic-function-template';
import { getObjectBaseFile } from '@/app/add/entity-object-template';
import { getTriggerBaseFile } from '@/app/add/entity-trigger-template';
import { getValidationRuleBaseFile } from '@/app/add/entity-validation-rule-template';
import { kebabCase } from '@/app/pull/kebab-case';
import {
  readBooleanOption,
  readStringArgument,
  readStringOption,
} from '@/catalog/read-command-values';
import { type CommandContext } from '@/catalog/types/command-context.type';
import { confirmInTerminal } from '@/input/confirm-in-terminal';
import { promptInTerminal } from '@/input/prompt-in-terminal';
import { CliError } from '@/output/cli-error';
import { EXIT_CODE } from '@/output/constants/exit-code.constant';
import { isInteractionAllowed } from '@/program/is-interaction-allowed';

const invalidInput = (message: string) =>
  new CliError({
    code: 'USAGE',
    exitCode: EXIT_CODE.USAGE,
    message,
    hint: 'Run twenty app add --help for options and examples.',
  });

export const prepareAppAddFiles = async ({
  context,
  applicationUniversalIdentifier,
}: {
  context: CommandContext;
  applicationUniversalIdentifier: string;
}) => {
  const { options, signal } = context;
  const interactive = isInteractionAllowed(context);
  const readValue = async ({
    option,
    label,
    value = readStringOption(options, option),
    defaultValue,
    choices,
  }: {
    option: string;
    label: string;
    value?: string;
    defaultValue?: string;
    choices?: readonly string[];
  }): Promise<string> => {
    signal.throwIfAborted();

    if (!isDefined(value) && interactive) {
      const choiceHint = choices ? ` (${choices.join(', ')})` : '';
      const defaultHint = isDefined(defaultValue) ? ` [${defaultValue}]` : '';

      value = await promptInTerminal({
        question: `${label}${choiceHint}${defaultHint}: `,
        signal,
      });
      value = value.trim() || defaultValue;
    } else {
      value = value?.trim() ?? defaultValue;
    }

    if (!isDefined(value) || (value.length === 0 && defaultValue !== '')) {
      throw invalidInput(
        `Missing ${label.toLowerCase()}. Provide ${option === 'entity' ? 'an entity argument' : `--${kebabCase(option)}`}.`,
      );
    }

    if (choices && !choices.includes(value)) {
      throw invalidInput(
        `Invalid ${label.toLowerCase()}: ${value}. Expected ${choices.join(', ')}.`,
      );
    }

    return value;
  };
  const readIdentifier = async (option: string, label: string) => {
    const value = await readValue({ option, label });

    if (!isValidUniversalIdentifier(value)) {
      throw invalidInput(`${label} must be a UUID (version 4 or later).`);
    }

    return value;
  };
  const readOneIdentifier = async <TOption extends string>(
    label: string,
    choices: readonly { option: TOption; label: string }[],
  ): Promise<{ option: TOption; universalIdentifier: string }> => {
    const flags = choices.map(({ option }) => `--${kebabCase(option)}`);
    const supplied = choices.filter(({ option }) => isDefined(options[option]));

    if (supplied.length > 1 || (supplied.length === 0 && !interactive)) {
      throw invalidInput(
        `${supplied.length > 1 ? 'Conflicting' : 'Missing'} ${label.toLowerCase()}. Provide either ${flags.join(' or ')}.`,
      );
    }

    let [selected] = supplied;

    if (!isDefined(selected)) {
      const answer = await readValue({
        option: choices[0].option,
        label,
        choices: choices.map(({ option }) => kebabCase(option)),
      });

      [selected] = choices.filter(({ option }) => kebabCase(option) === answer);
    }

    return {
      option: selected.option,
      universalIdentifier: await readIdentifier(
        selected.option,
        selected.label,
      ),
    };
  };
  const readTriggerDefinition = async (
    type: string,
    fileName: string,
  ): Promise<TriggerManifestDefinition> => {
    if (type !== 'EVENT') {
      rejectOptions(['object', 'event']);
    }

    switch (type) {
      case 'CRON':
        return { type, settings: { pattern: '0 0 * * *' } };
      case 'ROUTE':
        rejectOptions(['agent']);

        return {
          type,
          settings: {
            path: `/${fileName}`,
            httpMethods: [HTTPMethod.POST],
            isAuthRequired: true,
          },
        };
      case 'EVENT': {
        const { option, universalIdentifier } = await readOneIdentifier(
          'Event source',
          [
            { option: 'object', label: 'Object universal identifier' },
            { option: 'event', label: 'Event universal identifier' },
          ],
        );

        return {
          type,
          settings:
            option === 'object'
              ? {
                  on: 'recordEvent',
                  objectUniversalIdentifier: universalIdentifier,
                  action: 'created',
                }
              : {
                  on: 'appEvent',
                  eventUniversalIdentifier: universalIdentifier,
                },
        };
      }
      default:
        throw invalidInput(`Invalid trigger type: ${type}.`);
    }
  };
  const entity = await readValue({
    option: 'entity',
    label: 'Entity',
    value: readStringArgument(context.arguments, 0),
    choices: APP_ADD_ENTITIES,
  });
  const objectOptions = [
    'namePlural',
    'labelPlural',
    'createView',
    'createNavigationMenuItem',
    'createPageLayout',
  ];
  const fieldOptions = ['type', 'object', 'description'];
  const relationOptions = [
    'targetObject',
    'targetField',
    'relationType',
    'onDelete',
  ];
  const rejectOptions = (names: string[]) => {
    const supplied = names.filter((option) => isDefined(options[option]));

    if (supplied.length > 0) {
      throw invalidInput(
        `Options do not apply to this definition: ${supplied.map((option) => `--${kebabCase(option)}`).join(', ')}.`,
      );
    }
  };

  if (entity !== 'object') rejectOptions(objectOptions);
  if (entity !== 'field') {
    rejectOptions([
      ...fieldOptions.filter(
        (option) =>
          !(option === 'object' && entity === 'validation-rule') &&
          !(['type', 'object'].includes(option) && entity === 'trigger'),
      ),
      ...relationOptions,
    ]);
  }
  if (entity !== 'trigger') rejectOptions(['logicFunction', 'agent', 'event']);
  if (entity !== 'object' && entity !== 'field') rejectOptions(['label']);

  const name = await readValue({ option: 'name', label: 'Name' });
  const fileName = kebabCase(name);

  if (!/[a-z0-9]/.test(fileName)) {
    throw invalidInput('Name must contain at least one ASCII letter or digit.');
  }

  let content: string;
  let companionFiles: AppAddFile[] = [];

  switch (entity) {
    case 'object': {
      const namePlural = await readValue({
        option: 'namePlural',
        label: 'Plural name',
      });

      if (namePlural === name) {
        throw invalidInput('Singular and plural object names must differ.');
      }

      const labelSingular = await readValue({
        option: 'label',
        label: 'Singular label',
        defaultValue: convertToLabel(name),
      });
      const labelPlural = await readValue({
        option: 'labelPlural',
        label: 'Plural label',
        defaultValue: convertToLabel(namePlural),
      });

      const companions = {
        createView: readBooleanOption(options, 'createView'),
        createNavigationMenuItem: readBooleanOption(
          options,
          'createNavigationMenuItem',
        ),
        createPageLayout: readBooleanOption(options, 'createPageLayout'),
      };

      if (
        interactive &&
        !Object.values(companions).some((isSelected) => isSelected)
      ) {
        const shouldCreateCompanions = await confirmInTerminal({
          question:
            'Also create a view, navigation menu item, and record page layout for this object?',
          signal,
        });

        companions.createView = shouldCreateCompanions;
        companions.createNavigationMenuItem = shouldCreateCompanions;
        companions.createPageLayout = shouldCreateCompanions;
      }

      const objectUniversalIdentifier = randomUUID();
      const nameFieldUniversalIdentifier = randomUUID();

      content = getObjectBaseFile({
        name,
        universalIdentifier: objectUniversalIdentifier,
        nameFieldUniversalIdentifier,
        data: { nameSingular: name, namePlural, labelSingular, labelPlural },
      });
      companionFiles = createObjectCompanionFiles({
        name: fileName,
        labelSingular,
        objectUniversalIdentifier,
        nameFieldUniversalIdentifier,
        applicationUniversalIdentifier,
        ...companions,
      });
      break;
    }
    case 'field': {
      const label = await readValue({
        option: 'label',
        label: 'Label',
        defaultValue: convertToLabel(name),
      });
      const typeValue = await readValue({
        option: 'type',
        label: 'Field type',
        defaultValue: FieldMetadataType.TEXT,
        choices: Object.values(FieldMetadataType),
      });
      const type = Object.values(FieldMetadataType).find(
        (candidate) => candidate === typeValue,
      );

      if (!isDefined(type)) {
        throw invalidInput(`Invalid field type: ${typeValue}.`);
      }

      const objectUniversalIdentifier = await readIdentifier(
        'object',
        'Parent object universal identifier',
      );
      const description = await readValue({
        option: 'description',
        label: 'Description',
        defaultValue: '',
      });
      const data: Parameters<typeof getFieldBaseFile>[0]['data'] = {
        name,
        label,
        type,
        objectUniversalIdentifier,
        description,
      };

      if (
        type === FieldMetadataType.RELATION ||
        type === FieldMetadataType.MORPH_RELATION
      ) {
        data.relationTargetObjectMetadataUniversalIdentifier =
          await readIdentifier(
            'targetObject',
            'Target object universal identifier',
          );
        data.relationTargetFieldMetadataUniversalIdentifier =
          await readIdentifier(
            'targetField',
            'Target field universal identifier',
          );
        const relationType = await readValue({
          option: 'relationType',
          label: 'Relation type',
          defaultValue: RelationType.ONE_TO_MANY,
          choices: Object.values(RelationType),
        });
        const onDelete = await readValue({
          option: 'onDelete',
          label: 'On delete',
          defaultValue: 'None',
          choices: [...Object.values(RelationOnDeleteAction), 'None'],
        });

        data.relationType = Object.values(RelationType).find(
          (candidate) => candidate === relationType,
        );
        data.onDelete =
          onDelete === 'None'
            ? 'None'
            : Object.values(RelationOnDeleteAction).find(
                (candidate) => candidate === onDelete,
              );
      } else {
        rejectOptions(relationOptions);
      }

      content = getFieldBaseFile({ name, data });
      break;
    }
    case 'logic-function':
      content = getLogicFunctionBaseFile({ name });
      break;
    case 'trigger': {
      const type = await readValue({
        option: 'type',
        label: 'Trigger type',
        defaultValue: 'CRON',
        choices: ['CRON', 'EVENT', 'ROUTE'],
      });
      const definition = await readTriggerDefinition(type, fileName);
      const logicFunctionChoice = {
        option: 'logicFunction',
        label: 'Logic function universal identifier',
      } as const;
      const { option, universalIdentifier } =
        type === 'ROUTE'
          ? {
              option: logicFunctionChoice.option,
              universalIdentifier: await readIdentifier(
                logicFunctionChoice.option,
                logicFunctionChoice.label,
              ),
            }
          : await readOneIdentifier('Trigger target', [
              logicFunctionChoice,
              { option: 'agent', label: 'Agent universal identifier' },
            ]);

      content = getTriggerBaseFile({
        target:
          option === 'logicFunction'
            ? { logicFunctionUniversalIdentifier: universalIdentifier }
            : { agentUniversalIdentifier: universalIdentifier },
        definition,
      });
      break;
    }
    case 'front-component':
      content = getFrontComponentBaseFile({ name });
      break;
    case 'validation-rule':
      content = getValidationRuleBaseFile({
        name,
        objectUniversalIdentifier: await readIdentifier(
          'object',
          'Object universal identifier',
        ),
      });
      break;
    default:
      throw invalidInput(`Unsupported entity: ${entity}.`);
  }

  return {
    entity,
    name,
    files: [
      {
        path: `src/${entity}s/${fileName}.${entity === 'front-component' ? 'tsx' : 'ts'}`,
        content,
      },
      ...companionFiles,
    ],
  };
};
