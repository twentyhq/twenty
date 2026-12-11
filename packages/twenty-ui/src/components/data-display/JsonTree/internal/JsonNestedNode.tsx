import { Collapsible } from '@base-ui/react/collapsible';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from '@ui/utilities/utils/isDefined';
import { clsx } from 'clsx';
import { useState } from 'react';
import { type JsonArray, type JsonObject, type JsonValue } from 'type-fest';

import { JsonArrow } from '@ui/components/data-display/JsonTree/internal/JsonArrow';
import { JsonNode } from '@ui/components/data-display/JsonTree/internal/JsonNode';
import { JsonNodeLabel } from '@ui/components/data-display/JsonTree/internal/JsonNodeLabel';
import { JsonValueNode } from '@ui/components/data-display/JsonTree/internal/JsonValueNode';
import { useJsonTreeContextOrThrow } from '@ui/components/data-display/JsonTree/internal/hooks/useJsonTreeContextOrThrow';
import { type JsonNodeHighlighting } from '@ui/components/data-display/JsonTree/types/JsonNodeHighlighting';
import { type IconComponent } from '@ui/icon';

import styles from './JsonNestedNode.module.scss';

export const JsonNestedNode = ({
  label,
  Icon,
  value,
  elements,
  renderElementsCount,
  emptyElementsText,
  depth,
  keyPath,
  highlighting,
}: {
  label?: string;
  Icon: IconComponent;
  value?: JsonObject | JsonArray;
  elements: Array<{ id: string | number; label: string; value: JsonValue }>;
  renderElementsCount?: (count: number) => string;
  emptyElementsText: string;
  depth: number;
  keyPath: string;
  highlighting?: JsonNodeHighlighting | undefined;
}) => {
  const { shouldExpandNodeInitially, onNodeValueClick } =
    useJsonTreeContextOrThrow();

  const hideRoot = !isDefined(label);

  const [isOpen, setIsOpen] = useState(
    shouldExpandNodeInitially({ keyPath, depth }),
  );

  const renderedChildren = (
    <ul className={clsx(styles.list, depth > 0 && styles.nested)}>
      {elements.length === 0 ? (
        <JsonValueNode
          valueAsString={emptyElementsText}
          highlighting={undefined}
        />
      ) : (
        elements.map(({ id, label, value }) => {
          const nextKeyPath = isNonEmptyString(keyPath)
            ? `${keyPath}.${id}`
            : String(id);

          return (
            <JsonNode
              key={id}
              label={label}
              value={value}
              depth={depth + 1}
              keyPath={nextKeyPath}
            />
          );
        })
      )}
    </ul>
  );

  const handleArrowClick = () => {
    setIsOpen(!isOpen);
  };

  const handleElementsCountClick = () => {
    onNodeValueClick?.(JSON.stringify(value, null, 2));
  };

  const elementsCountClassName = clsx(
    styles.elementsCount,
    highlighting === 'red' && styles.elementsCountRed,
  );

  if (hideRoot) {
    return <li className={styles.container}>{renderedChildren}</li>;
  }

  return (
    <Collapsible.Root
      className={styles.container}
      open={isOpen}
      render={<li />}
    >
      <div className={styles.labelContainer}>
        <JsonArrow
          isOpen={isOpen}
          onClick={handleArrowClick}
          variant={
            highlighting === 'partial-blue'
              ? 'blue'
              : highlighting === 'red'
                ? highlighting
                : undefined
          }
        />

        <JsonNodeLabel
          label={label}
          Icon={Icon}
          highlighting={highlighting === 'red' ? highlighting : undefined}
        />

        {renderElementsCount &&
          (isDefined(onNodeValueClick) && isDefined(value) ? (
            <button
              className={clsx(
                elementsCountClassName,
                styles.elementsCountButton,
              )}
              type="button"
              onClick={handleElementsCountClick}
            >
              {renderElementsCount(elements.length)}
            </button>
          ) : (
            <span className={elementsCountClassName}>
              {renderElementsCount(elements.length)}
            </span>
          ))}
      </div>

      <Collapsible.Panel className={styles.panel}>
        {renderedChildren}
      </Collapsible.Panel>
    </Collapsible.Root>
  );
};
