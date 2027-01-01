export type GoogleChatRecordCard = {
  cardId: string;
  card: {
    header: { title: string; subtitle: string };
    sections: {
      widgets: {
        buttonList: {
          buttons: { text: string; onClick: { openLink: { url: string } } }[];
        };
      }[];
    }[];
  };
};
