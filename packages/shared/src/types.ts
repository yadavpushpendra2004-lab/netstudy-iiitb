export interface Institute {
  id: string;
  name: string;
  shortCode: string;
  websiteUrl?: string | null;
}

export interface Branch {
  id: string;
  instituteId: string;
  name: string;
  code: string;
}

export interface Course {
  id: string;
  branchId: string;
  name: string;
  degreeType: string;
}

export interface Semester {
  id: string;
  courseId: string;
  number: number;
}

export interface Lecture {
  id: string;
  topicId: string;
  title: string;
  sourceType: "youtube" | "nptel" | "custom";
  videoId: string;
  videoUrl: string;
  channelName: string;
  durationSeconds: number;
  priorityRank: number;
  isActive: boolean;
}

export interface Topic {
  id: string;
  unitId: string;
  orderIndex: number;
  title: string;
  description?: string | null;
  isHighYield?: boolean;
  lectures: Lecture[];
}

export interface Unit {
  id: string;
  subjectId: string;
  unitNumber: number;
  title: string;
  topics: Topic[];
}

export interface Subject {
  id: string;
  semesterId: string;
  code: string;
  name: string;
  credits: number;
  description: string;
  referenceBooks: string[];
  accentColor: string;
  units: Unit[];
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  instituteId: string | null;
  branchId: string | null;
  courseId: string | null;
  semesterId: string | null;
}

export interface TopicProgress {
  topicId: string;
  lectureId: string | null;
  watchedSeconds: number;
  isCompleted: boolean;
  lastWatchedAt: string;
}

export interface SubjectSummary extends Subject {
  totalTopics: number;
  completedTopics: number;
  totalDurationSeconds: number;
  watchedDurationSeconds: number;
  remainingDurationSeconds: number;
  progressPercent: number;
}
