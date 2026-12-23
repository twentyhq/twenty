import { LazyFrontComponentRenderer } from '@/front-components/components/LazyFrontComponentRenderer';
import { type EventRowDynamicComponentProps } from '@/activities/timeline-activities/rows/components/EventRowDynamicComponent.types';
import { EventCard } from '@/activities/timeline-activities/rows/components/EventCard';
import { EventCardToggleButton } from '@/activities/timeline-activities/rows/components/EventCardToggleButton';
import { EventRowGenericLinked } from '@/activities/timeline-activities/rows/generic/components/EventRowGenericLinked';
import { EventRowMainObject } from '@/activities/timeline-activities/rows/main-object/components/EventRowMainObject';
import { styled } from '@linaria/react';
import { Suspense, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  width: 100%;
`;

const StyledNativeRowContainer = styled.div`
  align-items: flex-start;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  width: 100%;
`;

const StyledNativeRow = styled.div`
  min-width: 0;
  width: 100%;
`;

export const EventRowDynamicComponent = ({
  labelIdentifierValue,
  event,
  eventAction,
  eventTypeLabel,
  renderer,
  mainObjectMetadataItem,
  linkedObjectMetadataItem,
  authorFullName,
  happensAt,
}: EventRowDynamicComponentProps) => {
  const [isRendererOpen, setIsRendererOpen] = useState(false);
  const EventRowComponent = isDefined(event.linkedRecordId)
    ? EventRowGenericLinked
    : EventRowMainObject;

  const nativeRenderer = (
    <EventRowComponent
      labelIdentifierValue={labelIdentifierValue}
      event={event}
      eventAction={eventAction}
      eventTypeLabel={eventTypeLabel}
      hasRenderer={isDefined(renderer)}
      RowAction={renderer?.type === 'standard' ? renderer.RowAction : undefined}
      mainObjectMetadataItem={mainObjectMetadataItem}
      linkedObjectMetadataItem={linkedObjectMetadataItem}
      authorFullName={authorFullName}
      happensAt={happensAt}
    />
  );

  if (!isDefined(renderer)) {
    return nativeRenderer;
  }

  return (
    <StyledContainer>
      <StyledNativeRowContainer>
        <StyledNativeRow>{nativeRenderer}</StyledNativeRow>
        <EventCardToggleButton
          isOpen={isRendererOpen}
          setIsOpen={setIsRendererOpen}
        />
      </StyledNativeRowContainer>
      {isRendererOpen && (
        <EventCard isOpen>
          <Suspense fallback={null}>
            {renderer.type === 'standard' ? (
              <renderer.Component
                event={event}
                authorFullName={authorFullName}
              />
            ) : (
              <LazyFrontComponentRenderer
                hostInstanceId={`timeline-activity-${event.id}`}
                frontComponentId={renderer.frontComponentId}
                timelineActivityId={event.id}
                objectNameSingular={mainObjectMetadataItem.nameSingular}
              />
            )}
          </Suspense>
        </EventCard>
      )}
    </StyledContainer>
  );
};
