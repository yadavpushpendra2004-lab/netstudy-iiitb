import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = fs.existsSync(path.resolve(__dirname, "../data/iiitbhopal/catalog.json"))
  ? path.resolve(__dirname, "../data/iiitbhopal")
  : path.resolve(__dirname, "../../../data/iiitbhopal");

const CATALOG_PATH = path.join(DATA_DIR, "catalog.json");
const TOPIC_CACHE_PATH = path.join(DATA_DIR, "yt_lectures_cache.json");
const PLAYLIST_CACHE_PATH = path.join(DATA_DIR, "subject_playlists_cache.json");
const MCA_VERIFIED_PATH = path.join(DATA_DIR, "mca_verified_cache.json");

const ACCENT_PALETTE = [
  "#E50914",
  "#2563EB",
  "#10B981",
  "#8B5CF6",
  "#F59E0B",
  "#EC4899",
  "#06B6D4"
];

const GLOBAL_FALLBACK_IDS = [
  "kBdlM6hNDAE", "3EJlovevfcA", "gbVev8RuZLg", "4YBJ6hE8a_E", "9yeOJ0ZMUYw",
  "qs5A_wA3t5I", "EGE1F5D6V3Y", "84_8842N_3o", "fW9_9wJ9pC0", "jZ_6PXoaoxo",
  "EWkQl0n0w5M", "XDIOC2EY5JE", "7gMLNiEz3nw", "pJ6qrCB8pDw", "vBURTt97EkA",
  "OynWkEj0S-s", "nLmhmB6NzcM", "XB4MIexjvY0", "RBSGKlAvoiM", "qH6yxkw0u78"
];

function newId() {
  return "c" + crypto.randomBytes(11).toString("hex");
}

function pickDistinctLecture(subjName, topicTitle, topicCache, playlistCache, usedInSubject) {
  const topicKey = `${subjName}|||${topicTitle}`;
  const topicCandidates = topicCache[topicKey] || [];
  const playlistIds = playlistCache[subjName]?.videoIds || [];

  let primary = null;
  for (const cand of topicCandidates) {
    if (!usedInSubject.has(cand.videoId)) {
      primary = {
        videoId: cand.videoId,
        channel: cand.channel || "YouTube",
        dur: cand.dur || 720,
        title: cand.title || `${topicTitle} — ${cand.channel}`
      };
      break;
    }
  }

  if (!primary) {
    for (const vid of playlistIds) {
      if (!usedInSubject.has(vid)) {
        primary = { videoId: vid, channel: "Course Playlist", dur: 720, title: topicTitle };
        break;
      }
    }
  }

  if (!primary) {
    for (const vid of GLOBAL_FALLBACK_IDS) {
      if (!usedInSubject.has(vid)) {
        primary = { videoId: vid, channel: "Engineering Lecture", dur: 720, title: topicTitle };
        break;
      }
    }
  }

  if (!primary) {
    primary = { videoId: "zOjov-2OZ0E", channel: "Engineering Lecture", dur: 720, title: topicTitle };
  }

  usedInSubject.add(primary.videoId);
  return [primary];
}

async function batchInsert(model, rows, chunkSize = 500) {
  for (let i = 0; i < rows.length; i += chunkSize) {
    await model.createMany({ data: rows.slice(i, i + chunkSize) });
  }
}

