import { prisma } from "@/lib/db";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { ClipboardList, CheckCircle2, Circle } from "lucide-react";
import { redirect } from "next/navigation";

// Since this is a self-service page, we fetch the current user's onboarding tasks.
export default async function MyOnboardingPage() {
  // Try to get user from token
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) redirect("/crm");

  let userId = "";
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "gojobsync_jwt_secret_2024_secure");
    const { payload } = await jwtVerify(token, secret);
    userId = (payload.userId || payload.id) as string;
  } catch (err) {
    console.error("JWT verification failed:", err);
    redirect("/crm");
  }

  // Fetch their onboarding tasks
  const tasks = await (prisma as any).onboardingTask.findMany({
    where: { employeeId: userId },
    orderBy: { createdAt: "asc" }
  });

  const total = tasks.length;
  const completed = tasks.filter((t: any) => t.isCompleted).length;
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="p-6 max-w-4xl mx-auto h-[calc(100vh-100px)]">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <ClipboardList className="text-blue-600" /> My Onboarding
        </h1>
        <p className="text-gray-500 mt-1">Track your onboarding checklist. Note: Only HR can mark these as completed.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-8">
        <div className="mb-8">
          <div className="flex justify-between items-end mb-2">
            <h2 className="text-lg font-bold text-slate-800">Overall Progress</h2>
            <span className="text-sm font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded">
              {progress}%
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-3">
            <div 
              className={`h-3 rounded-full transition-all duration-1000 ${progress === 100 ? 'bg-emerald-500' : 'bg-blue-500'}`} 
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <p className="text-xs text-red-500 mt-2">Debug ID: {userId} | Tasks Found: {tasks.length}</p>
        </div>

        {tasks.length === 0 ? (
          <div className="text-center py-10 text-slate-500">
            <ClipboardList size={48} className="mx-auto mb-4 text-slate-300" />
            <p>You don't have any onboarding tasks assigned yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.map((task: any) => (
              <div 
                key={task.id} 
                className={`flex items-center justify-between p-4 rounded-xl border ${task.isCompleted ? 'bg-slate-50 border-slate-100' : 'bg-white border-slate-200 shadow-sm'}`}
              >
                <div className="flex items-center gap-3">
                  {task.isCompleted ? (
                    <CheckCircle2 className="text-emerald-500" />
                  ) : (
                    <Circle className="text-slate-300" />
                  )}
                  <span className={`font-medium ${task.isCompleted ? 'text-slate-500 line-through' : 'text-slate-700'}`}>
                    {task.taskName}
                  </span>
                </div>
                {task.isCompleted && task.completedAt && (
                  <span className="text-xs text-slate-400">
                    Completed on {new Date(task.completedAt).toLocaleDateString()}
                  </span>
                )}
                {!task.isCompleted && (
                  <span className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-100 font-medium">
                    Pending HR Verification
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
