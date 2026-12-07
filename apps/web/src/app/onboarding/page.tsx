"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, GitBranch, BookOpen, Calendar, ArrowRight } from "lucide-react";

interface SemesterOption {
  id: string;
  number: number;
}
interface CourseOption {
  id: string;
  name: string;
  degreeType: string;
  semesters: SemesterOption[];
}
interface BranchOption {
  id: string;
  name: string;
  code: string;
  courses: CourseOption[];
}
interface InstituteOption {
  id: string;
  name: string;
  shortCode: string;
  branches: BranchOption[];
}

export default function OnboardingPage() {
  const router = useRouter();
  const [institutes, setInstitutes] = useState<InstituteOption[]>([]);
  const [instituteId, setInstituteId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/institutes").then((r) => r.json()),
      fetch("/api/auth/me").then((r) => (r.ok ? r.json() : { user: null }))
    ]).then(([data, meData]) => {
      const list: InstituteOption[] = data.institutes || [];
      setInstitutes(list);
      const savedUser = meData?.user;
      if (list.length > 0) {
        const inst = list.find((i) => i.id === savedUser?.instituteId) || list[0];
        setInstituteId(inst.id);
        if (inst.branches.length > 0) {
          const br = inst.branches.find((b) => b.id === savedUser?.branchId) || inst.branches[0];
          setBranchId(br.id);
          if (br.courses.length > 0) {
            const cr = br.courses.find((c) => c.id === savedUser?.courseId) || br.courses[0];
            setCourseId(cr.id);
            const sem =
              cr.semesters.find((s) => s.id === savedUser?.semesterId) ||
              cr.semesters.find((s) => s.number === 4) ||
              cr.semesters[0];
            if (sem) setSemesterId(sem.id);
          }
        }
      }
    });
  }, []);

  const selectedInstitute = institutes.find((i) => i.id === instituteId);
  const branches = selectedInstitute?.branches || [];
  const selectedBranch = branches.find((b) => b.id === branchId);
  const courses = selectedBranch?.courses || [];
  const selectedCourse = courses.find((c) => c.id === courseId);
  const semesters = selectedCourse?.semesters || [];

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ instituteId, branchId, courseId, semesterId })
    });

    if (res.status === 401) {
      router.push("/login");
      return;
    }

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save selection");
      setSaving(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B0B0F] px-4 py-12">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#14141B] p-8 shadow-2xl">
        <span className="inline-block rounded-full bg-[#E50914]/15 px-3 py-1 text-xs font-semibold text-[#E50914]">
          Personalize Your Syllabus
        </span>
        <h1 className="mt-3 text-2xl font-bold text-white">
          Select Your Institute, Branch & Semester
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          We will organize every subject, unit, and topic lecture strictly in your syllabus order.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          <div>
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <Building2 className="h-3.5 w-3.5 text-[#E50914]" /> Institute
            </label>
            <select
              value={instituteId}
              onChange={(e) => {
                const inst = institutes.find((i) => i.id === e.target.value);
                setInstituteId(e.target.value);
                const br = inst?.branches[0];
                setBranchId(br?.id || "");
                const cr = br?.courses[0];
                setCourseId(cr?.id || "");
                setSemesterId(cr?.semesters[0]?.id || "");
              }}
              className="w-full rounded-lg border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#E50914]"
            >
              {institutes.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.name} ({inst.shortCode})
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <GitBranch className="h-3.5 w-3.5 text-[#E50914]" /> Branch
              </label>
              <select
                value={branchId}
                onChange={(e) => {
                  const br = branches.find((b) => b.id === e.target.value);
                  setBranchId(e.target.value);
                  const cr = br?.courses[0];
                  setCourseId(cr?.id || "");
                  setSemesterId(cr?.semesters[0]?.id || "");
                }}
                className="w-full rounded-lg border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#E50914]"
              >
                {branches.map((br) => (
                  <option key={br.id} value={br.id}>
                    {br.code} — {br.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <BookOpen className="h-3.5 w-3.5 text-[#E50914]" /> Course
              </label>
              <select
                value={courseId}
                onChange={(e) => {
                  const cr = courses.find((c) => c.id === e.target.value);
                  setCourseId(e.target.value);
                  setSemesterId(cr?.semesters[0]?.id || "");
                }}
                className="w-full rounded-lg border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#E50914]"
              >
                {courses.map((cr) => (
                  <option key={cr.id} value={cr.id}>
                    {cr.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <Calendar className="h-3.5 w-3.5 text-[#E50914]" /> Semester
            </label>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {semesters.map((sem) => (
                <button
                  key={sem.id}
                  type="button"
                  onClick={() => setSemesterId(sem.id)}
                  className={`rounded-lg border py-2.5 text-sm font-bold transition ${
                    semesterId === sem.id
                      ? "border-[#E50914] bg-[#E50914] text-white"
                      : "border-white/10 bg-[#0B0B0F] text-zinc-400 hover:border-white/30 hover:text-white"
                  }`}
                >
                  S{sem.number}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-zinc-500">
              Tip: IIIT Bhopal CSE Semester 4 has full DBMS, OS, DAA & CN playlists ready!
            </p>
          </div>

          <button
            type="submit"
            disabled={saving || !semesterId}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E50914] py-3 text-sm font-bold text-white shadow-lg shadow-[#E50914]/25 transition hover:bg-[#f6121d] disabled:opacity-50"
          >
            {saving ? "Saving Profile..." : "Load My Syllabus Series"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
