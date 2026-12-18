import { prisma } from '@/lib/db';

export interface ChatMessage {
  id: string;
  sender: 'employee' | 'admin';
  senderName: string;
  senderAvatar?: string | null;
  text: string;
  timestamp: string;
  hours?: number;
  isEdited?: boolean;
  deletedForEveryone?: boolean;
  deletedForUsers?: string[];
  replyTo?: {
    id: string;
    senderName: string;
    text: string;
  } | null;
}

export interface DailyReportPayload {
  reportText?: string;
  replyTo?: {
    id: string;
    senderName: string;
    text: string;
  } | null;
  tasksSummary?: string;
  tasksCompleted?: string;
  metrics?: string;
  blockers?: string;
  planTomorrow?: string;
  workedHours?: number;
  status?: string;
  adminFeedback?: string;
}

export interface ParsedWorkReport {
  id: string;
  userId: string;
  userName: string;
  date: string;
  reportText: string;
  messages: ChatMessage[];
  tasksSummary: string;
  tasksCompleted: string;
  metrics: string;
  blockers: string;
  planTomorrow: string;
  workedHours: number;
  status: string;
  adminFeedback: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
    designation?: string | null;
    department?: string | null;
    avatar?: string | null;
  };
}

/**
 * Returns current date in IST (YYYY-MM-DD)
 */
export function getIstDateString(date: Date = new Date()): string {
  const istFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return istFormatter.format(date); // YYYY-MM-DD
}

/**
 * Helper to build ParsedWorkReport with backwards compatibility for messages
 */
function parseRecordToReport(record: any, dateFallback?: string): ParsedWorkReport {
  let meta: any = {};
  try {
    meta = typeof record.details === 'string' ? JSON.parse(record.details) : (record.details || {});
  } catch {}

  let createdAtStr = new Date().toISOString();
  try {
    if (record.createdAt) {
      createdAtStr = record.createdAt instanceof Date ? record.createdAt.toISOString() : new Date(record.createdAt).toISOString();
    }
  } catch {}

  let recordDate = dateFallback || '';
  try {
    recordDate = record.ipAddress || dateFallback || getIstDateString(record.createdAt ? new Date(record.createdAt) : new Date());
  } catch {
    recordDate = dateFallback || getIstDateString();
  }
  const dateStr = recordDate;
  const workedHours = Number(meta.workedHours) || 7.0;

  // Extract or build chat messages list
  let messages: ChatMessage[] = Array.isArray(meta.messages) ? meta.messages : [];
  if (messages.length === 0 && (meta.reportText || meta.tasksCompleted || meta.tasksSummary)) {
    const raw = meta.reportText || meta.tasksCompleted || meta.tasksSummary || '';
    if (raw && raw !== 'This message was deleted') {
      messages.push({
        id: `legacy-${record.id}-1`,
        sender: 'employee',
        senderName: record.userName,
        senderAvatar: record.user?.avatar,
        text: raw,
        timestamp: meta.submittedAt || createdAtStr,
        hours: workedHours,
        replyTo: null,
      });
    } else if (raw === 'This message was deleted') {
      messages.push({
        id: `legacy-${record.id}-1`,
        sender: 'employee',
        senderName: record.userName,
        senderAvatar: record.user?.avatar,
        text: 'This message was deleted',
        timestamp: meta.submittedAt || createdAtStr,
        deletedForEveryone: true,
        replyTo: null,
      });
    }

    if (meta.adminFeedback) {
      messages.push({
        id: `legacy-${record.id}-2`,
        sender: 'admin',
        senderName: meta.reviewedBy || 'Super Admin',
        text: meta.adminFeedback,
        timestamp: meta.reviewedAt || createdAtStr,
        replyTo: null,
      });
    }
  }

  // Active employee message text
  const isDeletedByMeta =
    meta.reportText === 'This message was deleted' ||
    meta.tasksCompleted === 'This message was deleted' ||
    (messages.length > 0 && messages.every(m => m.sender === 'employee' ? m.deletedForEveryone : true));

  const activeEmpMsgs = messages.filter(m => m.sender === 'employee' && !m.deletedForEveryone);
  let reportText = '';
  if (isDeletedByMeta) {
    reportText = 'This message was deleted';
  } else if (activeEmpMsgs.length > 0) {
    reportText = activeEmpMsgs[activeEmpMsgs.length - 1].text;
  } else if (messages.some(m => m.deletedForEveryone)) {
    reportText = 'This message was deleted';
  } else {
    reportText = meta.reportText || meta.tasksCompleted || meta.tasksSummary || '';
  }

  const tasksCompleted = isDeletedByMeta
    ? 'This message was deleted'
    : (activeEmpMsgs.length > 0 ? reportText : (meta.tasksCompleted || reportText));

  // Derive summary headline
  let tasksSummary = meta.tasksSummary || '';
  if (isDeletedByMeta || tasksSummary === 'Report message deleted' || tasksSummary === 'This message was deleted') {
    if (isDeletedByMeta) {
      tasksSummary = 'This message was deleted';
    } else if (activeEmpMsgs.length > 0) {
      const lines = reportText.split('\n').map((l: string) => l.trim()).filter(Boolean);
      tasksSummary = lines[0] ? lines[0].slice(0, 120) : `Daily Report - ${dateStr}`;
    } else if (messages.some(m => m.deletedForEveryone)) {
      tasksSummary = 'This message was deleted';
    }
  }

  return {
    id: record.id,
    userId: record.userId,
    userName: record.userName,
    date: dateStr,
    reportText,
    messages,
    tasksSummary,
    tasksCompleted,
    metrics: meta.metrics || '',
    blockers: meta.blockers || '',
    planTomorrow: meta.planTomorrow || '',
    workedHours,
    status: meta.status || 'submitted',
    adminFeedback: meta.adminFeedback || '',
    createdAt: createdAtStr,
    updatedAt: createdAtStr,
    user: record.user,
  };
}

