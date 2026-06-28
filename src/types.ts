export type Grade = "1" | "2" | "3" | "4" | "5";

export interface LessonInput {
  lessonName: string;
  grade: Grade;
  subject: string;
  duration: string;
  bookSeries: string;
  objectives: string;
  customRequirements: string;
}

export interface CommentInput {
  grade: Grade;
  subject: string;
  topic: string;
  studentStatus: string;
  commentType: string;
}

export interface EdTechInput {
  grade: Grade;
  subject: string;
  topic: string;
  toolName: string;
  lessonPhase: string;
}

export interface ChatMessage {
  role: "user" | "model";
  text: string;
}

export interface SampleLesson {
  id: string;
  title: string;
  grade: Grade;
  subject: string;
  duration: string;
  bookSeries: string;
  objectives: string;
  customRequirements?: string;
}
