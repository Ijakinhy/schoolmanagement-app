import { role } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { getCurrentUserAndRole } from "@/lib/utils";

const Announcements = async () => {

  const { currentUserId } = await getCurrentUserAndRole();


  const roleConditions = {
    teacher: { lessons: { some: { teacherId: currentUserId! } } },
    student: { students: { some: { id: currentUserId! } } },
    parent: { students: { some: { parentId: currentUserId! } } },
  }

  const announcements = await prisma.announcement.findMany({
    orderBy: { date: "desc" },
    take: 4,
    where: {
      OR: [
        {
          classId: null,
        },
        {
          class: roleConditions[role as keyof typeof roleConditions] || {},
        }

      ]
    }
  })

  const bgColors = ["bg-accentLight", "bg-uiPurpleLight", "bg-uiSkyLight", "bg-slate-50"]


  return (
    <div className="bg-white p-4 rounded-md shadow-sm">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-800">Announcements</h1>
        <span className="text-xs text-primary hover:underline cursor-pointer">View All</span>
      </div>
      <div className="flex flex-col gap-4 mt-4">
        {announcements.map((announcement, index) => (
          <div className={`${bgColors[index % bgColors.length]} rounded-md p-4 border border-slate-100`} key={announcement.id}>
            <div className="flex items-center justify-between">
              <h2 className="font-medium text-slate-700">{announcement.title}</h2>
              <span className="text-xs text-slate-500 bg-white rounded-md px-2 py-1">
                {announcement.date.toLocaleDateString("en-US", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              {announcement.description}
            </p>
          </div>
        ))}


      </div>
    </div>
  );
};

export default Announcements;