/**
 * Submits or appends an employee's daily work report for a specific date (Chat style)
 */
export async function submitDailyReport(
  userId: string,
  data: DailyReportPayload,
  dateStr: string = getIstDateString()
): Promise<ParsedWorkReport> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, designation: true, department: true, avatar: true },
  });

  if (!user) throw new Error('User not found');

  // Check if a report for this user and date already exists
  const existing = await prisma.auditLog.findFirst({
    where: {
      userId,
      action: 'DAILY_WORK_REPORT',
      ipAddress: dateStr,
    },
    orderBy: { createdAt: 'desc' },
  });

  const fullText = (data.reportText || data.tasksCompleted || data.tasksSummary || '').trim();
  const workedHours = Number(data.workedHours) || 7.0;

  let existingMeta: any = {};
  if (existing) {
    try {
      existingMeta = JSON.parse(existing.details);
    } catch {}
  }

  // Preserve or append to existing messages list
  let messages: ChatMessage[] = Array.isArray(existingMeta.messages) ? existingMeta.messages : [];
  if (messages.length === 0 && (existingMeta.reportText || existingMeta.tasksCompleted)) {
    const prevText = existingMeta.reportText || existingMeta.tasksCompleted;
    messages.push({
      id: `prev-${Date.now()}`,
      sender: 'employee',
      senderName: user.name,
      senderAvatar: user.avatar,
      text: prevText,
      timestamp: existingMeta.submittedAt || existing?.createdAt.toISOString(),
      hours: Number(existingMeta.workedHours) || 7.0,
      replyTo: null,
    });
  }

  // Add the new message to chat with replyTo support!
  if (fullText) {
    messages.push({
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      sender: 'employee',
      senderName: user.name,
      senderAvatar: user.avatar,
      text: fullText,
      timestamp: new Date().toISOString(),
      hours: workedHours,
      replyTo: data.replyTo || null,
    });
  }

  // Derive high-level summary
  const summaryLine = data.tasksSummary?.trim() || fullText.split('\n')[0]?.trim().slice(0, 120) || `Daily Report - ${dateStr}`;

  const payload = {
    date: dateStr,
    reportText: fullText,
    messages,
    tasksSummary: summaryLine,
    tasksCompleted: data.tasksCompleted || fullText,
    metrics: data.metrics || existingMeta.metrics || '',
    blockers: data.blockers || existingMeta.blockers || '',
    planTomorrow: data.planTomorrow || existingMeta.planTomorrow || '',
    workedHours,
    status: data.status || existingMeta.status || 'submitted',
    adminFeedback: data.adminFeedback || existingMeta.adminFeedback || '',
    submittedAt: new Date().toISOString(),
  };

  let record: any;
  if (existing) {
    record = await prisma.auditLog.update({
      where: { id: existing.id },
      data: {
        userName: user.name,
        details: JSON.stringify(payload),
        createdAt: new Date(),
      },
    });
  } else {
    record = await prisma.auditLog.create({
      data: {
        userId,
        userName: user.name,
        action: 'DAILY_WORK_REPORT',
        module: 'WORK_REPORT',
        ipAddress: dateStr,
        details: JSON.stringify(payload),
      },
    });
  }

  return parseRecordToReport({ ...record, user }, dateStr);
}

