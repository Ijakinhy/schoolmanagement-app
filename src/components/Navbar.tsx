import { UserButton } from "@clerk/nextjs";
import { currentUser } from "@clerk/nextjs/server";
import Image from "next/image";
import React from "react";

const Navbar = async () => {
  const user = await currentUser();
  const role = (user?.publicMetadata as { role: string }).role
  return (
    <div className="flex items-center justify-between p-4">
      {/* SEARCH BAR */}
      <div className="hidden md:flex items-center gap-2 text-xs rounded-full ring-[1.5px] ring-slate-300 px-3 bg-slate-50">
        <Image src="/search.png" alt="" width={14} height={14} className="opacity-50" />
        <input
          type="text"
          placeholder="Search..."
          className="w-[200px] p-2 bg-transparent outline-none text-slate-600 placeholder:text-slate-400"
        />
      </div>
      {/* ICONS AND USER */}
      <div className="flex items-center gap-6 justify-end w-full">
        <div className="bg-slate-100 rounded-full w-8 h-8 flex items-center justify-center cursor-pointer hover:bg-slate-200 transition-colors">
          <Image src="/message.png" alt="" width={18} height={18} className="opacity-60" />
        </div>
        <div className="bg-slate-100 rounded-full w-8 h-8 flex items-center justify-center cursor-pointer hover:bg-slate-200 transition-colors relative">
          <Image src="/announcement.png" alt="" width={18} height={18} className="opacity-60" />
          <div className="absolute -top-2 -right-2 w-5 h-5 flex items-center justify-center bg-primary text-white rounded-full text-xs font-medium">
            1
          </div>
        </div>
        <div className="flex flex-col">
          <span className="text-xs leading-3 font-medium text-slate-700">{user?.firstName + " " + user?.fullName}</span>
          <span className="text-[10px] text-slate-500 text-right capitalize">{role}</span>
        </div>
        <UserButton defaultOpen={false} />
      </div>
    </div>
  );
};

export default Navbar;
