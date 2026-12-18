import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getEmployerId } from '@/lib/auth';
import { sendEmail } from '@/lib/mail';

export interface EmployerChatItem {
  id: string;
  sender: 'employer' | 'candidate' | 'support';
  senderName: string;
  text: string;
  sentAt: string;
}

export interface EmployerConversationThread {
  threadId: string;
  kind: 'support' | 'candidate';
  title: string;
  subtitle: string;
  candidateAccountId?: string;
  candidateEmail?: string;
  unreadCount: number;
  lastMessageAt: string;
  lastMessageText: string;
  messages: EmployerChatItem[];
}

async function resolveEmployerClient(employer: any) {
  let client = await prisma.client.findFirst({
    where: {
      OR: [
        { email: { equals: employer.email, mode: 'insensitive' } },
        { companyName: { equals: employer.companyName, mode: 'insensitive' } },
      ],
    },
  });

  if (!client) {
    client = await prisma.client.create({
      data: {
        companyName: employer.companyName,
        contactPerson: employer.contactPerson || 'HR',
        email: employer.email,
        phone: employer.contactPhone || 'N/A',
        address: employer.address || 'N/A',
        industry: employer.industry || 'Other',
        website: employer.website || '',
        status: 'active',
      },
    });
  }
  return client;
}

async function getMessageReadState(clientId: string): Promise<{
  recordId: string | null;
  lastReadByThread: Record<string, number>;
}> {
  const existing = await prisma.clientInteraction.findFirst({
    where: { clientId, type: 'employer_message_read_state' },
    orderBy: { updatedAt: 'desc' },
  });
  if (!existing?.notes) {
    return { recordId: existing?.id || null, lastReadByThread: {} };
  }
  try {
    const parsed = JSON.parse(existing.notes);
    return {
      recordId: existing.id,
      lastReadByThread: parsed?.lastReadByThread && typeof parsed.lastReadByThread === 'object'
        ? parsed.lastReadByThread
        : {},
    };
  } catch {
    return { recordId: existing.id, lastReadByThread: {} };
  }
}

