import { prisma } from "@/lib/prisma";
import Image from "next/image";

const UserCard = async({ type }: { type: "admin" | "teacher" | "parent" | "student" }) => {

  const modelMap:Record<typeof type, any> = {
    admin: prisma.admin,
    teacher: prisma.teacher,
    student: prisma.student,
    parent: prisma.parent,
  }
const count     =  await modelMap[type].count()
  return (
    <div className="rounded-2xl odd:bg-accentLight even:bg-uiPurpleLight p-4 flex-1 min-w-[130px] border border-slate-100">
      <div className="flex justify-between items-center">
        <span className="text-[10px] bg-white px-2 py-1 rounded-full text-primary font-medium">
          2024/25
        </span>
        <Image src="/more.png" alt="" width={20} height={20} className="opacity-50" />
      </div>
      <h1 className="text-2xl font-semibold my-4 text-slate-800">{count}</h1>
      <h2 className="capitalize text-sm font-medium text-slate-500">{type}s</h2>
    </div>
  );
};

export default UserCard;
