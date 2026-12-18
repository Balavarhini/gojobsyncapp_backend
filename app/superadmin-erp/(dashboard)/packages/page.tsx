"use client";
import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, X, Building2, User, CheckCircle2, Bot, Layers, FileText } from "lucide-react";

// ─── Per-feature config type ───────────────────────────────────────────────
interface FeatureConfig {
  enabled: boolean;
  days: number;
  attempts?: number; // only for ai_mock_interview
}

interface CandidateFeatures {
  ai_mock_interview: FeatureConfig;
  portfolio: FeatureConfig;
  dynamic_resume: FeatureConfig;
  ats_resume: FeatureConfig;
  hr_contact: FeatureConfig;
}

const DEFAULT_CANDIDATE_FEATURES: CandidateFeatures = {
  ai_mock_interview: { enabled: false, days: 1, attempts: 3 },
  portfolio: { enabled: false, days: 30 },
  dynamic_resume: { enabled: false, days: 30 },
  ats_resume: { enabled: false, days: 30, attempts: 5 },
  hr_contact: { enabled: false, days: 30 },
};

// ─── Parse __FEAT__ tokens from stored features JSON ──────────────────────
function parseFeatTokens(featuresJson: string): CandidateFeatures {
  const cfg: CandidateFeatures = JSON.parse(JSON.stringify(DEFAULT_CANDIDATE_FEATURES));
  try {
    const arr: string[] = JSON.parse(featuresJson || "[]");
    arr.forEach(f => {
      if (!f.startsWith("__FEAT__:")) return;
      const parts = f.replace("__FEAT__:", "").split(":");
      let name = parts[0] as keyof CandidateFeatures | "resume" | "hrcontact";
      if (name === "resume") name = "ats_resume";
      if (name === "hrcontact") name = "hr_contact";
      
      if (!cfg[name as keyof CandidateFeatures]) return;
      cfg[name as keyof CandidateFeatures].enabled = true;
      parts.slice(1).forEach(kv => {
        const [k, v] = kv.split("=");
        if (k === "days") cfg[name as keyof CandidateFeatures].days = Number(v);
        if (k === "attempts" && (name === "ai_mock_interview" || name === "ats_resume")) (cfg[name as keyof CandidateFeatures] as any).attempts = Number(v);
      });
    });
  } catch {}
  return cfg;
}

// ─── Build __FEAT__ + __FOCUS__ tokens from config ────────────────────────
function buildFeatTokens(cfg: CandidateFeatures): string[] {
  const tokens: string[] = [];
  const focusSet: string[] = [];

  if (cfg.ai_mock_interview.enabled) {
    tokens.push(`__FEAT__:ai_mock_interview:days=${cfg.ai_mock_interview.days}:attempts=${cfg.ai_mock_interview.attempts ?? 3}`);
    focusSet.push("ai_mock_interview");
  }
  if (cfg.portfolio.enabled) {
    tokens.push(`__FEAT__:portfolio:days=${cfg.portfolio.days}`);
    focusSet.push("portfolio");
  }
  if (cfg.dynamic_resume.enabled) {
    tokens.push(`__FEAT__:dynamic_resume:days=${cfg.dynamic_resume.days}`);
    focusSet.push("dynamic_resume");
  }
  if (cfg.ats_resume.enabled) {
    tokens.push(`__FEAT__:resume:days=${cfg.ats_resume.days}:attempts=${cfg.ats_resume.attempts ?? 5}`);
    focusSet.push("ats_resume");
  }
  if (cfg.hr_contact.enabled) {
    tokens.push(`__FEAT__:hrcontact:days=${cfg.hr_contact.days}`);
    focusSet.push("hrcontact");
  }

  // Derive __FOCUS__ from active features
  if (focusSet.length > 1) {
    tokens.unshift("__FOCUS__:all");
  } else if (focusSet.length === 1) {
    tokens.unshift(`__FOCUS__:${focusSet[0]}`);
  } else {
    tokens.unshift("__FOCUS__:general");
  }

  return tokens;
}

