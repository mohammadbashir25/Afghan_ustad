import { requireRole } from "@/lib/auth/requireRole";
import { connectDB } from "@/lib/mongodb";
import ClassRecord from "@/models/Class";
import User from "@/models/User";
import Enrollment from "@/models/Enrollment";

export const metadata = { title: "My Students | AfghanUstad" };

type CourseRef = { _id?: unknown; title?: string } | string | null;
type ClassRow = {
  _id: unknown;
  name: string;
  schedule: string;
  course?: CourseRef;
};
type CandidateStudent = {
  _id: unknown;
  name: string;
  studentId?: string | null;
  username?: string | null;
  whatsappNumber?: string | null;
  fatherName?: string | null;
  class?: unknown;
  course?: unknown;
  courseName?: string | null;
};
type ActiveEnrollment = { _id: unknown; class: unknown; student: unknown };

const idOf = (value: unknown) =>
  value && typeof value === "object" && "_id" in value
    ? String((value as { _id: unknown })._id)
    : String(value ?? "");

export default async function GuideStudents() {
  const session = await requireRole(["GUIDE"]);
  await connectDB();

  const classes = (await ClassRecord.find({ guide: session.user.id })
    .populate("course", "title")
    .sort({ name: 1 })
    .lean()) as unknown as ClassRow[];

  const classIds = classes.map((cls) => cls._id);
  const legacyConditions = classes.flatMap((cls) => {
    const course = cls.course && typeof cls.course === "object"
      ? cls.course as Exclude<CourseRef, string | null>
      : null;
    return [
      { class: cls._id },
      ...(course?._id
        ? [{ class: null, course: course._id }]
        : []),
      ...(course?.title
        ? [{ class: null, courseName: course.title }]
        : []),
    ];
  });

  const [activeEnrollments, legacyCandidates] = await Promise.all([
    classIds.length
      ? Enrollment.find({ class: { $in: classIds }, status: "ACTIVE" })
          .select("class student")
          .lean()
      : Promise.resolve([] as ActiveEnrollment[]),
    legacyConditions.length
      ? User.find({
          role: "STUDENT",
          isActive: true,
          $or: legacyConditions,
        })
          .select("name studentId username whatsappNumber fatherName class course courseName")
          .lean()
      : Promise.resolve([] as CandidateStudent[]),
  ]);

  const legacyIds = legacyCandidates.map((student) => student._id);
  const studentsWithAnyEnrollment = legacyIds.length
    ? await Enrollment.distinct("student", {
        student: { $in: legacyIds },
      })
    : [];
  const studentsWithAnyEnrollmentSet = new Set(
    studentsWithAnyEnrollment.map(String),
  );

  const eligibleLegacyCandidates = legacyCandidates.filter(
    (student) => !studentsWithAnyEnrollmentSet.has(String(student._id)),
  );
  const studentIds = new Set([
    ...activeEnrollments.map((enrollment) => String(enrollment.student)),
    ...eligibleLegacyCandidates.map((student) => String(student._id)),
  ]);

  const rosterUsers = studentIds.size
    ? ((await User.find({
        _id: { $in: [...studentIds] },
        role: "STUDENT",
        isActive: true,
      })
        .select("name studentId username whatsappNumber fatherName")
        .sort({ name: 1 })
        .lean()) as unknown as CandidateStudent[])
    : [];

  const studentById = new Map(
    rosterUsers.map((student) => [String(student._id), student]),
  );
  const legacyByClass = new Map<string, Set<string>>();
  for (const cls of classes) {
    const course = cls.course && typeof cls.course === "object"
      ? cls.course as Exclude<CourseRef, string | null>
      : null;
    const matching = eligibleLegacyCandidates
      .filter((student) => {
        if (idOf(student.class) === String(cls._id)) return true;
        if (student.class) return false;
        return Boolean(
          (course?._id && idOf(student.course) === String(course._id)) ||
          (course?.title && student.courseName === course.title),
        );
      })
      .map((student) => String(student._id));
    legacyByClass.set(String(cls._id), new Set(matching));
  }

  const enrollmentsByClass = new Map<string, Set<string>>();
  for (const enrollment of activeEnrollments) {
    const classId = idOf(enrollment.class);
    const current = enrollmentsByClass.get(classId) ?? new Set<string>();
    current.add(idOf(enrollment.student));
    enrollmentsByClass.set(classId, current);
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-[#053B2E]">My Students</h1>
        <p className="mt-2 text-sm text-slate-500">
          Only students with active enrollments in your assigned classes are shown.
        </p>
      </header>
      {classes.map((cls) => {
        const course = cls.course && typeof cls.course === "object"
          ? cls.course as Exclude<CourseRef, string | null>
          : null;
        const ids = new Set([
          ...(enrollmentsByClass.get(String(cls._id)) ?? []),
          ...(legacyByClass.get(String(cls._id)) ?? []),
        ]);
        const roster = [...ids]
          .map((id) => studentById.get(id))
          .filter((student): student is CandidateStudent => Boolean(student));

        return (
          <section
            key={String(cls._id)}
            className="overflow-hidden rounded-xl border border-[#DCE7E2] bg-white"
          >
            <div className="border-b bg-slate-50 p-4">
              <h2 className="font-semibold text-[#053B2E]">{cls.name}</h2>
              <p className="text-sm text-slate-500">
                {course?.title || "Course"} · {cls.schedule}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Students in {cls.name}</caption>
                <thead>
                  <tr>
                    <th scope="col" className="p-3">Student</th>
                    <th scope="col" className="p-3">Student ID</th>
                    <th scope="col" className="p-3">WhatsApp</th>
                    <th scope="col" className="p-3">Father&apos;s name</th>
                  </tr>
                </thead>
                <tbody>
                  {roster.map((student) => (
                    <tr key={String(student._id)} className="border-t">
                      <td className="p-3 font-medium">{student.name}</td>
                      <td className="p-3">{student.studentId || "—"}</td>
                      <td className="p-3">{student.whatsappNumber || "—"}</td>
                      <td className="p-3">{student.fatherName || "—"}</td>
                    </tr>
                  ))}
                  {!roster.length && (
                    <tr>
                      <td colSpan={4} className="p-5 text-sm text-slate-500">
                        No active students are enrolled in this class yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
      {!classes.length && (
        <p className="rounded-xl border border-dashed border-[#DCE7E2] bg-white p-6 text-sm text-slate-500">
          No classes are assigned to you yet.
        </p>
      )}
    </div>
  );
}
