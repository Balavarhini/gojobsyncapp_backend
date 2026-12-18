"use client";
import { useState } from "react";
import { Search, UserCircle, Send, Users } from "lucide-react";
import { sendCandidateMessage } from "./actions";

export default function CandidateCommunicationClient({ candidates }: { candidates: any[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<any | null>(null);
  const [replyText, setReplyText] = useState("");

  const [visibleCount, setVisibleCount] = useState(50);

  const filteredCandidates = candidates.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const displayedCandidates = filteredCandidates.slice(0, visibleCount);

  const handleReply = async () => {
    if (!replyText.trim() || !selectedCandidate) return;
    setLoading("reply");
    await sendCandidateMessage(selectedCandidate.id, replyText);
    
    // Optimistic UI update
    setSelectedCandidate({
      ...selectedCandidate,
      messages: [
        ...selectedCandidate.messages,
        { id: "temp", sender: "hr", message: replyText, sentAt: new Date() }
      ]
    });
    setReplyText("");
    setLoading(null);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-100px)] flex flex-col">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="text-indigo-600" /> Candidate Communication
          </h1>
          <p className="text-gray-500 mt-1">Direct messaging channel with portal candidates.</p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input 
            type="text" 
            placeholder="Search candidates..." 
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setVisibleCount(50); // Reset visible count on search
            }}
            className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
      </div>

      <div className="flex flex-1 gap-6 min-h-0">
        {/* Candidates List */}
        <div className="w-full md:w-1/3 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 font-bold text-slate-700 flex justify-between items-center">
            <span>Conversations ({filteredCandidates.length})</span>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {displayedCandidates.length === 0 ? (
              <p className="text-center text-slate-500 text-sm mt-10">No candidates found.</p>
            ) : (
              <>
                {displayedCandidates.map(candidate => (
                  <button
                    key={candidate.id}
                    onClick={() => setSelectedCandidate(candidate)}
                    className={`w-full text-left p-4 rounded-xl border transition flex items-center gap-3 ${selectedCandidate?.id === candidate.id ? 'border-indigo-300 bg-indigo-50' : 'border-transparent hover:bg-slate-50'}`}
                  >
                    <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                      <UserCircle size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-slate-800 text-sm truncate">{candidate.name}</h3>
                      <p className="text-xs text-slate-500 truncate">{candidate.email}</p>
                    </div>
                  </button>
                ))}
                
                {visibleCount < filteredCandidates.length && (
                  <button
                    onClick={() => setVisibleCount(v => v + 50)}
                    className="w-full p-3 mt-2 text-sm text-indigo-600 font-bold hover:bg-indigo-50 rounded-xl transition border border-dashed border-indigo-200"
                  >
                    Load More...
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Chat Details */}
        <div className="hidden md:flex flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm flex-col overflow-hidden">
          {selectedCandidate ? (
            <>
              <div className="p-6 border-b border-slate-100 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                  <UserCircle size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">{selectedCandidate.name}</h2>
                  <p className="text-sm text-slate-500">{selectedCandidate.email}</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
                {selectedCandidate.messages.length === 0 ? (
                  <p className="text-center text-slate-400 italic mt-10">No messages found. Start the conversation!</p>
                ) : (
                  selectedCandidate.messages.map((msg: any) => (
                    <div key={msg.id} className={`flex ${msg.sender === "hr" ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-2xl p-4 ${msg.sender === "hr" ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-sm'}`}>
                        <div className="flex justify-between items-end gap-4 mb-1">
                          <span className={`text-xs font-bold ${msg.sender === "hr" ? 'text-indigo-100' : 'text-slate-500'}`}>
                            {msg.sender === "hr" ? "Support Agent" : selectedCandidate.name}
                          </span>
                          {msg.sentAt && (
                            <span className={`text-[10px] ${msg.sender === "hr" ? 'text-indigo-200' : 'text-slate-400'}`}>
                              {new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                        </div>
                        <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 bg-white border-t border-slate-100">
                <div className="flex gap-2">
                  <textarea 
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type your message to the candidate..."
                    className="flex-1 border border-slate-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none h-12"
                  />
                  <button 
                    onClick={handleReply}
                    disabled={loading === "reply" || !replyText.trim()}
                    className="bg-indigo-600 text-white hover:bg-indigo-700 px-6 rounded-xl font-bold transition flex items-center justify-center disabled:opacity-50 gap-2"
                  >
                    <Send size={16} /> Send
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
              <Users size={48} className="mb-4 text-slate-200" />
              <p>Select a candidate to start chatting</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
