import Link from "next/link";
import { requireRole } from "@/lib/auth/requireRole";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import ClassRecord from "@/models/Class";
import StaffAttendance from "@/models/StaffAttendance";
import StaffPerformance from "@/models/StaffPerformance";
import StaffAdjustment from "@/models/StaffAdjustment";
import ResourcePage from "@/components/dashboard/ResourcePage";

export const metadata = { title: "Staff Management | AfghanUstad" };

type CountByStaff = { _id: unknown; count: number };
type ScoreByStaff = { _id: unknown; total: number; count: number };
type AdjustmentByStaff = { _id: unknown; gifts: number; fines: number };

export default async function Page() {
  await requireRole(["MANAGER"]);
  await connectDB();

  const [
    staff,
    guideClassCounts,
    teacherClassCounts,
    attendanceCounts,
    performanceStats,
    adjustmentStats,
  ] = await Promise.all([
    User.find({
      role: { $in: ["MANAGER", "GUIDE", "TEACHER", "STAFF"] },
    })
      .select("name role email isActive salaryAmount")
      .sort({ name: 1 })
      .lean(),
    ClassRecord.aggregate<CountByStaff>([
      { $group: { _id: "$guide", count: { $sum: 1 } } },
    ]),
    ClassRecord.aggregate<CountByStaff>([
      { $group: { _id: "$teacher", count: { $sum: 1 } } },
    ]),
    StaffAttendance.aggregate<CountByStaff>([
      { $group: { _id: "$staff", count: { $sum: 1 } } },
    ]),
    StaffPerformance.aggregate<ScoreByStaff>([
      {
        $group: {
          _id: "$staff",
          total: { $sum: "$score" },
          count: { $sum: 1 },
        },
      },
    ]),
    StaffAdjustment.aggregate<AdjustmentByStaff>([
      { $match: { status: "POSTED" } },
      {
        $group: {
          _id: "$staff",
          gifts: {
            $sum: { $cond: [{ $eq: ["$type", "GIFT"] }, "$amount", 0] },
          },
          fines: {
            $sum: { $cond: [{ $eq: ["$type", "FINE"] }, "$amount", 0] },
          },
        },
      },
    ]),
  ]);

  const toMap = (rows: CountByStaff[]) =>
    new Map(rows.map((row) => [String(row._id), row.count]));
  const guideClassesByStaff = toMap(guideClassCounts);
  const teacherClassesByStaff = toMap(teacherClassCounts);
  const attendanceByStaff = toMap(attendanceCounts);
  const performanceByStaff = new Map(
    performanceStats.map((row) => [String(row._id), row]),
  );
  const adjustmentsByStaff = new Map(
    adjustmentStats.map((row) => [String(row._id), row]),
  );

  const rows = staff.map((person) => {
    const id = String(person._id);
    const guideClasses = guideClassesByStaff.get(id) ?? 0;
    const teacherClasses = teacherClassesByStaff.get(id) ?? 0;
    const attendance = attendanceByStaff.get(id) ?? 0;
    const kpi = performanceByStaff.get(id);
    const adjustments = adjustmentsByStaff.get(id);
    const net = (adjustments?.gifts ?? 0) - (adjustments?.fines ?? 0);

    return {
      title: person.name,
      detail: `${person.role} · ${guideClasses + teacherClasses} assigned classes · ${attendance} staff attendance records · ${kpi?.count ?? 0} KPI records`,
      status: person.isActive ? "Active" : "Inactive",
      meta: `Base salary ${Number(person.salaryAmount || 0).toLocaleString()} AFN · adjustments ${net.toLocaleString()} AFN · average KPI ${kpi?.count ? Math.round(kpi.total / kpi.count) : "—"}`,
    };
  });

  return (
    <div className="space-y-5">
      <ResourcePage
        eyebrow="People"
        title="Staff Management"
        description="Review teachers, Skill Center guides, managers, and other staff, including assigned classes, daily attendance, KPI evaluations, and net fines/gifts."
        stats={[
          { label: "Staff accounts", value: staff.length },
          { label: "Active staff", value: staff.filter((x) => x.isActive).length },
          { label: "Teachers", value: staff.filter((x) => x.role === "TEACHER").length },
          { label: "Skill Center guides", value: staff.filter((x) => x.role === "GUIDE").length },
        ]}
        rows={rows}
        empty="No staff accounts have been created yet."
      />
      <div className="flex flex-wrap gap-3">
        <Link
          href="/manager/staff-attendance"
          className="rounded-lg border px-4 py-2 text-sm font-semibold text-[#0B6B4F]"
        >
          Daily staff attendance
        </Link>
        <Link
          href="/manager/staff-performance"
          className="rounded-lg border px-4 py-2 text-sm font-semibold text-[#0B6B4F]"
        >
          Staff KPI
        </Link>
        <Link
          href="/manager/staff-adjustments"
          className="rounded-lg border px-4 py-2 text-sm font-semibold text-[#0B6B4F]"
        >
          Fines & gifts
        </Link>
      </div>
    </div>
  );
}
