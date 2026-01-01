export enum POV {
  FIRST = "Ngôi thứ nhất (Tôi)",
  THIRD_OMNISCIENT = "Ngôi thứ ba toàn tri (Biết hết mọi suy nghĩ)",
  THIRD_LIMITED = "Ngôi thứ ba giới hạn (Chỉ biết góc nhìn nhân vật chính)"
}

export enum StoryType {
  ORIGINAL = "original",
  FANFICTION = "fanfiction",
  GAME_FANFICTION = "game_fanfiction"
}

export enum CreativityLevel {
  FAITHFUL = "Trung thành Nguyên tác",
  BALANCED = "Sáng tạo Cân bằng"
}

export interface Chapter {
  id: string;
  index: number;
  title: string;
  content: string;
}

export interface StorySettings {
  title: string;
  genre: string; 
  pov: POV;
  writingStyle: string; 
  detailGenre: string; 
  addressing: string; 
  targetWordCount: number;
  authorNote: string;
  isR18: boolean; 
  type: StoryType;
  originalWork: string;
  originalAuthor: string;
  referenceLink: string;
  fanficGenre: string;
  creativityLevel: CreativityLevel;
  contextIdea: string; 
  worldSetting: string; 
  idea: string; 
  scenarioIdea: string; 
  outline: string; 
  suggestionInstruction: string;
}

export interface Story {
  id: string;
  lastUpdated: number;
  settings: StorySettings;
  chapters: Chapter[];
  currentChapterIndex: number; 
}