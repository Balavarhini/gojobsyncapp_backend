"use client";
import { Calendar, Clock, MapPin, Users } from "lucide-react";

const STATUS_COLOR: Record<string, string> = {
  scheduled: "border-blue-500 bg-blue-50 text-blue-700",
  ongoing: "border-yellow-500 bg-yellow-50 text-yellow-700",
  completed: "border-emerald-500 bg-emerald-50 text-emerald-700",
  cancelled: "border-red-500 bg-red-50 text-red-700",
};

export default function ScheduleClient({ drives }: { drives: any[] }) {
  // Sort drives by date for the timeline
  const sortedDrives = [...drives].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Drive Schedule</h1>
        <p className="text-gray-500">Timeline view of all scheduled and upcoming campus drives.</p>
      </div>
      
      {sortedDrives.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center text-slate-500">
          <Calendar className="mx-auto h-12 w-12 text-slate-300 mb-3" />
          <p>No campus drives scheduled.</p>
          <p className="text-sm mt-1">Head over to Drive Management to schedule one.</p>
        </div>
      ) : (
        <div className="relative border-l-2 border-slate-200 ml-4 md:ml-6 space-y-8 pb-8">
          {sortedDrives.map((drive, idx) => {
            const dateObj = new Date(drive.date);
            const month = dateObj.toLocaleString('default', { month: 'short' });
            const day = dateObj.getDate();
            
            return (
              <div key={drive.id} className="relative pl-8 md:pl-10">
                <div className={`absolute -left-[11px] top-1.5 w-5 h-5 rounded-full border-4 border-white ${STATUS_COLOR[drive.status].split(' ')[0].replace('border', 'bg')}`} />
                
                <div className={`bg-white rounded-2xl border-l-4 p-5 shadow-sm hover:shadow-md transition-all ${STATUS_COLOR[drive.status].split(' ')[0]}`}>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                    <div className="flex items-center gap-4">
                      <div className="flex flex-col items-center justify-center bg-slate-50 rounded-lg p-2 min-w-[60px] border border-slate-100">
                        <span className="text-xs font-bold text-slate-500 uppercase">{month}</span>
                        <span className="text-xl font-bold text-slate-800">{day}</span>
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-800">{drive.college.name}</h3>
                        <p className="text-sm text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin size={14} /> {drive.college.location}
                        </p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold capitalize tracking-wide self-start md:self-auto ${STATUS_COLOR[drive.status].split(' ').slice(1).join(' ')}`}>
                      {drive.status}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center shrink-0">
                        <Users size={16} />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 font-medium">Expected Reach</p>
                        <p className="font-semibold text-slate-700">{drive.expectedStudents} Students</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center shrink-0">
                        <Clock size={16} />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 font-medium">Target Roles</p>
                        <p className="font-semibold text-slate-700 line-clamp-1">{drive.requirements || 'General Hiring'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