/**
 * Edits a specific message inside an employee's daily report
 */
export async function editDailyReportMessage(
  userId: string,
  messageId: string,
  newText: string,
  dateStr: string = getIstDateString()
): Promise<ParsedWorkReport> {
  const record = await prisma.auditLog.findFirst({
    where: {
      userId,
      action: 'DAILY_WORK_REPORT',
      ipAddress: dateStr,
    },
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: { id: true, name: true, email: true, role: true, designation: true, department: true, avatar: true },
      },
    },
  });

  if (!record) throw new Error('Report not found');

  let meta: any = {};
  try {
    meta = JSON.parse(record.details);
  } catch {}

  let messages: ChatMessage[] = Array.isArray(meta.messages) ? meta.messages : [];
  if (messages.length === 0 && (meta.reportText || meta.tasksCompleted || meta.tasksSummary)) {
    const rawText = meta.reportText || meta.tasksCompleted || meta.tasksSummary;
    messages.push({
      id: messageId,
      sender: 'employee',
      senderName: record.userName,
      senderAvatar: record.user?.avatar,
      text: rawText,
      timestamp: meta.submittedAt || (record.createdAt instanceof Date ? record.createdAt.toISOString() : new Date().toISOString()),
      hours: Number(meta.workedHours) || 7.0,
      replyTo: null,
    });
  }

  let found = false;
  messages = messages.map(m => {
    if (m.id === messageId || (messages.length === 1 && m.sender === 'employee')) {
      found = true;
      return {
        ...m,
        id: messageId,
        text: newText.trim(),
        isEdited: true,
      };
    }
    return m;
  });

  if (!found) {
    // If not matched by exact ID but message exists, edit the last employee message
    const lastEmpIdx = messages.findLastIndex ? messages.findLastIndex(m => m.sender === 'employee') : messages.map(m => m.sender).lastIndexOf('employee');
    if (lastEmpIdx !== -1) {
      messages[lastEmpIdx] = {
        ...messages[lastEmpIdx],
        text: newText.trim(),
        isEdited: true,
      };
      found = true;
    } else {
      throw new Error('Message not found');
    }
  }

  meta.messages = messages;
  const lastEmpMsg = [...messages].reverse().find(m => m.sender === 'employee');
  if (lastEmpMsg) {
    meta.reportText = lastEmpMsg.text;
  }

  const updated = await prisma.auditLog.update({
    where: { id: record.id },
    data: {
      details: JSON.stringify(meta),
    },
  });

  return parseRecordToReport({ ...updated, user: record.user }, dateStr);
}

/**
 * Deletes a specific message inside an employee's daily report (for me or for everyone)
 */
