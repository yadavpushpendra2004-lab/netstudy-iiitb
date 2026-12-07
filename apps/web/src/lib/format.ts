export interface LectureDTO {
  id: string;
  topicId: string;
  title: string;
  sourceType: string;
  videoId: string;
  videoUrl: string;
  channelName: string;
  durationSeconds: number;
  priorityRank: number;
  isActive: boolean;
}

export interface TopicDTO {
  id: string;
  unitId: string;
  orderIndex: number;
  title: string;
  description: string | null;
  isHighYield: boolean;
  lectures: LectureDTO[];
}

export interface UnitDTO {
  id: string;
  subjectId: string;
  unitNumber: number;
  title: string;
  topics: TopicDTO[];
}

export interface SubjectDTO {
  id: string;
  semesterId: string;
  code: string;
  name: string;
  credits: number;
  description: string;
  referenceBooks: string[];
  accentColor: string;
  units: UnitDTO[];
}

export interface ProgressEntry {
  topicId: string;
  lectureId: string | null;
  watchedSeconds: number;
  isCompleted: boolean;
  lastWatchedAt: string;
}

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return "0m";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

export function formatClock(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function computeSubjectStats(
  subject: SubjectDTO,
  progressMap: Record<string, ProgressEntry>
) {
  let totalTopics = 0;
  let completedTopics = 0;
  let totalSeconds = 0;
  let remainingSeconds = 0;

  for (const unit of subject.units) {
    for (const topic of unit.topics) {
      totalTopics += 1;
      const primaryLecture = topic.lectures[0];
      const dur = primaryLecture?.durationSeconds ?? 600;
      totalSeconds += dur;

      const prog = progressMap[topic.id];
      if (prog?.isCompleted) {
        completedTopics += 1;
      } else {
        const watched = Math.min(prog?.watchedSeconds ?? 0, dur);
        remainingSeconds += Math.max(0, dur - watched);
      }
    }
  }

  const progressPercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return {
    totalTopics,
    completedTopics,
    totalSeconds,
    remainingSeconds,
    progressPercent
  };
}