export default function PackagesPage() {
  const [packages, setPackages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    packageType: "company",
    price: 0,
    gstRate: 0,
    duration: 30,
    jobPosts: 5,
    resumeViews: 50,
    candidateViews: 0,
    features: "",
  });
  const [candidateFeatures, setCandidateFeatures] = useState<CandidateFeatures>(
    JSON.parse(JSON.stringify(DEFAULT_CANDIDATE_FEATURES))
  );

  const fetchData = () => {
    fetch("/api/admin/packages")
      .then(r => r.json())
      .then(d => { setPackages(Array.isArray(d) ? d : []); setLoading(false); });
  };
  useEffect(() => { fetchData(); }, []);

  const openAdd = () => {
    setEditId(null);
    setForm({ name: "", packageType: "company", price: 0, gstRate: 0, duration: 30, jobPosts: 5, resumeViews: 50, candidateViews: 0, features: "" });
    setCandidateFeatures(JSON.parse(JSON.stringify(DEFAULT_CANDIDATE_FEATURES)));
    setShowModal(true);
  };

  const openEdit = (p: any) => {
    setEditId(p.id);
    let featuresStr = "";
    try {
      const parsed: string[] = JSON.parse(p.features || "[]");
      featuresStr = parsed.filter(f => !f.startsWith("__FOCUS__:") && !f.startsWith("__FEAT__:")).join("\n");
    } catch { featuresStr = ""; }

    setForm({
      name: p.name,
      packageType: p.packageType || "company",
      price: p.price,
      gstRate: p.gstRate || 0,
      duration: p.duration,
      jobPosts: p.jobPosts,
      resumeViews: p.resumeViews,
      candidateViews: p.candidateViews || 0,
      features: featuresStr,
    });
    setCandidateFeatures(parseFeatTokens(p.features || "[]"));
    setShowModal(true);
  };

  const handleSave = async () => {
    const userFeatures = form.features.split("\n").map(f => f.trim()).filter(Boolean);

    let featTokens: string[] = [];
    if (form.packageType === "candidate") {
      featTokens = buildFeatTokens(candidateFeatures);
    }

    const payload = {
      ...form,
      features: JSON.stringify([...featTokens, ...userFeatures]),
      price: Number(form.price),
      gstRate: Number(form.gstRate),
      duration: Number(form.duration),
      jobPosts: Number(form.jobPosts),
      resumeViews: Number(form.resumeViews),
      candidateViews: Number(form.candidateViews),
      ...(editId ? { id: editId } : {}),
    };
    const method = editId ? "PUT" : "POST";
    await fetch("/api/admin/packages", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setShowModal(false);
    fetchData();
  };


  const handleDelete = async (id: string) => {
    if (!confirm("Delete this package?")) return;
    await fetch("/api/admin/packages", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    fetchData();
  };

  const toggleActive = async (p: any) => {
    await fetch("/api/admin/packages", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, isActive: !p.isActive }),
    });
    fetchData();
  };

  const companyPackages = packages.filter(p => p.packageType === "company");
  const candidatePackages = packages.filter(p => p.packageType === "candidate");

  if (loading) return <div className="p-8 text-center text-gray-500">Loading...</div>;

  const PackageCard = ({ p }: { p: any }) => {
    let features: string[] = [];
    try { features = JSON.parse(p.features || "[]"); } catch { features = []; }
    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 hover:shadow-md transition-shadow flex flex-col gap-3">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-bold text-gray-800 text-lg">{p.name}</h3>
            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${p.packageType === "company" ? "bg-blue-100 text-blue-700" : "bg-purple-100 text-purple-700"}`}>
              {p.packageType === "company" ? <Building2 size={10} /> : <User size={10} />}
              {p.packageType === "company" ? "Company" : "Candidate"}
            </span>
          </div>
          <span
            onClick={() => toggleActive(p)}
            className={`px-2 py-0.5 rounded-full text-xs font-medium cursor-pointer select-none ${p.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
            title="Click to toggle"
          >
            {p.isActive ? "Active" : "Inactive"}
          </span>
        </div>

        <p className="text-3xl font-bold text-[#0f172a]">
          ₹{p.price}
          {p.gstRate > 0 && <span className="text-sm font-semibold text-gray-500 ml-1">+ {p.gstRate}% GST</span>}
          <span className="text-sm font-normal text-gray-500 ml-1">/{p.duration} days</span>
        </p>

        <div className="space-y-1.5 text-sm text-gray-600 border-t pt-3">
          {p.packageType === "company" ? (
            <>
              <p className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-green-500" /> {p.jobPosts} Job Posts</p>
              <p className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-green-500" /> {p.resumeViews} Resume Views</p>
            </>
          ) : (
            <p className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-green-500" /> {p.candidateViews} Company Contacts</p>
          )}
          {features.map((f, i) => {
            if (f.startsWith("__FOCUS__:txt")) return null; // Old safe fallback
            if (f.startsWith("__FOCUS__:dynamic_resume") || f.startsWith("__FEAT__:dynamic_resume")) return <p key={i} className="flex items-center gap-1.5 font-semibold text-blue-700"><CheckCircle2 size={14} className="text-blue-500" /> Dynamic Resume Builder</p>;
            if (f.startsWith("__FOCUS__:portfolio") || f.startsWith("__FEAT__:portfolio")) return <p key={i} className="flex items-center gap-1.5 font-semibold text-blue-700"><CheckCircle2 size={14} className="text-blue-500" /> Portfolio Generator</p>;
            if (f.startsWith("__FOCUS__:ai_mock_interview") || f.startsWith("__FEAT__:ai_mock_interview")) return <p key={i} className="flex items-center gap-1.5 font-semibold text-blue-700"><CheckCircle2 size={14} className="text-blue-500" /> AI Mock Interview</p>;
            if (f.startsWith("__FOCUS__:resume") || f.startsWith("__FEAT__:resume") || f.startsWith("__FOCUS__:ats_resume")) return <p key={i} className="flex items-center gap-1.5 font-semibold text-blue-700"><CheckCircle2 size={14} className="text-blue-500" /> ATS Resume Score</p>;
            if (f.startsWith("__FOCUS__:all")) return <p key={i} className="flex items-center gap-1.5 font-bold text-purple-700"><CheckCircle2 size={14} className="text-purple-500" /> Full Bundle (Resume, Portfolio, Interview)</p>;
            if (f.startsWith("__FOCUS__:general")) return null;
            if (f.startsWith("__FEAT__:") || f.startsWith("__FOCUS__:txt")) return null;
            return <p key={i} className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-green-500" /> {f}</p>;
          })}
        </div>

        <div className="flex gap-2 mt-auto pt-2">
          <button onClick={() => openEdit(p)} className="flex-1 py-2 text-center border border-blue-200 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-50 flex items-center justify-center gap-1">
            <Edit size={13} /> Edit
          </button>
          <button onClick={() => handleDelete(p.id)} className="py-2 px-3 border border-red-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Packages</h1>
        <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2 bg-[#0f172a] text-white rounded-lg text-sm font-medium hover:bg-slate-800">
          <Plus size={16} /> Add Package
        </button>
      </div>

      {/* Company Packages */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <Building2 size={18} className="text-blue-600" />
          <h2 className="text-lg font-bold text-gray-700">Company Packages</h2>
          <span className="text-xs text-gray-400">({companyPackages.length})</span>
        </div>
        {companyPackages.length === 0 ? (
          <p className="text-gray-400 text-sm py-4">No company packages yet. Click "Add Package" to create one.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {companyPackages.map(p => <PackageCard key={p.id} p={p} />)}
          </div>
        )}
      </div>

      {/* Candidate Packages */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <User size={18} className="text-purple-600" />
          <h2 className="text-lg font-bold text-gray-700">Candidate Packages</h2>
          <span className="text-xs text-gray-400">({candidatePackages.length})</span>
        </div>
        {candidatePackages.length === 0 ? (
          <p className="text-gray-400 text-sm py-4">No candidate packages yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {candidatePackages.map(p => <PackageCard key={p.id} p={p} />)}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5 border-b pb-3">
              <h2 className="text-lg font-bold">{editId ? "Edit" : "Add"} Package</h2>
              <button onClick={() => setShowModal(false)}><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Package Name</label>
                <input
                  placeholder="e.g. Trail Pack, Standard, Pro"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  className="w-full p-2.5 border rounded-lg text-sm"
                />
              </div>

              {/* Package Type */}
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Package Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, packageType: "company" })}
                    className={`flex items-center gap-2 p-3 border-2 rounded-xl text-sm font-semibold transition-colors ${form.packageType === "company" ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}
                  >
                    <Building2 size={18} /> Company
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, packageType: "candidate" })}
                    className={`flex items-center gap-2 p-3 border-2 rounded-xl text-sm font-semibold transition-colors ${form.packageType === "candidate" ? "border-purple-500 bg-purple-50 text-purple-700" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}
                  >
                    <User size={18} /> Candidate
                  </button>
                </div>
              </div>

              {/* Price & Duration */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Price (₹)</label>
                  <input type="number" min="0" value={form.price} onChange={e => setForm({ ...form, price: Number(e.target.value) })} className="w-full p-2.5 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">GST (%)</label>
                  <input type="number" min="0" value={form.gstRate} onChange={e => setForm({ ...form, gstRate: Number(e.target.value) })} className="w-full p-2.5 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Duration (days)</label>
                  <input type="number" min="1" value={form.duration} onChange={e => setForm({ ...form, duration: Number(e.target.value) })} className="w-full p-2.5 border rounded-lg text-sm" />
                </div>
              </div>

              {/* Total Calculation Display */}
              <div className="bg-slate-50 border p-3 rounded-lg flex justify-between items-center text-sm">
                <span className="text-gray-600">Total Price to Candidate (Price + {form.gstRate}% GST):</span>
                <span className="font-bold text-lg text-slate-800">
                  ₹{(form.price + (form.price * form.gstRate) / 100).toFixed(2)}
                </span>
              </div>

              {/* Company-specific limits */}
              {form.packageType === "company" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">Job Posts Allowed</label>
                    <input type="number" min="0" value={form.jobPosts} onChange={e => setForm({ ...form, jobPosts: Number(e.target.value) })} className="w-full p-2.5 border rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">Resume Views Allowed</label>
                    <input type="number" min="0" value={form.resumeViews} onChange={e => setForm({ ...form, resumeViews: Number(e.target.value) })} className="w-full p-2.5 border rounded-lg text-sm" />
                  </div>
                </div>
              )}

              {/* Candidate-specific limits & Focus */}
              {form.packageType === "candidate" && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">Company Contacts Allowed</label>
                    <input type="number" min="0" value={form.candidateViews} onChange={e => setForm({ ...form, candidateViews: Number(e.target.value) })} className="w-full p-2.5 border rounded-lg text-sm" />
                  </div>

                  <div className="bg-slate-50 border rounded-xl p-4 space-y-4">
                    <h4 className="text-sm font-bold text-slate-800 border-b pb-2">Premium Features Config</h4>
                    
                    {/* AI Mock Interview */}
                    <div className="flex flex-col gap-2 p-3 bg-white border rounded-lg">
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input 
                            type="checkbox" 
                            checked={candidateFeatures.ai_mock_interview.enabled}
                            onChange={e => setCandidateFeatures({ ...candidateFeatures, ai_mock_interview: { ...candidateFeatures.ai_mock_interview, enabled: e.target.checked } })}
                            className="w-4 h-4 text-blue-600 rounded border-gray-300"
                          />
                          <span className="font-semibold text-sm text-slate-700 flex items-center gap-1.5"><Bot size={16} className="text-blue-500" /> AI Mock Interview</span>
                        </label>
                      </div>
                      {candidateFeatures.ai_mock_interview.enabled && (
                        <div className="grid grid-cols-2 gap-3 mt-2 pl-6">
                          <div>
                            <label className="text-xs text-gray-500 block mb-1">Validity (Days)</label>
                            <input type="number" min="1" value={candidateFeatures.ai_mock_interview.days} onChange={e => setCandidateFeatures({ ...candidateFeatures, ai_mock_interview: { ...candidateFeatures.ai_mock_interview, days: Number(e.target.value) } })} className="w-full p-2 border rounded text-sm" />
                          </div>
                          <div>
                            <label className="text-xs text-gray-500 block mb-1">Max Attempts</label>
                            <input type="number" min="1" value={candidateFeatures.ai_mock_interview.attempts} onChange={e => setCandidateFeatures({ ...candidateFeatures, ai_mock_interview: { ...candidateFeatures.ai_mock_interview, attempts: Number(e.target.value) } })} className="w-full p-2 border rounded text-sm" />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* ATS Resume */}
                    <div className="flex flex-col gap-2 p-3 bg-white border rounded-lg">
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input 
                            type="checkbox" 
                            checked={candidateFeatures.ats_resume.enabled}
                            onChange={e => setCandidateFeatures({ ...candidateFeatures, ats_resume: { ...candidateFeatures.ats_resume, enabled: e.target.checked } })}
                            className="w-4 h-4 text-blue-600 rounded border-gray-300"
                          />
                          <span className="font-semibold text-sm text-slate-700 flex items-center gap-1.5"><FileText size={16} className="text-teal-500" /> ATS Resume Score</span>
                        </label>
                      </div>
                      {candidateFeatures.ats_resume.enabled && (
                        <div className="grid grid-cols-2 gap-3 mt-2 pl-6">
                          <div>
                            <label className="text-xs text-gray-500 block mb-1">Validity (Days)</label>
                            <input type="number" min="1" value={candidateFeatures.ats_resume.days} onChange={e => setCandidateFeatures({ ...candidateFeatures, ats_resume: { ...candidateFeatures.ats_resume, days: Number(e.target.value) } })} className="w-full p-2 border rounded text-sm" />
                          </div>
                          <div>
                            <label className="text-xs text-gray-500 block mb-1">Max Generations</label>
                            <input type="number" min="1" value={candidateFeatures.ats_resume.attempts} onChange={e => setCandidateFeatures({ ...candidateFeatures, ats_resume: { ...candidateFeatures.ats_resume, attempts: Number(e.target.value) } })} className="w-full p-2 border rounded text-sm" />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Portfolio Generator */}
                    <div className="flex flex-col gap-2 p-3 bg-white border rounded-lg">
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input 
                            type="checkbox" 
                            checked={candidateFeatures.portfolio.enabled}
                            onChange={e => setCandidateFeatures({ ...candidateFeatures, portfolio: { ...candidateFeatures.portfolio, enabled: e.target.checked } })}
                            className="w-4 h-4 text-blue-600 rounded border-gray-300"
                          />
                          <span className="font-semibold text-sm text-slate-700 flex items-center gap-1.5"><Layers size={16} className="text-purple-500" /> Portfolio Generator</span>
                        </label>
                      </div>
                      {candidateFeatures.portfolio.enabled && (
                        <div className="mt-2 pl-6">
                          <label className="text-xs text-gray-500 block mb-1">Validity (Days) <span className="text-gray-400 font-normal italic">- unlimited updates during this period</span></label>
                          <input type="number" min="1" value={candidateFeatures.portfolio.days} onChange={e => setCandidateFeatures({ ...candidateFeatures, portfolio: { ...candidateFeatures.portfolio, days: Number(e.target.value) } })} className="w-full p-2 border rounded text-sm" />
                        </div>
                      )}
                    </div>

                    {/* Dynamic Resume */}
                    <div className="flex flex-col gap-2 p-3 bg-white border rounded-lg">
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input 
                            type="checkbox" 
                            checked={candidateFeatures.dynamic_resume.enabled}
                            onChange={e => setCandidateFeatures({ ...candidateFeatures, dynamic_resume: { ...candidateFeatures.dynamic_resume, enabled: e.target.checked } })}
                            className="w-4 h-4 text-blue-600 rounded border-gray-300"
                          />
                          <span className="font-semibold text-sm text-slate-700 flex items-center gap-1.5"><FileText size={16} className="text-green-500" /> Dynamic Resume</span>
                        </label>
                      </div>
                      {candidateFeatures.dynamic_resume.enabled && (
                        <div className="mt-2 pl-6">
                          <label className="text-xs text-gray-500 block mb-1">Validity (Days) <span className="text-gray-400 font-normal italic">- unlimited downloads during this period</span></label>
                          <input type="number" min="1" value={candidateFeatures.dynamic_resume.days} onChange={e => setCandidateFeatures({ ...candidateFeatures, dynamic_resume: { ...candidateFeatures.dynamic_resume, days: Number(e.target.value) } })} className="w-full p-2 border rounded text-sm" />
                        </div>
                      )}
                    </div>

                    {/* HR Contact */}
                    <div className="flex flex-col gap-2 p-3 bg-white border rounded-lg">
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input 
                            type="checkbox" 
                            checked={candidateFeatures.hr_contact.enabled}
                            onChange={e => setCandidateFeatures({ ...candidateFeatures, hr_contact: { ...candidateFeatures.hr_contact, enabled: e.target.checked } })}
                            className="w-4 h-4 text-blue-600 rounded border-gray-300"
                          />
                          <span className="font-semibold text-sm text-slate-700 flex items-center gap-1.5"><User size={16} className="text-amber-500" /> Premium HR Contact</span>
                        </label>
                      </div>
                      {candidateFeatures.hr_contact.enabled && (
                        <div className="mt-2 pl-6">
                          <label className="text-xs text-gray-500 block mb-1">Validity (Days) <span className="text-gray-400 font-normal italic">- access to top HR contacts during this period</span></label>
                          <input type="number" min="1" value={candidateFeatures.hr_contact.days} onChange={e => setCandidateFeatures({ ...candidateFeatures, hr_contact: { ...candidateFeatures.hr_contact, days: Number(e.target.value) } })} className="w-full p-2 border rounded text-sm" />
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              )}

              {/* Custom Features */}
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">
                  Features / Bullet Points
                  <span className="font-normal ml-1 text-gray-400">(one per line)</span>
                </label>
                <textarea
                  placeholder={"e.g.\nDetailed job description\nSEO boost & branding\nValid 30 days"}
                  value={form.features}
                  onChange={e => setForm({ ...form, features: e.target.value })}
                  rows={5}
                  className="w-full p-2.5 border rounded-lg text-sm resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-3 border-t">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
              <button onClick={handleSave} className="px-5 py-2 bg-[#0f172a] text-white rounded-lg text-sm font-semibold hover:bg-slate-800">
                {editId ? "Update Package" : "Create Package"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
