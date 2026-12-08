export type Area = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  //lower case spellings people use in their profile location
  aliases: string[];
  neighbours: string[];
};

export type MeetingPoint = {
  id: string;
  areaId: string;
  name: string;
};
