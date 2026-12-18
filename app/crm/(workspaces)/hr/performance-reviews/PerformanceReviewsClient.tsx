"use client";
import { useState } from "react";
import { Star, UserCircle, Briefcase, FileText, CheckCircle2, Edit2, Trash2 } from "lucide-react";
import { submitReview, updateReview, deleteReview } from "./actions";

export default function PerformanceReviewsClient({ employees, reviews, currentManagerId }: { employees: any[], reviews: any[], currentManagerId: string }) {
  const [selectedEmployee, setSelectedEmployee] = useState<any | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    reviewPeriod: "Q3 2026",
    rating: 3,
    kpiScore: 85,
    comments: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) return;
    
    setLoading(true);
    
    if (editingReviewId) {
      await updateReview(editingReviewId, formData.reviewPeriod, formData.rating, formData.kpiScore, formData.comments);
      alert("Review updated successfully!");
    } else {
      await submitReview(selectedEmployee.id, currentManagerId, formData.reviewPeriod, formData.rating, formData.kpiScore, formData.comments);
      alert("Review submitted successfully!");
    }
    
    setLoading(false);
    setShowForm(false);
    setEditingReviewId(null);
    setFormData({ reviewPeriod: "Q3 2026", rating: 3, kpiScore: 85, comments: "" });
    window.location.reload();
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this performance review?")) {
      await deleteReview(id);
      window.location.reload();
    }
  };

  const handleEdit = (review: any) => {
    setFormData({
      reviewPeriod: review.reviewPeriod,
      rating: review.rating,
      kpiScore: review.kpiScore,
      comments: review.comments || ""
    });
    setEditingReviewId(review.id);
    setShowForm(true);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-100px)] flex flex-col">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Star className="text-blue-600" /> Performance Reviews
          </h1>
          <p className="text-gray-500 mt-1">Conduct employee appraisals and log KPI scores.</p>
        </div>
      </div>

      <div className="flex flex-1 gap-6 min-h-0">
        <div className="w-full md:w-1/3 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 font-bold text-slate-700">
            Select Employee to Review
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {employees.length === 0 ? (
              <p className="text-center text-slate-500 text-sm mt-10">No employees found.</p>
            ) : (
              employees.map(emp => (
                <button
                  key={emp.id}
                  onClick={() => { setSelectedEmployee(emp); setShowForm(false); }}
                  className={`w-full text-left p-4 rounded-xl border transition ${selectedEmployee?.id === emp.id ? 'border-blue-300 bg-blue-50' : 'border-transparent hover:bg-slate-50'}`}
                >
                  <h3 className="font-bold text-slate-800 text-sm truncate">{emp.name}</h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                    <Briefcase size={12} /> {emp.designation || emp.role}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="hidden md:flex flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm flex-col overflow-hidden">
          {selectedEmployee ? (
            <div className="flex-1 overflow-y-auto flex flex-col">
              <div className="p-8 border-b border-slate-100 bg-gradient-to-br from-slate-50 to-white flex justify-between items-start">
                <div className="flex gap-4 items-center">
                  <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
                    <UserCircle size={32} className="text-blue-600" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-extrabold text-slate-900">{selectedEmployee.name}</h2>
                    <p className="text-slate-500 mt-1">{selectedEmployee.email}</p>
                    <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-slate-200 text-slate-700">
                      {selectedEmployee.department || "General Dept"}
                    </span>
                  </div>
                </div>
                <button 
                  onClick={() => setShowForm(true)}
                  className="bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded-lg font-bold transition flex items-center gap-2"
                >
                  <Star size={16} /> New Review
                </button>
              </div>

              {showForm ? (
                <div className="p-8 flex-1 bg-slate-50">
                  <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
                    <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-3 mb-4">{editingReviewId ? "Edit Review" : "Conduct Review"}</h3>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Review Period</label>
                        <input required name="reviewPeriod" type="text" value={formData.reviewPeriod} onChange={(e) => setFormData(prev => ({ ...prev, reviewPeriod: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Overall Rating (1-5)</label>
                        <select name="rating" value={formData.rating} onChange={(e) => setFormData(prev => ({ ...prev, rating: Number(e.target.value) }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                          <option value="1">1 - Needs Improvement</option>
                          <option value="2">2 - Below Expectations</option>
                          <option value="3">3 - Meets Expectations</option>
                          <option value="4">4 - Exceeds Expectations</option>
                          <option value="5">5 - Outstanding</option>
                        </select>
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">KPI Score (0-100)</label>
                      <input required name="kpiScore" type="number" min="0" max="100" value={formData.kpiScore} onChange={(e) => setFormData(prev => ({ ...prev, kpiScore: Number(e.target.value) }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Manager Comments</label>
                      <textarea required name="comments" rows={4} value={formData.comments} onChange={(e) => setFormData(prev => ({ ...prev, comments: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"></textarea>
                    </div>

                    <div className="pt-4 flex justify-end gap-2">
                      <button type="button" onClick={() => { setShowForm(false); setEditingReviewId(null); }} className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition">Cancel</button>
                      <button type="submit" disabled={loading} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition disabled:opacity-50">
                        {loading ? "Submitting..." : (editingReviewId ? "Update Review" : "Submit Review")}
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="p-8 flex-1">
                  <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <FileText size={18} className="text-blue-500" /> Past Reviews
                  </h3>
                  
                  <div className="space-y-4">
                    {reviews.filter(r => r.employeeId === selectedEmployee.id).length === 0 ? (
                      <p className="text-slate-500 text-sm italic bg-slate-50 p-6 rounded-xl border border-slate-100 text-center">No reviews conducted for this employee yet.</p>
                    ) : (
                      reviews.filter(r => r.employeeId === selectedEmployee.id).map(review => (
                        <div key={review.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                          <div className="flex justify-between items-start mb-3 border-b border-slate-100 pb-3">
                            <div>
                              <span className="font-bold text-slate-800 mr-2">{review.reviewPeriod}</span>
                              <span className="text-xs text-slate-500">by {review.manager.name}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="text-xs font-bold text-slate-500 mr-2">
                                {new Date(review.createdAt).toLocaleDateString()}
                              </div>
                              <button onClick={() => handleEdit(review)} className="text-slate-400 hover:text-blue-600 transition">
                                <Edit2 size={16} />
                              </button>
                              <button onClick={() => handleDelete(review.id)} className="text-slate-400 hover:text-red-600 transition">
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4 mb-4">
                            <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                              <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">Rating</p>
                              <div className="flex text-amber-400">
                                {[...Array(5)].map((_, i) => (
                                  <Star key={i} size={16} className={i < review.rating ? "fill-current" : "text-slate-200"} />
                                ))}
                              </div>
                            </div>
                            <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                              <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">KPI Score</p>
                              <p className="font-bold text-lg text-slate-800">{review.kpiScore}%</p>
                            </div>
                          </div>
                          
                          <div>
                            <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">Comments</p>
                            <p className="text-sm text-slate-700">{review.comments}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
              <Star size={48} className="mb-4 text-slate-200" />
              <p>Select an employee to view or conduct reviews</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
