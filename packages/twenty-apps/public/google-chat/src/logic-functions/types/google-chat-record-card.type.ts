type GoogleChatRecordCardWidget =
  | { decoratedText: { topLabel: string; text: string } }
  | {
      buttonList: {
        buttons: { text: string; onClick: { openLink: { url: string } } }[];
      };
    };

export type GoogleChatRecordCard = {
  cardId: string;
  card: {
    header: { title: string; subtitle: string };
    sections: { widgets: GoogleChatRecordCardWidget[] }[];
  };
};
