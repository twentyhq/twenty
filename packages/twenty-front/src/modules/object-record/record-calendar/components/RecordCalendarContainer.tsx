import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { RecordCalendar } from '@/object-record/record-calendar/components/RecordCalendar';
import { RecordCalendarSSESubscribeEffect } from '@/object-record/record-calendar/components/RecordCalendarSSESubscribeEffect';
import { RecordIndexCalendarDataLoaderEffect } from '@/object-record/record-calendar/components/RecordIndexCalendarDataLoaderEffect';
import { RecordIndexCalendarSelectedDateInitEffect } from '@/object-record/record-calendar/components/RecordIndexCalendarSelectedDateInitEffect';
import { RecordCalendarContextProvider } from '@/object-record/record-calendar/contexts/RecordCalendarContext';

type RecordCalendarContainerProps = {
  objectNameSingular: string;
  viewBarInstanceId: string;
};

export const RecordCalendarContainer = ({
  objectNameSingular,
  viewBarInstanceId,
}: RecordCalendarContainerProps) => {
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  return (
    <RecordCalendarContextProvider
      value={{
        viewBarInstanceId,
        objectMetadataItem,
      }}
    >
      <RecordCalendar />
      <RecordCalendarSSESubscribeEffect />
      <RecordIndexCalendarDataLoaderEffect />
      <RecordIndexCalendarSelectedDateInitEffect />
    </RecordCalendarContextProvider>
  );
};
