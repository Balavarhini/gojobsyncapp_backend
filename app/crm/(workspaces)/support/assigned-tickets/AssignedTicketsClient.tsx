"use client";
import { useState } from "react";
import { Search, Inbox, AlertTriangle, CheckCircle2, User, Clock, MessageSquare } from "lucide-react";
import { updateTicketStatus, addTicketMessage, escalateTicket } from "./actions";

export default function AssignedTicketsClient({ tickets, currentUserId }: { tickets: any[], currentUserId: string }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [replyText, setReplyText] = useState("");

  const filteredTickets = tickets.filter(t => 
    t.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.creator.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleStatusChange = async (id: string, status: "open" | "resolved" | "closed") => {
    setLoading(id);
    await updateTicketStatus(id, status);
    
    // Optimistic UI update
    if (selectedTicket && selectedTicket.id === id) {
      setSelectedTicket(null); // Deselect since it moves out of open queue
    }
    setLoading(null);
  };

  const handleEscalate = async (id: string) => {
    if (!confirm("Are you sure you want to escalate this ticket to the Support Lead?")) return;
    setLoading(id);
    await escalateTicket(id);
    if (selectedTicket && selectedTicket.id === id) {
      setSelectedTicket(null);
    }
    setLoading(null);
  };

  const handleReply = async () => {
    if (!replyText.trim() || !selectedTicket) return;
    setLoading("reply");
    await addTicketMessage(selectedTicket.id, currentUserId, replyText);
    
    // Optimistic UI update
    setSelectedTicket({
      ...selectedTicket,
      messages: [
        ...selectedTicket.messages,
        { id: "temp", sender: { name: "You" }, message: replyText, createdAt: new Date() }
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
            <Inbox className="text-blue-600" /> Assigned Tickets
          </h1>
          <p className="text-gray-500 mt-1">Manage open tickets assigned to you.</p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input 
            type="text" 
            placeholder="Search tickets..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>

      <div className="flex flex-1 gap-6 min-h-0">
        <div className="w-full md:w-1/3 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 font-bold text-slate-700 flex justify-between items-center">
            <span>Open Queue</span>
            <span className="bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full text-xs">{filteredTickets.length}</span>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {filteredTickets.length === 0 ? (
              <p className="text-center text-slate-500 text-sm mt-10">You have no open assigned tickets.</p>
            ) : (
              filteredTickets.map(ticket => (
                <button
                  key={ticket.id}
                  onClick={() => setSelectedTicket(ticket)}
                  className={`w-full text-left p-4 rounded-xl border transition ${selectedTicket?.id === ticket.id ? 'border-blue-300 bg-blue-50' : 'border-transparent hover:bg-slate-50'}`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-700">
                      {ticket.status}
                    </span>
                    <span className="text-xs text-slate-400">{new Date(ticket.createdAt).toLocaleDateString()}</span>
                  </div>
                  <h3 className="font-bold text-slate-800 text-sm truncate">{ticket.subject}</h3>
                  <div className="flex items-center gap-2 mt-2 text-xs text-slate-500">
                    <User size={12} />
                    <span className="truncate">{ticket.creator.name}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="hidden md:flex flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm flex-col overflow-hidden">
          {selectedTicket ? (
            <>
              <div className="p-6 border-b border-slate-100">
                <div className="flex justify-between items-start mb-4">
                  <h2 className="text-xl font-bold text-slate-800">{selectedTicket.subject}</h2>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleEscalate(selectedTicket.id)}
                      disabled={loading === selectedTicket.id}
                      className="bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5"
                    >
                      <AlertTriangle size={14} /> Escalate
                    </button>
                    <button 
                      onClick={() => handleStatusChange(selectedTicket.id, "resolved")}
                      disabled={loading === selectedTicket.id}
                      className="bg-emerald-50 text-emerald-600 hover:bg-emerald-100 px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5"
                    >
                      <CheckCircle2 size={14} /> Resolve
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm text-slate-500">
                  <span className="flex items-center gap-1"><User size={14} /> {selectedTicket.creator.name}</span>
                  <span className="flex items-center gap-1"><Clock size={14} /> {new Date(selectedTicket.createdAt).toLocaleString()}</span>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
                {selectedTicket.messages.length === 0 ? (
                  <p className="text-center text-slate-400 italic">No messages found for this ticket.</p>
                ) : (
                  selectedTicket.messages.map((msg: any) => (
                    <div key={msg.id} className={`flex ${msg.senderId === currentUserId ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-2xl p-4 ${msg.senderId === currentUserId ? 'bg-blue-600 text-white rounded-tr-sm' : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-sm'}`}>
                        <div className="flex justify-between items-end gap-4 mb-2">
                          <span className={`text-xs font-bold ${msg.senderId === currentUserId ? 'text-blue-100' : 'text-slate-500'}`}>
                            {msg.sender?.name || "You"}
                          </span>
                          {msg.createdAt && (
                            <span className={`text-[10px] ${msg.senderId === currentUserId ? 'text-blue-200' : 'text-slate-400'}`}>
                              {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
                    placeholder="Type your reply here..."
                    className="flex-1 border border-slate-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none h-12"
                  />
                  <button 
                    onClick={handleReply}
                    disabled={loading === "reply" || !replyText.trim()}
                    className="bg-blue-600 text-white hover:bg-blue-700 px-6 rounded-xl font-bold transition flex items-center justify-center disabled:opacity-50"
                  >
                    Send
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
              <MessageSquare size={48} className="mb-4 text-slate-200" />
              <p>Select a ticket to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
