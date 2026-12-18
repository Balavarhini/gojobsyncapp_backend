import { prisma } from "@/lib/db";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { Star, TrendingUp, Calendar, MessageSquare, Activity } from "lucide-react";
import { redirect } from "next/navigation";

export default async function MyReviewsPage() {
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

  // Fetch reviews for this employee, ordered by newest first
  const reviews = await (prisma as any).performanceReview.findMany({
    where: { employeeId: userId },
    orderBy: { createdAt: "desc" },
    include: {
      manager: {
        select: {
          name: true,
          designation: true
        }
      }
    }
  });

  // Calculate average rating
  const avgRating = reviews.length > 0 
    ? (reviews.reduce((acc: number, r: any) => acc + r.rating, 0) / reviews.length).toFixed(1)
    : "N/A";

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }).map((_, i) => (
      <Star key={i} size={16} className={i < rating ? "text-amber-400 fill-amber-400" : "text-slate-200"} />
    ));
  };

  return (
    <div className="p-6 max-w-4xl mx-auto h-[calc(100vh-100px)] overflow-y-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Activity className="text-blue-600" /> My Performance Reviews
        </h1>
        <p className="text-gray-500 mt-1">Track your performance appraisals, ratings, and feedback.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Average Rating</h2>
            <div className="flex items-end gap-3">
              <span className="text-4xl font-extrabold text-slate-800">{avgRating}</span>
              <span className="text-slate-400 font-medium mb-1">/ 5.0</span>
            </div>
          </div>
          <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center border-4 border-blue-100">
            <TrendingUp size={28} className="text-blue-500" />
          </div>
        </div>
      </div>

      {reviews.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <Star size={48} className="mx-auto mb-4 text-slate-300" />
          <p className="text-slate-500 font-medium">You don't have any performance reviews yet.</p>
          <p className="text-slate-400 text-sm mt-1">When HR or your manager submits a review, it will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review: any) => (
            <div key={review.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                    <Calendar size={18} className="text-blue-500" />
                    Review Period: {review.reviewPeriod}
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Evaluator: <span className="font-medium text-slate-700">{review.manager?.name || "HR Admin"}</span>
                  </p>
                </div>
                
                <div className="flex flex-col items-end bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <div className="flex items-center gap-1 mb-1">
                    {renderStars(review.rating)}
                  </div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                    KPI Score: <span className={review.kpiScore >= 80 ? "text-emerald-600" : review.kpiScore >= 50 ? "text-amber-600" : "text-red-600"}>{review.kpiScore}/100</span>
                  </span>
                </div>
              </div>
              
              <div className="mt-4 pt-4 border-t border-slate-100">
                <h4 className="text-sm font-bold text-slate-700 flex items-center gap-2 mb-2">
                  <MessageSquare size={16} className="text-slate-400" />
                  Manager Comments
                </h4>
                <div className="bg-slate-50 rounded-lg p-3 text-sm text-slate-600 border border-slate-100 whitespace-pre-wrap">
                  {review.comments || "No comments provided."}
                </div>
              </div>
              
              <div className="mt-3 text-right">
                <span className="text-xs text-slate-400">
                  Submitted on {new Date(review.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
