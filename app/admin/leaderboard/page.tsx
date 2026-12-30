import { requireRole } from "@/lib/auth/requireRole";
import { connectDB } from "@/lib/mongodb";
import TalentBookmark from "@/models/TalentBookmark";
import { bookmarkTalentAction } from "./actions";
import { getStudentLeaderboard } from "@/lib/dashboard/leaderboard";
import ResourcePage from "@/components/dashboard/ResourcePage";

export const metadata = { title: "Leaderboard & Talent | AfghanUstad" };

const field =
  "w-full rounded-lg border border-[#DCE7E2] px-3 py-2 text-sm";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ bookmarked?: string; error?: string }>;
}) {
  await requireRole(["SUPER_ADMIN"]);
  await connectDB();

  const [ranked, bookmarks, params] = await Promise.all([
    getStudentLeaderboard(),
    TalentBookmark.find()
      .populate("student", "name studentId")
      .sort({ updatedAt: -1 })
      .lean(),
    searchParams,
  ]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-[#0B6B4F]">Learning</p>
        <h2 className="mt-1 text-2xl font-bold text-[#053B2E]">
          Leaderboard & Talent
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Rank by ongoing task average first, attendance rate second, and
          monthly result average as a final tie-breaker. Monthly academic
          results remain 60% ongoing tasks and 40% test score; attendance is
          not silently added to that formula.
        </p>
      </header>
      {params.bookmarked && (
        <p role="status" aria-live="polite" className="rounded-lg bg-[#E6F4EE] p-3 text-sm text-[#053B2E]">
          Talent bookmark saved.
        </p>
      )}
      {params.error && (
        <p role="alert" aria-live="assertive" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          Could not save that bookmark. Please check the student and note.
        </p>
      )}
      <section className="overflow-hidden rounded-xl border border-[#DCE7E2] bg-white">
        <div className="border-b border-[#DCE7E2] p-4">
          <h2 className="font-semibold text-[#053B2E]">Student rankings</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Student ranking and talent bookmark actions</caption>
            <thead className="bg-slate-50">
              <tr>
                <th scope="col" className="p-3">Rank</th>
                <th scope="col" className="p-3">Student</th>
                <th scope="col" className="p-3">Task average</th>
                <th scope="col" className="p-3">Attendance</th>
                <th scope="col" className="p-3">Monthly average</th>
                <th scope="col" className="p-3">Talent bookmark</th>
              </tr>
            </thead>
            <tbody>
              {ranked.slice(0, 100).map((student, index) => (
                <tr key={student.id} className="border-t align-top">
                  <td className="p-3 font-semibold">#{index + 1}</td>
                  <td className="p-3">
                    <p className="font-medium">{student.user.name}</p>
                    <p className="text-xs text-slate-500">
                      {student.user.studentId || "No student ID"}
                    </p>
                  </td>
                  <td className="p-3 font-semibold text-[#0B6B4F]">
                    {student.taskCount
                      ? `${student.taskAverage.toFixed(1)}%`
                      : "No task scores"}
                  </td>
                  <td className="p-3">
                    {student.attendanceCount
                      ? `${student.attendanceRate.toFixed(1)}%`
                      : "No attendance"}
                  </td>
                  <td className="p-3">
                    {student.monthlyCount
                      ? `${student.monthlyAverage.toFixed(1)}%`
                      : "Pending"}
                  </td>
                  <td className="min-w-64 p-3">
                    <form action={bookmarkTalentAction} className="space-y-2">
                      <input
                        type="hidden"
                        name="studentId"
                        value={student.id}
                      />
                      <label className="sr-only" htmlFor={`talent-note-${student.id}`}>
                        Reason or opportunity note for {student.user.name}
                      </label>
                      <input
                        id={`talent-note-${student.id}`}
                        name="note"
                        maxLength={1000}
                        placeholder="Reason / opportunity note"
                        className={field}
                      />
                      <button className="rounded-lg bg-[#0B6B4F] px-3 py-2 text-xs font-semibold text-white">
                        Bookmark student
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
              {!ranked.length && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-500">
                    Leaderboard appears after active students, task scores,
                    and attendance are recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <ResourcePage
        eyebrow="Talent"
        title="Bookmarked talent"
        description="Students bookmarked for future opportunities."
        rows={bookmarks.map((bookmark) => ({
          title:
            (bookmark.student as unknown as { name?: string } | null)?.name ||
            "Student record unavailable",
          detail: bookmark.note || "No note added",
          status: "Bookmarked",
          meta: new Date(bookmark.updatedAt).toLocaleDateString("en-GB"),
        }))}
        empty="No students have been bookmarked yet."
      />
    </div>
  );
}
