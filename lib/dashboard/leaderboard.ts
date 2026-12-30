import User from "@/models/User";
import Performance from "@/models/Performance";
import Attendance from "@/models/Attendance";
import MonthlyTestResult from "@/models/MonthlyTestResult";

type AggregateByStudent = {
  _id: unknown;
  sum?: number;
  count?: number;
  present?: number;
  total?: number;
  assignedSum?: number;
  assignedCount?: number;
  legacySum?: number;
  legacyCount?: number;
};

export type StudentLeaderboardRow = {
  id: string;
  user: { name: string; studentId?: string | null };
  taskAverage: number;
  taskCount: number;
  attendanceRate: number;
  attendanceCount: number;
  monthlyAverage: number;
  monthlyCount: number;
};

/**
 * Build the existing leaderboard formula in MongoDB rather than transferring
 * every performance, attendance, and monthly-result record to the app server.
 *
 * Keep the legacy scoring rule intact: when a student has any assignment-linked
 * performance record, only assignment-linked records contribute to task average;
 * otherwise, their unlinked records are used.
 */
export async function getStudentLeaderboard(): Promise<StudentLeaderboardRow[]> {
  const users = await User.find({ role: "STUDENT", isActive: true })
    .select("name studentId")
    .lean();
  if (!users.length) return [];

  const activeStudentIds = users.map((user) => user._id);
  const [taskStats, attendanceStats, monthlyStats] = await Promise.all([
    Performance.aggregate<AggregateByStudent>([
      { $match: { student: { $in: activeStudentIds } } },
      {
        $group: {
          _id: "$student",
          assignedCount: {
            $sum: { $cond: [{ $ne: ["$assignment", null] }, 1, 0] },
          },
          assignedSum: {
            $sum: {
              $cond: [
                { $ne: ["$assignment", null] },
                { $multiply: [{ $divide: ["$score", "$maxScore"] }, 100] },
                0,
              ],
            },
          },
          legacyCount: {
            $sum: { $cond: [{ $eq: ["$assignment", null] }, 1, 0] },
          },
          legacySum: {
            $sum: {
              $cond: [
                { $eq: ["$assignment", null] },
                { $multiply: [{ $divide: ["$score", "$maxScore"] }, 100] },
                0,
              ],
            },
          },
        },
      },
    ]),
    Attendance.aggregate<AggregateByStudent>([
      { $match: { student: { $in: activeStudentIds } } },
      {
        $group: {
          _id: "$student",
          total: { $sum: 1 },
          present: {
            $sum: {
              $cond: [{ $in: ["$status", ["PRESENT", "LATE"]] }, 1, 0],
            },
          },
        },
      },
    ]),
    MonthlyTestResult.aggregate<AggregateByStudent>([
      { $match: { student: { $in: activeStudentIds } } },
      {
        $group: {
          _id: "$student",
          sum: { $sum: "$finalScore" },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const tasksByStudent = new Map(
    taskStats.map((item) => {
      const useAssignments = (item.assignedCount ?? 0) > 0;
      return [
        String(item._id),
        {
          sum: useAssignments ? item.assignedSum ?? 0 : item.legacySum ?? 0,
          count: useAssignments
            ? item.assignedCount ?? 0
            : item.legacyCount ?? 0,
        },
      ] as const;
    }),
  );
  const attendanceByStudent = new Map(
    attendanceStats.map((item) => [
      String(item._id),
      { present: item.present ?? 0, total: item.total ?? 0 },
    ] as const),
  );
  const monthlyByStudent = new Map(
    monthlyStats.map((item) => [
      String(item._id),
      { sum: item.sum ?? 0, count: item.count ?? 0 },
    ] as const),
  );

  return users
    .map((user) => {
      const id = String(user._id);
      const task = tasksByStudent.get(id) ?? { sum: 0, count: 0 };
      const attendance = attendanceByStudent.get(id) ?? {
        present: 0,
        total: 0,
      };
      const monthly = monthlyByStudent.get(id) ?? { sum: 0, count: 0 };

      return {
        id,
        user: {
          name: user.name ?? "",
          studentId: user.studentId,
        },
        taskAverage: task.count ? task.sum / task.count : 0,
        taskCount: task.count,
        attendanceRate: attendance.total
          ? (attendance.present / attendance.total) * 100
          : 0,
        attendanceCount: attendance.total,
        monthlyAverage: monthly.count ? monthly.sum / monthly.count : 0,
        monthlyCount: monthly.count,
      };
    })
    .sort(
      (a, b) =>
        b.taskAverage - a.taskAverage ||
        b.attendanceRate - a.attendanceRate ||
        b.monthlyAverage - a.monthlyAverage ||
        a.user.name.localeCompare(b.user.name),
    );
}
