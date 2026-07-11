export type StoryMood =
  | "calm"
  | "hopeful"
  | "tense"
  | "urgent"
  | "sorrowful"
  | "ominous"
  | "triumphant";

export interface StoryBeat {
  id?: string;
  speaker: string;
  text: string;
  heroineId?: string;
  cue?: string;
  portrait?: string;
  portraitAlt?: string;
  background?: string;
  mood?: StoryMood;
}

export interface StoryScene {
  id: string;
  title: string;
  location?: string;
  backdrop?: string;
  tone?: StoryMood;
  beats: readonly StoryBeat[];
}

export interface VisualNovelCopy {
  sceneLabel: string;
  previous: string;
  next: string;
  complete: string;
  skip: string;
  progress: (current: number, total: number) => string;
  emptyScene: string;
}
