"use client";
import { useState } from "react";
import { Plus, X, Trash2, GraduationCap, Mail, Phone, BookOpen, Search, UploadCloud } from "lucide-react";
import { addStudent, deleteStudent, addStudentsBulk } from "./actions";
import * as XLSX from "xlsx";
import toast from "react-hot-toast";

const STATUS_COLOR: Record<string, string> = {
  Registered: "bg-blue-100 text-blue-700",
  Attended: "bg-purple-100 text-purple-700",
  Shortlisted: "bg-yellow-100 text-yellow-700",
  Selected: "bg-emerald-100 text-emerald-700",
};

export default function StudentClient({ students, drives }: { students: any[], drives: any[] }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [form, setForm] = useState({ 
    driveId: drives.length > 0 ? drives[0].id : "", 
    name: "", 
    email: "", 
    phone: "",
    department: "",
    cgpa: "",
    status: "Registered" 
  });

  const [bulkForm, setBulkForm] = useState({
    driveId: drives.length > 0 ? drives[0].id : "",
    file: null as File | null,
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.driveId) return toast.error("Please select a drive first.");
    setLoading(true);
    await addStudent(form);
    setLoading(false);
    setShowAddModal(false);
    toast.success("Student registered successfully");
    setForm({ driveId: drives.length > 0 ? drives[0].id : "", name: "", email: "", phone: "", department: "", cgpa: "", status: "Registered" });
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to remove this student?")) {
      await deleteStudent(id);
      toast.success("Student removed");
    }
  };

  const handleBulkUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkForm.driveId) return toast.error("Please select a drive first.");
    if (!bulkForm.file) return toast.error("Please select an Excel file.");

    setLoading(true);
    
    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const data = e.target?.result;
        if (!data) return;
        
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        
        // Convert to JSON
        const parsedData: any[] = XLSX.utils.sheet_to_json(sheet);
        
        if (parsedData.length === 0) {
          toast.error("The uploaded file is empty.");
          setLoading(false);
          return;
        }

        // Map excel columns to database fields
        // Expected columns: Name, Email, Phone, Department, CGPA
        const studentsToUpload = parsedData.map(row => ({
          driveId: bulkForm.driveId,
          name: row["Name"] || row["name"] || row["Student Name"] || "Unknown",
          email: row["Email"] || row["email"] || row["Email Address"] || "",
          phone: row["Phone"] || row["phone"] || row["Mobile"] || row["Contact"] || "",
          department: row["Department"] || row["department"] || row["Branch"] || row["Course"] || "General",
          cgpa: row["CGPA"] || row["cgpa"] || row["Percentage"] || row["Marks"] || "",
          status: "Registered"
        }));

        await addStudentsBulk(studentsToUpload);
        setLoading(false);
        setShowBulkModal(false);
        setBulkForm({ driveId: drives.length > 0 ? drives[0].id : "", file: null });
        toast.success(`Successfully registered ${studentsToUpload.length} students!`);
      };
      
      reader.onerror = () => {
        toast.error("Error reading file");
        setLoading(false);
      };

      reader.readAsBinaryString(bulkForm.file);
      
    } catch (error) {
      console.error(error);
      toast.error("An error occurred during bulk upload.");
      setLoading(false);
    }
  };

  const filteredStudents = students.filter(student => 
    student.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.drive.college.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Student Registration</h1>
          <p className="text-gray-500">Manage students participating in various campus drives.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search students..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-full md:w-64"
            />
          </div>
          <button
            onClick={() => setShowBulkModal(true)}
            className="flex items-center gap-2 bg-slate-100 text-slate-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-200 transition border border-slate-200 whitespace-nowrap"
          >
            <UploadCloud size={16} /> Bulk Upload
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition whitespace-nowrap"
          >
            <Plus size={16} /> Register Student
          </button>
        </div>
      </div>
      
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-blue-600">
            <GraduationCap size={20} />
            <h2 className="text-base font-semibold text-slate-800">All Registrations</h2>
          </div>
          <span className="bg-slate-100 text-slate-600 text-xs font-semibold px-2 py-1 rounded-full">{filteredStudents.length} Students</span>
        </div>
        
        {filteredStudents.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-sm">
            No students found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
                  <th className="px-6 py-4 font-semibold">Student Name</th>
                  <th className="px-6 py-4 font-semibold">Contact Info</th>
                  <th className="px-6 py-4 font-semibold">Academics</th>
                  <th className="px-6 py-4 font-semibold">Campus Drive</th>
                  <th className="px-6 py-4 font-semibold text-center">Status</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800">{student.name}</div>
                      <div className="text-xs text-slate-400 mt-1">ID: {student.id.slice(-6).toUpperCase()}</div>
                    </td>
                    <td className="px-6 py-4 space-y-1">
                      <div className="flex items-center gap-2 text-slate-600">
                        <Mail size={12} className="text-slate-400" /> {student.email}
                      </div>
                      <div className="flex items-center gap-2 text-slate-600">
                        <Phone size={12} className="text-slate-400" /> {student.phone}
                      </div>
                    </td>
                    <td className="px-6 py-4 space-y-1">
                      <div className="flex items-center gap-2 text-slate-700 font-medium">
                        <BookOpen size={12} className="text-slate-400" /> {student.department}
                      </div>
                      <div className="text-xs text-slate-500">CGPA: <span className="font-semibold text-slate-700">{student.cgpa}</span></div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-700">{student.drive.college.name}</div>
                      <div className="text-xs text-slate-500 mt-1">{student.drive.date}</div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLOR[student.status] || 'bg-slate-100 text-slate-600'}`}>
                        {student.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => handleDelete(student.id)} 
                        className="text-slate-300 hover:text-red-500 transition p-2 rounded-lg hover:bg-red-50"
                        title="Delete Student"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* SINGLE ADD MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-semibold text-slate-800">Register Student</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select Campus Drive</label>
                <select required value={form.driveId} onChange={e => setForm({...form, driveId: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                  {drives.map(d => (
                    <option key={d.id} value={d.id}>{d.college.name} ({d.date})</option>
                  ))}
                  {drives.length === 0 && <option value="">No drives available</option>}
                </select>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Student Full Name</label>
                <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. Rahul Sharma" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                  <input required type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. rahul@example.com" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                  <input required value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. 9876543210" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                  <input required value={form.department} onChange={e => setForm({...form, department: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. B.Tech CSE" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">CGPA</label>
                  <input required value={form.cgpa} onChange={e => setForm({...form, cgpa: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. 8.5" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select required value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="Registered">Registered</option>
                  <option value="Attended">Attended</option>
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="Selected">Selected</option>
                </select>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading || drives.length === 0} className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50">
                  {loading ? "Registering..." : "Register Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BULK UPLOAD MODAL */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-semibold text-slate-800">Bulk Upload Students</h3>
              <button onClick={() => setShowBulkModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleBulkUpload} className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select Campus Drive</label>
                <select required value={bulkForm.driveId} onChange={e => setBulkForm({...bulkForm, driveId: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                  {drives.map(d => (
                    <option key={d.id} value={d.id}>{d.college.name} ({d.date})</option>
                  ))}
                  {drives.length === 0 && <option value="">No drives available</option>}
                </select>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">Upload Excel File (.xlsx, .csv)</label>
                <div className="border-2 border-dashed border-slate-200 rounded-lg p-6 text-center hover:bg-slate-50 transition-colors">
                  <UploadCloud className="mx-auto h-8 w-8 text-slate-400 mb-2" />
                  <input 
                    type="file" 
                    accept=".xlsx, .xls, .csv" 
                    onChange={e => setBulkForm({...bulkForm, file: e.target.files ? e.target.files[0] : null})}
                    className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                    required
                  />
                </div>
                <div className="mt-3 text-xs text-slate-500 bg-blue-50 p-3 rounded-lg border border-blue-100">
                  <span className="font-semibold text-blue-700">Expected Columns:</span> Name, Email, Phone, Department, CGPA. The column names must exactly match or be very similar.
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowBulkModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading || drives.length === 0} className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50">
                  {loading ? "Uploading..." : "Upload & Register"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
