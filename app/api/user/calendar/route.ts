import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Fetch Tasks
    const tasks = await prisma.dailyTask.findMany({
      where: {
        OR: [
          { creatorId: userId },
          { assigneeId: userId }
        ]
      }
    });

    // Fetch Leaves
    const leaves = await prisma.leaveRequest.findMany({
      where: { userId }
    });

    // Fetch Scheduled Meetings
    const meetings = await prisma.meeting.findMany({
      orderBy: { date: 'asc' }
    });

    // Fetch Interviews
    const interviews = await prisma.interview.findMany({
      where: { interviewerId: userId },
      include: {
        candidate: { select: { name: true } },
        requirement: { select: { title: true } }
      }
    });

    // Unify data
    const events: any[] = [];

    tasks.forEach(task => {
      events.push({
        id: `task_${task.id}`,
        dbId: task.id,
        type: 'task',
        title: task.text,
        date: task.createdAt, // Since daily tasks don't have a specific scheduled date in the schema, we use createdAt or map it to today
        status: task.completed ? 'completed' : 'pending',
        priority: task.priority
      });
    });

    leaves.forEach(leave => {
      // Handle start and end date ranges
      const start = new Date(leave.startDate);
      const end = new Date(leave.endDate);
      
      // Push an event for each day of the leave
      let current = new Date(start);
      while (current <= end) {
        events.push({
          id: `leave_${leave.id}_${current.getTime()}`,
          dbId: leave.id,
          type: 'leave',
          title: `Leave: ${leave.reason}`,
          date: new Date(current),
          status: leave.status,
          details: {
            reason: leave.reason,
            startDate: leave.startDate,
            endDate: leave.endDate
          }
        });
        current.setDate(current.getDate() + 1);
      }
    });

    // Map Meetings
    meetings.forEach(meeting => {
      events.push({
        id: `meet_${meeting.id}`,
        dbId: meeting.id,
        type: 'meeting',
        title: meeting.title.startsWith('Meeting') ? meeting.title : `Meeting: ${meeting.title}`,
        date: new Date(meeting.date),
        status: meeting.status || 'scheduled',
        details: {
          title: meeting.title,
          participants: meeting.participants,
          notes: meeting.notes,
          time: meeting.time
        }
      });
    });

    // Map Interviews as Meeting Schedules
    interviews.forEach(interview => {
      // scheduledAt is a string, assuming ISO or valid date string
      events.push({
        id: `int_${interview.id}`,
        dbId: interview.id,
        type: 'meeting',
        title: `Meeting (Interview): ${interview.candidate?.name || 'Candidate'} - ${interview.requirement?.title || 'Role'}`,
        date: new Date(interview.scheduledAt),
        status: interview.status,
        details: {
          candidateName: interview.candidate?.name,
          jobTitle: interview.requirement?.title,
          duration: interview.duration,
          type: interview.type
        }
      });
    });

    return NextResponse.json(events);
  } catch (error) {
    console.error('Error fetching calendar events:', error);
    return NextResponse.json({ error: 'Failed to fetch calendar events' }, { status: 500 });
  }
}