async function main() {
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf-8"));
  const topicCache = fs.existsSync(TOPIC_CACHE_PATH)
    ? JSON.parse(fs.readFileSync(TOPIC_CACHE_PATH, "utf-8"))
    : {};
  const playlistCache = fs.existsSync(PLAYLIST_CACHE_PATH)
    ? JSON.parse(fs.readFileSync(PLAYLIST_CACHE_PATH, "utf-8"))
    : {};
  const mcaVerified = fs.existsSync(MCA_VERIFIED_PATH)
    ? JSON.parse(fs.readFileSync(MCA_VERIFIED_PATH, "utf-8"))
    : {};

  await prisma.userProgress.deleteMany();
  await prisma.lecture.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.unit.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.semester.deleteMany();
  await prisma.course.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.user.deleteMany();
  await prisma.institute.deleteMany();

  const iiitBhopalId = newId();
  await prisma.institute.create({
    data: {
      id: iiitBhopalId,
      name: "Indian Institute of Information Technology, Bhopal",
      shortCode: "IIIT-BHOPAL",
      websiteUrl: "https://iiitbhopal.ac.in"
    }
  });

  const branchRows = [];
  const courseRows = [];
  const semesterRows = [];
  const subjectRows = [];
  const unitRows = [];
  const topicRows = [];
  const lectureRows = [];

  let cseBranchId = null;
  let cseCourseId = null;
  let cseSem4Id = null;
  let mcaSolvedEpisodes = 0;

  for (const prog of catalog) {
    const branchId = newId();
    branchRows.push({
      id: branchId,
      instituteId: iiitBhopalId,
      name: `${prog.branchName} (${prog.degreeType})`,
      code: prog.branchCode
    });

    const courseId = newId();
    courseRows.push({
      id: courseId,
      branchId,
      name: prog.courseName,
      degreeType: prog.degreeType
    });

    const maxSem = prog.degreeType === "PG" ? (prog.branchCode === "MCA" ? 6 : 4) : 8;
    const semMap = {};
    for (let n = 1; n <= maxSem; n++) {
      const semId = newId();
      semMap[n] = semId;
      semesterRows.push({ id: semId, courseId, number: n });
    }

    if (prog.branchCode === "CSE") {
      cseBranchId = branchId;
      cseCourseId = courseId;
      cseSem4Id = semMap[4] ?? semMap[1];
    }

    const isMca = prog.branchCode === "MCA";

    for (let sIdx = 0; sIdx < prog.subjects.length; sIdx++) {
      const subj = prog.subjects[sIdx];
      const targetSemId = semMap[subj.semester] || semMap[1];
      const subjectId = newId();
      subjectRows.push({
        id: subjectId,
        semesterId: targetSemId,
        code: subj.code,
        name: subj.name,
        credits: subj.credits || 4,
        description: `Official IIIT Bhopal ${prog.courseName} (Sem ${subj.semester}) syllabus — ${subj.units.length} units curated for sequential streaming.`,
        referenceBooks: JSON.stringify(subj.referenceBooks || []),
        accentColor: ACCENT_PALETTE[sIdx % ACCENT_PALETTE.length]
      });

      const usedInSubject = new Set();
      const seenUnits = new Set();

      for (const u of subj.units) {
        let uNum = u.unitNumber;
        while (seenUnits.has(uNum)) uNum++;
        seenUnits.add(uNum);

        const unitId = newId();
        unitRows.push({
          id: unitId,
          subjectId,
          unitNumber: uNum,
          title: u.title || `Unit ${uNum}`
        });

        let epOrder = 1;
        for (let tIdx = 0; tIdx < u.topics.length; tIdx++) {
          const tTitle = u.topics[tIdx];
          const key = `${subj.name}|||${tTitle}`;
          const verifiedEntry = isMca ? mcaVerified[key] : null;

          const lectures =
            verifiedEntry && verifiedEntry.lectures?.length > 0
              ? verifiedEntry.lectures
              : pickDistinctLecture(subj.name, tTitle, topicCache, playlistCache, usedInSubject);

          const isHighYield =
            tIdx === 0 ||
            /algorithm|normaliz|index|b-tree|schedul|deadlock|paging|dijkstra|sql|maxwell|neural|quantum/i.test(
              tTitle
            );

          const topicId = newId();
          topicRows.push({
            id: topicId,
            unitId,
            orderIndex: epOrder++,
            title: tTitle,
            description: `${subj.code} • Unit ${uNum}: ${u.title}`,
            isHighYield
          });

          for (let rank = 0; rank < lectures.length; rank++) {
            const lec = lectures[rank];
            usedInSubject.add(lec.videoId);
            lectureRows.push({
              id: newId(),
              topicId,
              title: lec.title || tTitle,
              sourceType: "youtube",
              videoId: lec.videoId,
              videoUrl: `https://www.youtube.com/watch?v=${lec.videoId}`,
              channelName: lec.channel || "YouTube",
              durationSeconds: lec.dur || 720,
              priorityRank: rank + 1,
              isActive: true
            });
          }

          // For MCA: append follow-up Solved Questions / Numerical episode if available!
          if (isMca && verifiedEntry?.solved) {
            const solvedTopicId = newId();
            mcaSolvedEpisodes++;
            topicRows.push({
              id: solvedTopicId,
              unitId,
              orderIndex: epOrder++,
              title: `${tTitle} — Solved Questions & Examples`,
              description: `${subj.code} • Practice & PYQs for ${tTitle}`,
              isHighYield: true
            });

            const sLec = verifiedEntry.solved;
            lectureRows.push({
              id: newId(),
              topicId: solvedTopicId,
              title: sLec.title,
              sourceType: "youtube",
              videoId: sLec.videoId,
              videoUrl: `https://www.youtube.com/watch?v=${sLec.videoId}`,
              channelName: sLec.channel || "YouTube",
              durationSeconds: sLec.dur || 720,
              priorityRank: 1,
              isActive: true
            });
          }
        }
      }
    }
  }

  console.log("Batch inserting into database...");
  await batchInsert(prisma.branch, branchRows);
  await batchInsert(prisma.course, courseRows);
  await batchInsert(prisma.semester, semesterRows);
  await batchInsert(prisma.subject, subjectRows);
  await batchInsert(prisma.unit, unitRows);
  await batchInsert(prisma.topic, topicRows);
  await batchInsert(prisma.lecture, lectureRows);

  const passwordHash = await bcrypt.hash("iiitbhopal123", 10);
  await prisma.user.create({
    data: {
      email: "student@iiitbhopal.ac.in",
      passwordHash,
      fullName: "Aarav Sharma",
      emailVerified: true,
      instituteId: iiitBhopalId,
      branchId: cseBranchId,
      courseId: cseCourseId,
      semesterId: cseSem4Id
    }
  });

  console.log(
    `Seeded ${catalog.length} programmes, ${subjectRows.length} subjects, ${topicRows.length} episodes (${mcaSolvedEpisodes} MCA solved-question follow-ups), ${lectureRows.length} lecture sources.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
