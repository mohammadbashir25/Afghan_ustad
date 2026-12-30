import Link from "next/link";
import { requireStudent } from "@/lib/student/session";
import { connectDB } from "@/lib/mongodb";
import { getStudentLeaderboard } from "@/lib/dashboard/leaderboard";

export const metadata = { title: "Leaderboard | AfghanUstad" };

export default async function StudentLeaderboardPage() {
  const session = await requireStudent();
  await connectDB();
  const ranked = await getStudentLeaderboard();
  const mine = ranked.find((student) => student.id === session.user.id);
  const myRank = mine
    ? ranked.findIndex((student) => student.id === mine.id) + 1
    : null;
  const visible = ranked.slice(0, 30);
  if (mine && !visible.some((student) => student.id === mine.id)) {
    visible.push(mine);
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-[#053B2E] p-6 text-white">
        <p className="text-sm text-white/70">STUDENT PERFORMANCE</p>
        <h1 className="mt-2 text-2xl font-bold">Leaderboard</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/80">
          Ranking uses ongoing task average first and attendance rate as the
          next ranking factor. Monthly final results are displayed for context.
          No attendance percentage has been added to the monthly academic score.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-white/10 p-4">
            <p className="text-sm text-white/70">Your rank</p>
            <p className="mt-1 text-2xl font-bold">
              {myRank ? `#${myRank}` : "—"}
            </p>
          </div>
          <div className="rounded-xl bg-white/10 p-4">
            <p className="text-sm text-white/70">Task average</p>
            <p className="mt-1 text-2xl font-bold">
              {mine ? `${mine.taskAverage.toFixed(1)}%` : "—"}
            </p>
          </div>
          <div className="rounded-xl bg-white/10 p-4">
            <p className="text-sm text-white/70">Attendance</p>
            <p className="mt-1 text-2xl font-bold">
              {mine ? `${mine.attendanceRate.toFixed(1)}%` : "—"}
            </p>
          </div>
          <div className="rounded-xl bg-white/10 p-4">
            <p className="text-sm text-white/70">Students ranked</p>
            <p className="mt-1 text-2xl font-bold">{ranked.length}</p>
          </div>
        </div>
      </section>
      <section className="overflow-hidden rounded-xl border border-[#DCE7E2] bg-white">
        <div className="border-b border-[#DCE7E2] px-5 py-4">
          <h2 className="font-semibold text-[#053B2E]">Student ranking</h2>
          <p className="mt-1 text-xs text-slate-500">
            Task average is the primary ranking factor; attendance rate breaks
            ties, then monthly result average.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Student leaderboard rankings</caption>
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th scope="col" className="p-3">Rank</th>
                <th scope="col" className="p-3">Student</th>
                <th scope="col" className="p-3">Task average</th>
                <th scope="col" className="p-3">Attendance</th>
                <th scope="col" className="p-3">Monthly average</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((student) => {
                const rank =
                  ranked.findIndex((entry) => entry.id === student.id) + 1;
                const isMine = student.id === session.user.id;
                return (
                  <tr
                    key={student.id}
                    className={`border-t ${isMine ? "bg-[#FFF9DB]" : ""}`}
                  >
                    <td className="p-3 font-semibold">
                      #{rank}
                      {isMine && (
                        <span className="ml-2 rounded-full bg-[#F4C430] px-2 py-0.5 text-[10px] text-[#053B2E]">
                          You
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-medium">
                      {student.user.name}
                      <span className="ml-2 text-xs text-slate-500">
                        {student.user.studentId || ""}
                      </span>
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
                  </tr>
                );
              })}
              {!visible.length && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    The leaderboard will appear after task evaluations and
                    attendance are recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <Link
        href="/student"
        className="inline-block text-sm font-semibold text-[#0B6B4F]"
      >
        ← Dashboard
      </Link>
    </div>
  );
}
