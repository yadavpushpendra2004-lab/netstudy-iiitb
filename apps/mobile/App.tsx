import React, { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { StatusBar } from "expo-status-bar";
import YoutubePlayer from "react-native-youtube-iframe";

const API_BASE = process.env.EXPO_PUBLIC_API_URL || "https://netstudy-iiitb.vercel.app";

interface Lecture {
  id: string;
  videoId: string;
  channelName: string;
  durationSeconds: number;
}
interface Topic {
  id: string;
  orderIndex: number;
  title: string;
  isHighYield: boolean;
  lectures: Lecture[];
}
interface Unit {
  id: string;
  unitNumber: number;
  title: string;
  topics: Topic[];
}
interface Subject {
  id: string;
  code: string;
  name: string;
  units: Unit[];
}
interface ProgressEntry {
  topicId: string;
  isCompleted: boolean;
  watchedSeconds: number;
}

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState("student@iiitbhopal.ac.in");
  const [password, setPassword] = useState("iiitbhopal123");
  const [error, setError] = useState("");

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [progress, setProgress] = useState<Record<string, ProgressEntry>>({});
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [activeTopic, setActiveTopic] = useState<Topic | null>(null);

  async function handleLogin() {
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
        return;
      }
      setToken(data.token);
      await loadSyllabus(data.token);
    } catch {
      setError(`Cannot reach server at ${API_BASE}`);
    }
  }

  async function loadSyllabus(authToken: string) {
    const res = await fetch(`${API_BASE}/api/syllabus`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    const data = await res.json();
    setSubjects(data.subjects || []);
    setProgress(data.progress || {});
  }

  async function markCompleted(topic: Topic) {
    if (!token) return;
    const lecId = topic.lectures[0]?.id;
    const dur = topic.lectures[0]?.durationSeconds ?? 600;
    const nextDone = !progress[topic.id]?.isCompleted;

    setProgress((prev) => ({
      ...prev,
      [topic.id]: { topicId: topic.id, isCompleted: nextDone, watchedSeconds: dur }
    }));

    await fetch(`${API_BASE}/api/progress`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        topicId: topic.id,
        lectureId: lecId,
        watchedSeconds: dur,
        isCompleted: nextDone
      })
    });
  }

  if (!token) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.authCard}>
          <Text style={styles.brand}>
            NET<Text style={{ color: "#E50914" }}>STUDY</Text>
          </Text>
          <Text style={styles.subtitle}>IIIT Bhopal Syllabus Streaming App</Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor="#71717A"
            autoCapitalize="none"
          />
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor="#71717A"
            secureTextEntry
          />

          <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin}>
            <Text style={styles.primaryBtnText}>Sign In & Stream</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (selectedSubject) {
    const activeVideoId = activeTopic?.lectures[0]?.videoId;
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => {
              setSelectedSubject(null);
              setActiveTopic(null);
            }}
          >
            <Text style={styles.backLink}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {selectedSubject.code}: {selectedSubject.name}
          </Text>
        </View>

        {activeVideoId ? (
          <View style={styles.playerBox}>
            <YoutubePlayer height={220} play videoId={activeVideoId} />
            <View style={styles.playerMeta}>
              <Text style={styles.topicTitle}>{activeTopic?.title}</Text>
              {activeTopic && (
                <TouchableOpacity
                  style={styles.completeBtn}
                  onPress={() => markCompleted(activeTopic)}
                >
                  <Text style={styles.completeBtnText}>
                    {progress[activeTopic.id]?.isCompleted ? "✓ Completed" : "Mark Completed"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        ) : null}

        <ScrollView style={{ flex: 1, paddingHorizontal: 16 }}>
          {selectedSubject.units.map((unit) => (
            <View key={unit.id} style={styles.unitBlock}>
              <Text style={styles.unitTitle}>
                Unit {unit.unitNumber}: {unit.title}
              </Text>
              {unit.topics.map((topic) => {
                const done = progress[topic.id]?.isCompleted;
                return (
                  <TouchableOpacity
                    key={topic.id}
                    style={[
                      styles.episodeRow,
                      activeTopic?.id === topic.id && styles.episodeActive
                    ]}
                    onPress={() => setActiveTopic(topic)}
                  >
                    <Text style={styles.episodeText}>
                      {done ? "✓ " : "▶ "}Ep {topic.orderIndex}: {topic.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <ScrollView style={{ padding: 16 }}>
        <Text style={styles.brand}>
          SYLLA<Text style={{ color: "#E50914" }}>STREAM</Text>
        </Text>
        <Text style={styles.subtitle}>Your IIIT Bhopal Semester Series</Text>

        {subjects.map((subj) => {
          let total = 0;
          let done = 0;
          subj.units.forEach((u) =>
            u.topics.forEach((t) => {
              total += 1;
              if (progress[t.id]?.isCompleted) done += 1;
            })
          );
          return (
            <TouchableOpacity
              key={subj.id}
              style={styles.subjectCard}
              onPress={() => {
                setSelectedSubject(subj);
                setActiveTopic(subj.units[0]?.topics[0] || null);
              }}
            >
              <Text style={styles.subjectCode}>{subj.code}</Text>
              <Text style={styles.subjectName}>{subj.name}</Text>
              <Text style={styles.subjectMeta}>
                {done}/{total} Topics Completed • {subj.units.length} Units
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0F" },
  authCard: { flex: 1, justifyContent: "center", padding: 24 },
  brand: { fontSize: 28, fontWeight: "900", color: "#FFFFFF", letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: "#A1A1AA", marginTop: 4, marginBottom: 24 },
  error: { color: "#F87171", marginBottom: 12, fontSize: 13 },
  input: {
    backgroundColor: "#14141B",
    borderColor: "#27272A",
    borderWidth: 1,
    borderRadius: 10,
    color: "#FFFFFF",
    padding: 14,
    marginBottom: 12
  },
  primaryBtn: {
    backgroundColor: "#E50914",
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
    marginTop: 6
  },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 15 },
  subjectCard: {
    backgroundColor: "#14141B",
    borderColor: "#27272A",
    borderWidth: 1,
    borderRadius: 14,
    padding: 18,
    marginBottom: 14
  },
  subjectCode: { color: "#E50914", fontWeight: "800", fontSize: 12 },
  subjectName: { color: "#FFFFFF", fontWeight: "800", fontSize: 18, marginTop: 4 },
  subjectMeta: { color: "#A1A1AA", fontSize: 12, marginTop: 8 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#27272A"
  },
  backLink: { color: "#E50914", fontWeight: "700", fontSize: 14 },
  headerTitle: { color: "#FFFFFF", fontWeight: "800", fontSize: 16, flex: 1 },
  playerBox: { backgroundColor: "#14141B", marginBottom: 12 },
  playerMeta: { padding: 14, gap: 10 },
  topicTitle: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
  completeBtn: {
    alignSelf: "flex-start",
    backgroundColor: "#27272A",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8
  },
  completeBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
  unitBlock: { marginBottom: 18 },
  unitTitle: { color: "#D4D4D8", fontWeight: "800", fontSize: 14, marginBottom: 8 },
  episodeRow: {
    backgroundColor: "#14141B",
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#27272A"
  },
  episodeActive: { borderColor: "#E50914" },
  episodeText: { color: "#FFFFFF", fontSize: 13, fontWeight: "600" }
});
