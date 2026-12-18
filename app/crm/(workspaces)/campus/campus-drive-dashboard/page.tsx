export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import { Building2, Calendar, Users, TrendingUp } from "lucide-react";



export default async function CampusDriveDashboard() {
  const [totalColleges, activeColleges, totalDrives, upcomingDrives, totalExpectedStudents] = await Promise.all([
    prisma.college.count(),
    prisma.college.count({ where: { status: 'active' } }),
    prisma.campusDrive.count(),
    prisma.campusDrive.count({ where: { status: 'scheduled' } }),
    prisma.campusDrive.aggregate({ _sum: { expectedStudents: true } })
  ]);

  const recentDrives = await prisma.campusDrive.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: { college: true }
  });

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Campus Drive Dashboard</h1>
        <p className="text-gray-500">Overview of your college partnerships and recruitment drives.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Building2 size={24} />
            </div>
          </div>
          <p className="text-sm font-medium text-slate-500 mb-1">Total Colleges</p>
          <div className="flex items-end gap-2">
            <h3 className="text-3xl font-bold text-slate-800">{totalColleges}</h3>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md mb-1">{activeColleges} Active</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Calendar size={24} />
            </div>
          </div>
          <p className="text-sm font-medium text-slate-500 mb-1">Total Drives</p>
          <div className="flex items-end gap-2">
            <h3 className="text-3xl font-bold text-slate-800">{totalDrives}</h3>
            <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded-md mb-1">{upcomingDrives} Upcoming</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Users size={24} />
            </div>
          </div>
          <p className="text-sm font-medium text-slate-500 mb-1">Expected Reach</p>
          <div className="flex items-end gap-2">
            <h3 className="text-3xl font-bold text-slate-800">{totalExpectedStudents._sum.expectedStudents || 0}</h3>
            <span className="text-xs font-medium text-slate-500 mb-1">Students</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <TrendingUp size={24} />
            </div>
          </div>
          <p className="text-sm font-medium text-slate-500 mb-1">Conversion Rate</p>
          <div className="flex items-end gap-2">
            <h3 className="text-3xl font-bold text-slate-800">12%</h3>
            <span className="text-xs font-medium text-slate-500 mb-1">Avg Estimate</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-800">Recently Added Drives</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <th className="px-6 py-3 text-left font-semibold">College Name</th>
                <th className="px-6 py-3 text-left font-semibold">Location</th>
                <th className="px-6 py-3 text-center font-semibold">Drive Date</th>
                <th className="px-6 py-3 text-center font-semibold">Expected Reach</th>
                <th className="px-6 py-3 text-center font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentDrives.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">No recent drives found.</td>
                </tr>
              ) : (
                recentDrives.map((drive) => (
                  <tr key={drive.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-800">{drive.college.name}</td>
                    <td className="px-6 py-4 text-slate-600">{drive.college.location}</td>
                    <td className="px-6 py-4 text-center text-slate-600">{drive.date}</td>
                    <td className="px-6 py-4 text-center text-slate-600">{drive.expectedStudents} Students</td>
                    <td className="px-6 py-4 text-center">
                      <span className="px-2 py-1 rounded-full text-xs font-semibold capitalize bg-slate-100 text-slate-600">
                        {drive.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