export async function deleteDailyReportMessage(
  userId: string,
  messageId: string,
  deleteType: 'for_me' | 'for_everyone' = 'for_everyone',
  dateStr: string = getIstDateString()
): Promise<{ report: ParsedWorkReport | null; deleted: boolean }> {
  let record = await prisma.auditLog.findFirst({
    where: {
      userId,
      action: 'DAILY_WORK_REPORT',
      ipAddress: dateStr,
    },
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: { id: true, name: true, email: true, role: true, designation: true, department: true, avatar: true },
      },
    },
  });

  // Fallback if not found by exact dateStr
  if (!record) {
    record = await prisma.auditLog.findFirst({
      where: {
        userId,
        action: 'DAILY_WORK_REPORT',
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true, designation: true, department: true, avatar: true },
        },
      },
    });
  }

  if (!record) throw new Error('Report not found');

  let meta: any = {};
  try {
    meta = JSON.parse(record.details);
  } catch {}

  let messages: ChatMessage[] = Array.isArray(meta.messages) ? meta.messages : [];
  if (messages.length === 0 && (meta.reportText || meta.tasksCompleted || meta.tasksSummary)) {
    const rawText = meta.reportText || meta.tasksCompleted || meta.tasksSummary;
    messages.push({
      id: messageId,
      sender: 'employee',
      senderName: record.userName,
      senderAvatar: record.user?.avatar,
      text: rawText,
      timestamp: meta.submittedAt || (record.createdAt instanceof Date ? record.createdAt.toISOString() : new Date().toISOString()),
      hours: Number(meta.workedHours) || 7.0,
      replyTo: null,
    });
  }

  let matched = false;
  messages = messages.map((m, idx) => {
    const isTarget =
      m.id === messageId ||
      (messageId.startsWith('legacy-') && idx === 0) ||
      (messages.length === 1 && m.sender === 'employee');

    if (isTarget) {
      matched = true;
      if (deleteType === 'for_me') {
        const deletedUsers = Array.isArray(m.deletedForUsers) ? [...m.deletedForUsers] : [];
        if (!deletedUsers.includes(userId)) {
          deletedUsers.push(userId);
        }
        return {
          ...m,
          id: messageId,
          deletedForUsers: deletedUsers,
        };
      } else {
        return {
          ...m,
          id: messageId,
          text: 'This message was deleted',
          deletedForEveryone: true,
          hours: undefined,
        };
      }
    }
    return m;
  });

  // Fallback if not matched by ID: match the last employee message
  if (!matched && messages.length > 0) {
    const lastEmpIdx = messages.map(m => m.sender).lastIndexOf('employee');
    if (lastEmpIdx !== -1) {
      if (deleteType === 'for_me') {
        const deletedUsers = Array.isArray(messages[lastEmpIdx].deletedForUsers) ? [...messages[lastEmpIdx].deletedForUsers] : [];
        if (!deletedUsers.includes(userId)) deletedUsers.push(userId);
        messages[lastEmpIdx] = { ...messages[lastEmpIdx], deletedForUsers: deletedUsers };
      } else {
        messages[lastEmpIdx] = {
          ...messages[lastEmpIdx],
          text: 'This message was deleted',
          deletedForEveryone: true,
          hours: undefined,
        };
      }
    }
  }

  meta.messages = messages;

  // Active employee message text
  const activeEmpMsgs = messages.filter(m => m.sender === 'employee' && !m.deletedForEveryone && !m.deletedForUsers?.includes(userId));
  if (activeEmpMsgs.length > 0) {
    meta.reportText = activeEmpMsgs[activeEmpMsgs.length - 1].text;
    meta.tasksCompleted = activeEmpMsgs[activeEmpMsgs.length - 1].text;
  } else {
    meta.reportText = 'This message was deleted';
    meta.tasksCompleted = 'This message was deleted';
    meta.tasksSummary = 'This message was deleted';
  }

  // Synchronously update ALL audit logs for this user on this date (or ipAddress) to eliminate any stale duplicates
  await prisma.auditLog.updateMany({
    where: {
      userId,
      action: 'DAILY_WORK_REPORT',
      ...(record.ipAddress ? { ipAddress: record.ipAddress } : { ipAddress: dateStr }),
    },
    data: {
      details: JSON.stringify(meta),
    },
  });

  // Also ensure the primary record is definitely updated
  await prisma.auditLog.update({
    where: { id: record.id },
    data: {
      details: JSON.stringify(meta),
    },
  }).catch(() => {});

  const updated = await prisma.auditLog.findUnique({
    where: { id: record.id },
  }) || record;

  return { report: parseRecordToReport({ ...updated, user: record.user }, dateStr), deleted: true };
}

/**
 * Gets a user's daily report for a given date
 */
export async function getUserDailyReport(
  userId: string,
  dateStr: string = getIstDateString()
): Promise<ParsedWorkReport | null> {
  const record = await prisma.auditLog.findFirst({
    where: {
      userId,
      action: 'DAILY_WORK_REPORT',
      ipAddress: dateStr,
    },
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: { id: true, name: true, email: true, role: true, designation: true, department: true, avatar: true },
      },
    },
  });

  if (!record) return null;
  return parseRecordToReport(record, dateStr);
}

/**
 * Gets history of daily reports submitted by a specific user
 */