export async function GET(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const employer = await prisma.employer.findUnique({ where: { id: employerId } });
    if (!employer) {
      return NextResponse.json({ error: 'Employer not found' }, { status: 404 });
    }

    const primaryClient = await resolveEmployerClient(employer);
    const readState = await getMessageReadState(primaryClient.id);

    const clients = await prisma.client.findMany({
      where: {
        OR: [
          { email: { equals: employer.email, mode: 'insensitive' } },
          { companyName: { equals: employer.companyName, mode: 'insensitive' } },
        ],
      },
      select: { id: true },
    });
    const clientIds = clients.map((c) => c.id);

    const requirements = await prisma.jobRequirement.findMany({
      where: { clientId: { in: clientIds } },
      select: { id: true, title: true },
    });
    const reqIds = requirements.map((r) => r.id);

    const applications = reqIds.length > 0
      ? await prisma.candidateApplication.findMany({
          where: { requirementId: { in: reqIds } },
          include: {
            candidateAccount: {
              select: { id: true, name: true, email: true, currentRole: true },
            },
            requirement: { select: { title: true } },
          },
          orderBy: { appliedAt: 'desc' },
          take: 50,
        })
      : [];

    // Fetch stored employer outbound / support messages from ClientInteraction
    const interactions = await prisma.clientInteraction.findMany({
      where: {
        clientId: { in: clientIds },
        type: { in: ['employer_candidate_message', 'employer_support_message'] },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Build support thread
    const supportMessages: EmployerChatItem[] = [
      {
        id: `sup-welcome-${employer.id}`,
        sender: 'support',
        senderName: 'GoJobSync Support Desk',
        text: `Hello ${employer.companyName}! Need help posting a job, shortlisting candidates, or managing plans? Send us a message anytime — our recruiter desk responds within 30 minutes.`,
        sentAt: new Date(employer.createdAt).toISOString(),
      },
    ];

    const outboundByCandidateId = new Map<string, EmployerChatItem[]>();

    for (const item of interactions) {
      if (item.type === 'employer_support_message') {
        let text = item.notes || '';
        let sender: 'employer' | 'support' = 'employer';
        let senderName = employer.companyName;
        try {
          const parsed = JSON.parse(item.notes || '{}');
          if (parsed.text) text = parsed.text;
          if (parsed.sender === 'support') {
            sender = 'support';
            senderName = parsed.senderName || 'GoJobSync Support';
          }
        } catch {}
        supportMessages.push({
          id: item.id,
          sender,
          senderName,
          text,
          sentAt: new Date(item.createdAt).toISOString(),
        });
      } else if (item.type === 'employer_candidate_message') {
        try {
          const parsed = JSON.parse(item.notes || '{}');
          const cId = parsed.candidateAccountId;
          if (cId && parsed.text) {
            const list = outboundByCandidateId.get(cId) || [];
            list.push({
              id: item.id,
              sender: 'employer',
              senderName: employer.companyName,
              text: parsed.text,
              sentAt: new Date(item.createdAt).toISOString(),
            });
            outboundByCandidateId.set(cId, list);
          }
        } catch {}
      }
    }

    const candidateMap = new Map<
      string,
      { id: string; name: string; email: string; subtitle: string; appliedAt: Date }
    >();

    for (const app of applications) {
      const c = app.candidateAccount;
      if (c?.id && !candidateMap.has(c.id)) {
        candidateMap.set(c.id, {
          id: c.id,
          name: c.name || 'Candidate',
          email: c.email || '',
          subtitle: app.requirement?.title || c.currentRole || 'Applicant',
          appliedAt: app.appliedAt,
        });
      }
    }

    // Fetch candidate portal replies for these candidates
    const candidateIds = Array.from(candidateMap.keys());
    const portalMessages = candidateIds.length > 0
      ? await prisma.candidateMessage.findMany({
          where: { candidateAccountId: { in: candidateIds } },
          orderBy: { sentAt: 'asc' },
        })
      : [];

    const portalByCandidate = new Map<string, any[]>();
    for (const pm of portalMessages) {
      const list = portalByCandidate.get(pm.candidateAccountId) || [];
      list.push(pm);
      portalByCandidate.set(pm.candidateAccountId, list);
    }

    const threads: EmployerConversationThread[] = [];

    // 1. GoJobSync Support thread
    const lastSup = supportMessages[supportMessages.length - 1];
    threads.push({
      threadId: 'support',
      kind: 'support',
      title: 'GoJobSync Employer Support',
      subtitle: 'Dedicated Account & Hiring Desk',
      unreadCount: 0,
      lastMessageAt: lastSup.sentAt,
      lastMessageText: lastSup.text,
      messages: supportMessages,
    });

    // 2. Candidate threads
    for (const [cId, cand] of candidateMap.entries()) {
      const outbound = outboundByCandidateId.get(cId) || [];
      const portalList = portalByCandidate.get(cId) || [];
      const lastReadMs = readState.lastReadByThread[`cand-${cId}`] || 0;

      const merged: EmployerChatItem[] = [];
      const seenTexts = new Set<string>();

      for (const m of outbound) {
        seenTexts.add(`${m.text.trim()}::${new Date(m.sentAt).toISOString().slice(0, 16)}`);
        merged.push(m);
      }

      let unreadCount = 0;
      for (const pm of portalList) {
        const sentTime = new Date(pm.sentAt).getTime();
        if (pm.sender === 'candidate') {
          if (sentTime > lastReadMs && !pm.isRead) {
            unreadCount++;
          }
          merged.push({
            id: pm.id,
            sender: 'candidate',
            senderName: cand.name,
            text: pm.message,
            sentAt: new Date(pm.sentAt).toISOString(),
          });
        } else {
          // Only include automated/HR portal messages belonging to this company or general status updates
          const prefix = `[${employer.companyName}]: `;
          const cleanText = pm.message.startsWith(prefix) ? pm.message.slice(prefix.length) : pm.message;
          const dedupKey = `${cleanText.trim()}::${new Date(pm.sentAt).toISOString().slice(0, 16)}`;
          if (!seenTexts.has(dedupKey) && (pm.message.includes(employer.companyName) || pm.message.startsWith(prefix))) {
            merged.push({
              id: pm.id,
              sender: 'employer',
              senderName: employer.companyName,
              text: cleanText,
              sentAt: new Date(pm.sentAt).toISOString(),
            });
          }
        }
      }

      merged.sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime());

      const latest = merged[merged.length - 1];
      threads.push({
        threadId: `cand-${cId}`,
        kind: 'candidate',
        title: cand.name,
        subtitle: cand.subtitle,
        candidateAccountId: cId,
        candidateEmail: cand.email,
        unreadCount,
        lastMessageAt: latest ? latest.sentAt : new Date(cand.appliedAt).toISOString(),
        lastMessageText: latest ? latest.text : `Applied for ${cand.subtitle} — Click to send a message`,
        messages: merged,
      });
    }

    // Sort candidate threads by latest activity (keep support at index 0)
    const supportThread = threads[0];
    const candidateThreads = threads.slice(1).sort(
      (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
    );

    const allThreads = [supportThread, ...candidateThreads];
    const totalUnread = allThreads.reduce((sum, t) => sum + t.unreadCount, 0);

    return NextResponse.json({
      conversations: allThreads,
      totalUnread,
    });
  } catch (error: any) {
    console.error('Employer messages GET error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to load messages' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const employer = await prisma.employer.findUnique({ where: { id: employerId } });
    if (!employer) {
      return NextResponse.json({ error: 'Employer not found' }, { status: 404 });
    }

    const client = await resolveEmployerClient(employer);
    const body = await req.json();
    const { action, threadId, candidateAccountId, candidateEmail, candidateName, message } = body;

    if (action === 'mark_read' && threadId) {
      const state = await getMessageReadState(client.id);
      const nextMap = { ...state.lastReadByThread, [threadId]: Date.now() };
      const serialized = JSON.stringify({ lastReadByThread: nextMap });

      if (state.recordId) {
        await prisma.clientInteraction.update({
          where: { id: state.recordId },
          data: { notes: serialized },
        });
      } else {
        await prisma.clientInteraction.create({
          data: {
            clientId: client.id,
            type: 'employer_message_read_state',
            notes: serialized,
          },
        });
      }
      return NextResponse.json({ success: true });
    }

    const cleanMessage = String(message || '').trim();
    if (!cleanMessage) {
      return NextResponse.json({ error: 'Message cannot be empty' }, { status: 400 });
    }

    // 1. Support thread message
    if (threadId === 'support') {
      const saved = await prisma.clientInteraction.create({
        data: {
          clientId: client.id,
          type: 'employer_support_message',
          notes: JSON.stringify({
            sender: 'employer',
            senderName: employer.companyName,
            text: cleanMessage,
          }),
        },
      });

      // Notify CRM Super Admins & email support
      try {
        const superAdmins = await prisma.user.findMany({
          where: { role: { in: ['super_admin', 'support', 'admin'] }, isActive: true },
          select: { id: true },
          take: 10,
        });
        if (superAdmins.length > 0) {
          await prisma.notification.createMany({
            data: superAdmins.map((u) => ({
              userId: u.id,
              title: `Employer Message: ${employer.companyName}`,
              message: cleanMessage.slice(0, 120),
              type: 'info',
              link: '/crm/support',
            })),
          });
        }
        await sendEmail({
          to: 'hr@gojobsync.com',
          replyTo: employer.email,
          subject: `Employer Support Message from ${employer.companyName}`,
          html: `<div style="font-family:Segoe UI,Arial,sans-serif;padding:24px;background:#f8fafc;">
            <div style="max-width:560px;margin:auto;background:#fff;padding:24px;border-radius:12px;border:1px solid #e2e8f0;">
              <h2 style="margin:0 0 8px;color:#0f172a;">Employer Support Message</h2>
              <p style="margin:0 0 12px;color:#475569;font-size:13px;"><strong>Company:</strong> ${employer.companyName} (${employer.email})</p>
              <div style="background:#f1f5f9;padding:14px;border-radius:8px;color:#1e293b;font-size:14px;white-space:pre-line;">${cleanMessage}</div>
            </div>
          </div>`,
        });
      } catch (notifyErr) {
        console.warn('Non-fatal support notify error:', notifyErr);
      }

      return NextResponse.json({
        success: true,
        sentMessage: {
          id: saved.id,
          sender: 'employer',
          senderName: employer.companyName,
          text: cleanMessage,
          sentAt: saved.createdAt.toISOString(),
        },
      });
    }

    // 2. Candidate thread message
    const saved = await prisma.clientInteraction.create({
      data: {
        clientId: client.id,
        type: 'employer_candidate_message',
        notes: JSON.stringify({
          candidateAccountId,
          candidateEmail,
          candidateName,
          text: cleanMessage,
        }),
      },
    });

    if (candidateAccountId) {
      await prisma.candidateMessage
        .create({
          data: {
            candidateAccountId,
            sender: 'hr',
            message: `[${employer.companyName}]: ${cleanMessage}`,
          },
        })
        .catch((err) => console.warn('Failed to mirror message to CandidateMessage:', err));
    }

    // Dispatch email notification to candidate
    if (candidateEmail) {
      sendEmail({
        to: candidateEmail,
        replyTo: employer.email,
        subject: `Message from ${employer.companyName} via GoJobSync`,
        html: `<div style="font-family:Segoe UI,Arial,sans-serif;background:#f0f4f8;padding:28px;">
          <div style="max-width:600px;margin:auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
            <div style="background:linear-gradient(135deg,#03045E,#0077B6);padding:24px 32px;color:#fff;">
              <h2 style="margin:0;font-size:20px;">New Message from ${employer.companyName}</h2>
              <p style="margin:4px 0 0;font-size:13px;opacity:0.9;">GoJobSync Employer Recruitment Portal</p>
            </div>
            <div style="padding:28px 32px;color:#1e293b;font-size:14.5px;line-height:1.65;">
              <p>Hi ${candidateName || 'Candidate'},</p>
              <div style="background:#f8fafc;border-left:4px solid #4F46E5;padding:16px;border-radius:8px;margin:16px 0;white-space:pre-line;">${cleanMessage}</div>
              <p style="font-size:13px;color:#64748b;">You can reply directly to this email (<a href="mailto:${employer.email}" style="color:#4F46E5;">${employer.email}</a>) or view it in your GoJobSync Candidate Dashboard.</p>
            </div>
          </div>
        </div>`,
      }).catch((mailErr) => console.warn('Candidate message email warning:', mailErr));
    }

    return NextResponse.json({
      success: true,
      sentMessage: {
        id: saved.id,
        sender: 'employer',
        senderName: employer.companyName,
        text: cleanMessage,
        sentAt: saved.createdAt.toISOString(),
      },
    });
  } catch (error: any) {
    console.error('Employer messages POST error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to send message' }, { status: 500 });
  }
}
