import { requireRole } from "@/lib/auth/requireRole";
import { connectDB } from "@/lib/mongodb";
import { getStudentLeaderboard } from "@/lib/dashboard/leaderboard";
import ResourcePage from "@/components/dashboard/ResourcePage";

export const metadata = { title: "Student Leaderboard | AfghanUstad" };

export default async function Page() {
  await requireRole(["TEACHER"]);
  await connectDB();
  const ranked = await getStudentLeaderboard();

  return (
    <ResourcePage
      eyebrow="Teaching"
      title="Student Leaderboard"
      description="Ranking is based on ongoing-task average first, attendance rate as the next ranking factor, and monthly result average as the final tie-breaker. Attendance is not silently added to the 60%/40% monthly academic formula."
      stats={[
        { label: "Active students", value: ranked.length },
        {
          label: "Students with task scores",
          value: ranked.filter((student) => student.taskCount > 0).length,
        },
        {
          label: "Students with attendance",
          value: ranked.filter((student) => student.attendanceCount > 0).length,
        },
      ]}
      rows={ranked.slice(0, 100).map((student, index) => ({
        title: `#${index + 1} · ${student.user.name}`,
        detail: `Task average ${student.taskCount ? student.taskAverage.toFixed(1) + "%" : "No task scores"} · Attendance ${student.attendanceCount ? student.attendanceRate.toFixed(1) + "%" : "No attendance"} · Monthly average ${student.monthlyCount ? student.monthlyAverage.toFixed(1) + "%" : "Pending"}`,
        status: student.user.studentId || "Student ID pending",
        meta: `${student.taskCount} task scores · ${student.attendanceCount} attendance records`,
      }))}
      empty="The leaderboard will populate after task evaluations and attendance are recorded."
    />
  );
}
