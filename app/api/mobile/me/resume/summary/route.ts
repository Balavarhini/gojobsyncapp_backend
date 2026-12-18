import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileBridge';
import { classifyResumeText, extractTextFromFile, StructuredResumeResult } from '@/lib/resumeParser';
import { downloadPdfFromSupabaseStorage } from '@/lib/supabaseStorage';

function buildGroundedExtractiveSummary(
  parsed: StructuredResumeResult,
  savedProfile: {
    headline?: string | null;
    experience?: string | null;
    skillNames: string[];
    educations: Array<{ degree: string; specialization?: string | null; institutionName: string }>;
    experiences: Array<{ jobTitle: string; companyName: string; jobDescription?: string | null }>;
  }
): string {
  const parts: string[] = [];

  const role =
    parsed.headline ||
    parsed.work_experience[0]?.designation ||
    savedProfile.headline ||
    savedProfile.experiences[0]?.jobTitle ||
    '';

  const expLabel =
    parsed.total_experience ||
    (/\bfresher\b/i.test(savedProfile.experience || '') ? 'Fresher' : '');

  if (role && expLabel) {
    parts.push(
      expLabel === 'Fresher'
        ? `Motivated ${role} and entry-level candidate.`
        : `${role} with ${expLabel} of professional experience.`
    );
  } else if (role) {
    parts.push(`${role} with a strong foundation in modern workflows and delivery.`);
  } else if (expLabel) {
    parts.push(
      expLabel === 'Fresher'
        ? 'Entry-level candidate seeking opportunities to apply academic and technical training.'
        : `Professional with ${expLabel} of industry experience.`
    );
  }

  const rolesList =
    parsed.work_experience.length > 0
      ? parsed.work_experience
          .slice(0, 2)
          .map((w) => [w.designation, w.company_name].filter(Boolean).join(' at '))
          .filter(Boolean)
      : savedProfile.experiences
          .slice(0, 2)
          .map((w) => [w.jobTitle, w.companyName].filter(Boolean).join(' at '))
          .filter(Boolean);

  if (rolesList.length > 0) {
    parts.push(`Background includes experience as ${rolesList.join(' and ')}.`);
  }

  const combinedSkills = Array.from(
    new Set([...(parsed.skills || []), ...savedProfile.skillNames].filter(Boolean))
  );
  if (combinedSkills.length > 0) {
    parts.push(`Core skills include ${combinedSkills.slice(0, 8).join(', ')}.`);
  }

  const edu = parsed.education[0];
  if (edu?.qualification) {
    const eduText = [
      edu.qualification,
      edu.specialization ? `in ${edu.specialization}` : '',
      edu.institution ? `from ${edu.institution}` : '',
    ]
      .filter(Boolean)
      .join(' ');
    parts.push(`Holds ${eduText}.`);
  } else if (savedProfile.educations[0]?.degree) {
    const se = savedProfile.educations[0];
    const eduText = [
      se.degree,
      se.specialization ? `in ${se.specialization}` : '',
      se.institutionName ? `from ${se.institutionName}` : '',
    ]
      .filter(Boolean)
      .join(' ');
    parts.push(`Holds ${eduText}.`);
  }

  const achievement = parsed.work_experience.find((w) => w.achievements)?.achievements;
  if (achievement) {
    const cleanAch = achievement.split(/[.!?]/)[0]?.trim();
    if (cleanAch && cleanAch.length > 12) {
      parts.push(`Key highlight: ${cleanAch}.`);
    }
  }

  return parts.join(' ').trim().slice(0, 950);
}

export async function POST(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const latest = await (prisma as any).candidateResume.findFirst({
    where: { candidateAccountId: who.id },
    orderBy: { uploadedAt: 'desc' },
    select: {
      fileName: true,
      storageKey: true,
    },
  });

  if (!latest?.storageKey) {
    return NextResponse.json(
      { error: 'Please upload a PDF resume first before generating a profile summary.' },
      { status: 400 }
    );
  }

  const buffer = await downloadPdfFromSupabaseStorage(latest.storageKey);
  if (!buffer) {
    return NextResponse.json(
      { error: 'Uploaded PDF resume could not be accessed.' },
      { status: 404 }
    );
  }

  const { text, scanned } = await extractTextFromFile(buffer, 'pdf');
  if (scanned || !text.trim()) {
    return NextResponse.json(
      {
        error:
          'This PDF appears to be scanned or image-based with no readable text. Please upload a text-based PDF or write your summary manually.',
      },
      { status: 400 }
    );
  }

  const parsed = classifyResumeText(text, false);

  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: who.id },
    include: {
      skillItems: { select: { skillName: true } },
      educations: {
        orderBy: { yearOfPassing: 'desc' },
        select: { degree: true, specialization: true, institutionName: true },
      },
      experiences: {
        orderBy: [{ currentlyWorking: 'desc' }, { startDate: 'desc' }],
        select: { jobTitle: true, companyName: true, jobDescription: true },
      },
    },
  });

  const savedProfile = {
    headline: account?.headline || null,
    experience: account?.experience || null,
    skillNames: (account?.skillItems || []).map((s: any) => s.skillName),
    educations: account?.educations || [],
    experiences: account?.experiences || [],
  };

  let summary = '';
  let provider: 'gemini' | 'extractive' = 'extractive';

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  if (apiKey) {
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      const prompt = [
        'You are a career profile assistant for GoJobSync.',
        'Write a concise, factual 3-to-4 sentence professional profile summary for this candidate.',
        'STRICT RULES:',
        '- Use ONLY facts explicitly present in the extracted resume text or candidate-approved profile below.',
        '- Do NOT invent years of experience, companies, job titles, degrees, certifications, or achievements.',
        '- If any detail (like total years or achievements) is missing, omit it naturally without guessing.',
        '- Highlight professional background, total experience (only if supported), key technical & soft skills, previous roles, achievements (if any), and career specialization.',
        '- Return plain text only (no markdown bullets or headings), max 850 characters.',
        '',
        `Extracted Resume Structured Data: ${JSON.stringify({
          headline: parsed.headline,
          total_experience: parsed.total_experience,
          skills: parsed.skills,
          work_experience: parsed.work_experience,
          education: parsed.education,
          certifications: parsed.certifications,
          projects: parsed.projects,
        })}`,
        '',
        `Resume Raw Text Excerpt:\n${text.slice(0, 6000)}`,
      ].join('\n');

      const result = await model.generateContent(prompt);
      const aiText = result.response.text()?.trim();
      if (aiText && aiText.length >= 25) {
        summary = aiText.slice(0, 950);
        provider = 'gemini';
      }
    } catch (err) {
      console.error('Gemini summary generation fallback:', err);
    }
  }

  if (!summary) {
    summary = buildGroundedExtractiveSummary(parsed, savedProfile);
  }

  if (!summary) {
    return NextResponse.json(
      { error: 'Not enough structured information could be extracted from your PDF to generate a summary.' },
      { status: 400 }
    );
  }

  return NextResponse.json({
    summary,
    provider,
    extractedHighlights: {
      totalExperience: parsed.total_experience || null,
      skillsCount: parsed.skills.length,
      experienceCount: parsed.work_experience.length,
      educationCount: parsed.education.length,
    },
  });
}

