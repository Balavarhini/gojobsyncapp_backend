"use client";

import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, X, RefreshCw, FileText, Image as ImageIcon, CheckCircle, Eye } from "lucide-react";

export default function SuperAdminBlogPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    content: "",
    excerpt: "",
    author: "GoJobSync Team",
    status: "published",
    coverImage: ""
  });
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/blog");
      const data = await res.json();
      setPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching blogs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const openAdd = () => {
    setEditId(null);
    setForm({
      title: "",
      content: "",
      excerpt: "",
      author: "GoJobSync Team",
      status: "published",
      coverImage: ""
    });
    setShowModal(true);
  };

  const openEdit = (p: any) => {
    setEditId(p.id);
    setForm({
      title: p.title || "",
      content: p.content || "",
      excerpt: p.excerpt || "",
      author: p.author || "GoJobSync Team",
      status: p.status || "published",
      coverImage: p.coverImage || ""
    });
    setShowModal(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("Image file size should be less than 5MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setForm(prev => ({ ...prev, coverImage: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      alert("Please enter a title");
      return;
    }
    setSaving(true);
    try {
      const method = editId ? "PUT" : "POST";
      const body = editId ? { id: editId, ...form } : form;
      const res = await fetch("/api/admin/blog", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      if (res.ok) {
        setShowModal(false);
        fetchData();
        showToast(editId ? "Post & Image updated successfully! Changes are live on the Home Page." : "New blog post published successfully!");
      } else {
        alert("Failed to save post");
      }
    } catch (err) {
      alert("An error occurred while saving");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this blog post? It will be removed from the Home Page.")) return;
    try {
      const res = await fetch("/api/admin/blog", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        fetchData();
        showToast("Blog post deleted");
      }
    } catch (err) {
      alert("Failed to delete blog post");
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-6 right-6 z-50 bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 text-sm font-semibold animate-bounce">
          <CheckCircle size={18} />
          {notification}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <FileText className="text-blue-600" size={26} />
            Home Page News &amp; Blog Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Add or edit posts, change cover images, and publish articles displayed on the website landing page.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-sm font-bold shadow-md shadow-blue-500/20 transition cursor-pointer"
          >
            <Plus size={16} /> New Post
          </button>
        </div>
      </div>

      {/* Blog Posts Grid */}
      {loading ? (
        <div className="p-16 text-center text-slate-400 text-sm bg-white rounded-2xl border border-slate-200">
          <RefreshCw size={28} className="animate-spin mx-auto mb-3 text-blue-500" />
          Loading blog posts...
        </div>
      ) : posts.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-2xl border-2 border-dashed border-slate-200">
          <ImageIcon size={44} className="mx-auto mb-3 text-slate-400" />
          <h3 className="text-lg font-bold text-slate-800 mb-1">No Blog Posts Yet</h3>
          <p className="text-sm text-slate-500 mb-4">Click below to create your first blog post and add its cover image.</p>
          <button onClick={openAdd} className="px-5 py-2 bg-blue-600 text-white font-semibold rounded-xl text-sm">
            Create First Post
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col group"
            >
              {/* Cover Image Thumbnail */}
              <div className="relative aspect-video w-full bg-slate-100 overflow-hidden border-b border-slate-100">
                {p.coverImage ? (
                  <img
                    src={p.coverImage}
                    alt={p.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                    <ImageIcon size={36} />
                    <span className="text-xs mt-1">No cover image</span>
                  </div>
                )}
                <span
                  className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-sm backdrop-blur-md ${
                    p.status === "published"
                      ? "bg-emerald-600/90 text-white"
                      : "bg-amber-500/90 text-white"
                  }`}
                >
                  {p.status}
                </span>
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-base line-clamp-2 mb-2 leading-snug">
                    {p.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed mb-4">
                    {p.excerpt || p.content}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div>
                    <span className="font-semibold text-slate-700 block">{p.author || "GoJobSync Team"}</span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(p.createdAt || Date.now()).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric"
                      })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEdit(p)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100 transition cursor-pointer text-xs"
                    >
                      <Edit size={13} /> Change Image / Edit
                    </button>
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                      title="Delete Post"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit / New Post Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 mb-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ImageIcon className="text-blue-600" size={20} />
                {editId ? "Edit Post & Change Image" : "Create New Blog Post"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Cover Image Upload Section */}
              <div className="p-4 bg-blue-50/50 rounded-2xl border-2 border-dashed border-blue-200">
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                  Cover Image (Displayed on Home Page Card)
                </label>

                {form.coverImage ? (
                  <div className="relative rounded-xl overflow-hidden border border-slate-200 mb-3 bg-white max-h-56 flex items-center justify-center">
                    <img
                      src={form.coverImage}
                      alt="Cover Preview"
                      className="max-h-56 w-auto object-contain rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => setForm(prev => ({ ...prev, coverImage: "" }))}
                      className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1.5 shadow-md hover:bg-red-700 transition cursor-pointer"
                      title="Remove Image"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : null}

                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="block w-full text-xs text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
                />
                <p className="text-[11px] text-slate-500 mt-2">
                  Select any JPG, PNG or WebP image from your computer to replace the card photo on the Home Page.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Post Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Top 10 Tips to Land Your Dream IT Job in 2026"
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Author Name</label>
                  <input
                    type="text"
                    placeholder="GoJobSync Team"
                    value={form.author}
                    onChange={e => setForm({ ...form, author: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 text-sm focus:border-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={e => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 text-sm focus:border-blue-500 outline-none"
                  >
                    <option value="published">Published (Visible on Home Page)</option>
                    <option value="draft">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Short Excerpt (Card Summary)</label>
                <textarea
                  rows={2}
                  placeholder="Brief description shown under the title on the Home Page card..."
                  value={form.excerpt}
                  onChange={e => setForm({ ...form, excerpt: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 text-sm focus:border-blue-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Article Content</label>
                <textarea
                  rows={5}
                  placeholder="Write the full blog post content here..."
                  value={form.content}
                  onChange={e => setForm({ ...form, content: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 text-sm focus:border-blue-500 outline-none resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 font-semibold rounded-xl text-sm hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl text-sm shadow-md shadow-blue-500/20 cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Saving..." : editId ? "Update Post & Image" : "Publish Post"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