export async function getUserReportHistory(userId: string, limit: number = 30): Promise<ParsedWorkReport[]> {
  const records = await prisma.auditLog.findMany({
    where: {
      userId,
      action: 'DAILY_WORK_REPORT',
    },
    include: {
      user: {
        select: { id: true, name: true, email: true, role: true, designation: true, department: true, avatar: true },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return records.map(r => parseRecordToReport(r));
}

/**
 * Gets all daily reports for Super Admin with optional filters
 */
export async function getAllDailyReports(params?: {
  date?: string;
  department?: string;
  role?: string;
  search?: string;
  limit?: number;
}): Promise<{
  reports: ParsedWorkReport[];
  missingEmployees: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    designation?: string | null;
    avatar?: string | null;
    loginTime?: string;
  }>;
}> {
  const dateStr = params?.date || getIstDateString();

  const records = await prisma.auditLog.findMany({
    where: {
      action: 'DAILY_WORK_REPORT',
      ...(dateStr ? { ipAddress: dateStr } : {}),
    },
    include: {
      user: {
        select: { id: true, name: true, email: true, role: true, designation: true, department: true, avatar: true },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: params?.limit || 200,
  });

  // Deduplicate records by userId, keeping only the most recent submission per employee
  const seenUserIds = new Set<string>();
  const uniqueRecords: typeof records = [];
  for (const r of records) {
    if (!seenUserIds.has(r.userId)) {
      seenUserIds.add(r.userId);
      uniqueRecords.push(r);
    }
  }

  const reports: ParsedWorkReport[] = uniqueRecords.map(r => parseRecordToReport(r, dateStr));

  // Find employees who attended today but have not submitted a report yet
  const submittedUserIds = new Set(reports.map(r => r.userId));

  let missingEmployees: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    designation?: string | null;
    avatar?: string | null;
    loginTime?: string;
  }> = [];

  try {
    const todayAttendances = await prisma.attendance.findMany({
      where: { date: dateStr },
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true, designation: true, avatar: true },
        },
      },
    });

    missingEmployees = todayAttendances
      .filter(a => a.user && !submittedUserIds.has(a.user.id) && !['super_admin', 'it_admin'].includes(a.user.role))
      .map(a => {
        let formattedLoginTime: string | undefined = undefined;
        if (a.loginTime) {
          try {
            formattedLoginTime = a.loginTime instanceof Date ? a.loginTime.toISOString() : new Date(a.loginTime).toISOString();
          } catch {}
        }
        return {
          id: a.user.id,
          name: a.user.name,
          email: a.user.email,
          role: a.user.role,
          designation: a.user.designation,
          avatar: a.user.avatar,
          loginTime: formattedLoginTime,
        };
      });
  } catch (attErr) {
    console.warn('Unable to query attendances for missing employees:', attErr);
  }

  return { reports, missingEmployees };
}

/**
 * Super Admin submits review/feedback for an employee's report, with optional replyTo
 */
export async function reviewDailyReport(
  reportId: string,
  feedback: string,
  reviewerName: string = 'Super Admin',
  replyTo?: { id: string; senderName: string; text: string } | null
) {
  const record = await prisma.auditLog.findUnique({
    where: { id: reportId },
    include: {
      user: {
        select: { id: true, name: true, email: true, role: true, designation: true, avatar: true },
      },
    },
  });

  if (!record) throw new Error('Report not found');

  let meta: any = {};
  try {
    meta = JSON.parse(record.details);
  } catch {}

  let messages: ChatMessage[] = Array.isArray(meta.messages) ? meta.messages : [];
  if (messages.length === 0 && (meta.reportText || meta.tasksCompleted)) {
    messages.push({
      id: `legacy-${record.id}-1`,
      sender: 'employee',
      senderName: record.userName,
      senderAvatar: record.user?.avatar,
      text: meta.reportText || meta.tasksCompleted,
      timestamp: meta.submittedAt || (record.createdAt instanceof Date ? record.createdAt.toISOString() : new Date().toISOString()),
      hours: Number(meta.workedHours) || 7.0,
      replyTo: null,
    });
  }

  // Append Admin reply into chat messages with replyTo!
  messages.push({
    id: `admin-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    sender: 'admin',
    senderName: reviewerName,
    text: feedback,
    timestamp: new Date().toISOString(),
    replyTo: replyTo || null,
  });

  meta.messages = messages;
  meta.status = 'reviewed';
  meta.adminFeedback = feedback;
  meta.reviewedBy = reviewerName;
  meta.reviewedAt = new Date().toISOString();

  const updated = await prisma.auditLog.update({
    where: { id: reportId },
    data: {
      details: JSON.stringify(meta),
    },
  });

  // Notify the employee that their report was reviewed
  try {
    await prisma.notification.create({
      data: {
        userId: record.userId,
        title: 'Daily Report Reviewed',
        message: `${reviewerName} responded to your daily report for ${record.ipAddress}: "${feedback}"`,
        type: 'info',
      },
    });
  } catch {}

  return parseRecordToReport({ ...updated, user: record.user }, record.ipAddress || undefined);
}
