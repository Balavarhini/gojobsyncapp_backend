import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { prisma } from '@/lib/db';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(req: NextRequest) {
  try {
    const { candidateId, formData } = await req.json();

    if (!candidateId) {
      return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
    }

    // Guard: check that candidate has paid and has remaining usage
    const account = await (prisma as any).candidateAccount.findUnique({
      where: { id: candidateId },
      include: {
        subscriptions: { where: { status: 'active' } },
        megaJobFairRegistrations: { where: { paymentStatus: 'paid' } },
      },
    });

    const isJobFairOrPackagePaid = Boolean(
      account?.hasResumePackage ||
      (account?.megaJobFairRegistrations && account.megaJobFairRegistrations.length > 0)
    );

    const subs = account?.subscriptions || [];
    let activeSub = null;
    let featIndex = -1;
    let newFeatString = '';

    for (const sub of subs) {
      const feats = JSON.parse(sub.features || '[]');
      const fIdx = feats.findIndex((f: string) => f.startsWith('__FEAT__:resume:'));
      if (fIdx !== -1) {
        const parts = feats[fIdx].split(':');
        let expiry = 0;
        let attempts = 0;
        let used = 0;
        parts.forEach((p: string) => {
          if (p.startsWith('expiry=')) expiry = Number(p.split('=')[1]);
          if (p.startsWith('attempts=')) attempts = Number(p.split('=')[1]);
          if (p.startsWith('used=')) used = Number(p.split('=')[1]);
        });

        if (Date.now() < expiry && used < attempts) {
          activeSub = sub;
          featIndex = fIdx;
          // Increment used count
          const updatedParts = parts.map((p: string) => p.startsWith('used=') ? `used=${used + 1}` : p);
          feats[fIdx] = updatedParts.join(':');
          newFeatString = JSON.stringify(feats);
          break;
        }
      }
    }

    if (!activeSub && !isJobFairOrPackagePaid) {
      return NextResponse.json({ error: 'Resume package expired or limit reached. Please purchase a new package.' }, { status: 403 });
    }

    // Update the subscription usage if applicable
    if (activeSub && newFeatString) {
      await (prisma as any).candidateSubscription.update({
        where: { id: activeSub.id },
        data: { features: newFeatString }
      });
    }

    // Build resume text for Gemini
    const resumeText = `
Name: ${formData.name}
Email: ${formData.email}
Phone: ${formData.phone}
Location: ${formData.location}
LinkedIn: ${formData.linkedin}

PROFESSIONAL SUMMARY:
${formData.summary}

WORK EXPERIENCE:
${formData.experience.map((e: any) => `${e.role} at ${e.company} (${e.duration})\n${e.description}`).join('\n\n')}

EDUCATION:
${formData.education.map((e: any) => `${e.degree} — ${e.institution} (${e.year}) — ${e.grade}`).join('\n')}

SKILLS:
${formData.skills.join(', ')}
    `.trim();

    const prompt = `
You are an expert ATS (Applicant Tracking System) resume analyst specialising in American job market standards (Taleo, Workday, Greenhouse, Lever, iCIMS).

Analyse the following resume against ATS best practices and return ONLY a valid JSON object (no markdown, no extra text).

Resume:
---
${resumeText}
---

Return this exact JSON structure:
{
  "score": <integer 0-100, where 90+ means excellent ATS compatibility>,
  "strengths": [<3-5 specific positive observations about this resume>],
  "improvements": [<3-5 specific, actionable improvements to increase ATS score>],
  "keywords": [<5-10 strong ATS keywords found in this resume>]
}

Scoring criteria:
- Contact info completeness (10 pts)
- Professional summary quality and keyword density (20 pts)
- Work experience: action verbs, quantifiable achievements, relevant keywords (30 pts)
- Education section completeness (10 pts)
- Skills section: relevance, quantity (3-10 skills), industry keywords (20 pts)
- Formatting signals: no special characters, clean structure (10 pts)

Be specific and professional. Give score between 72-94 for typical resumes.
`;

    let parsed: any;
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      let rawText = '';

      // Try 3 times
      for (let i = 0; i < 3; i++) {
        try {
          const result = await model.generateContent(prompt);
          rawText = result.response.text().trim();
          break;
        } catch (e) {
          if (i === 2) throw e;
          await new Promise(resolve => setTimeout(resolve, 1500));
        }
      }

      // Strip markdown code blocks if present
      const jsonMatch = rawText.match(/\{[\s\S]+\}/);
      if (!jsonMatch) {
        throw new Error('AI returned invalid response');
      }
      parsed = JSON.parse(jsonMatch[0]);

      if (!parsed.score || !parsed.strengths) throw new Error('Invalid JSON structure');

    } catch (apiError) {
      console.warn('[resume/analyze] AI failed, falling back to heuristic:', apiError);

      // Strict fallback heuristic scoring — reflects real data quality
      let fallbackScore = 0;
      const fStrengths: string[] = [];
      const fImprovements: string[] = [];
      const fKeywords: string[] = [];

      const d = formData;

      // Contact completeness (15 pts)
      if (d.name?.trim()) fallbackScore += 3;
      if (d.email?.trim()) fallbackScore += 3;
      if (d.phone?.trim()) fallbackScore += 3;
      if (d.location?.trim()) fallbackScore += 3;
      if (d.linkedin?.trim()) { fallbackScore += 3; fStrengths.push("Included LinkedIn profile"); }
      else fImprovements.push("Add a LinkedIn URL — required by most ATS systems");

      // Professional summary (20 pts)
      const summaryLen = d.summary?.trim().length || 0;
      if (summaryLen >= 150) { fallbackScore += 20; fStrengths.push("Comprehensive professional summary"); }
      else if (summaryLen >= 80) { fallbackScore += 12; fImprovements.push("Expand your summary to at least 150 characters with key skills and achievements"); }
      else if (summaryLen >= 30) { fallbackScore += 6; fImprovements.push("Professional summary is too short — be more detailed"); }
      else { fImprovements.push("Add a professional summary — it's critical for ATS"); }

      // Work experience (30 pts)
      const hasExp = d.experience?.length > 0 && d.experience[0].company?.trim();
      if (hasExp) {
        fallbackScore += 10; fStrengths.push("Work experience is listed");
        const hasRole = d.experience[0].role?.trim();
        const hasDuration = d.experience[0].duration?.trim();
        if (hasRole) fallbackScore += 5;
        if (hasDuration) fallbackScore += 3;
        let hasNumbers = false;
        let hasActionVerbs = false;
        const actionVerbs = ['led', 'built', 'improved', 'managed', 'developed', 'designed', 'created', 'reduced', 'increased', 'delivered'];
        d.experience.forEach((e: any) => {
          if (/\d/.test(e.description || '')) hasNumbers = true;
          if (actionVerbs.some(v => (e.description || '').toLowerCase().includes(v))) hasActionVerbs = true;
        });
        if (hasNumbers) { fallbackScore += 7; fStrengths.push("Used metrics/numbers in experience"); }
        else fImprovements.push("Add quantifiable metrics (%, $, numbers) to experience");
        if (hasActionVerbs) { fallbackScore += 5; fStrengths.push("Used strong action verbs in experience"); }
        else fImprovements.push("Start bullet points with action verbs like Led, Built, Improved");
      } else {
        fImprovements.push("Add at least one work experience — critical for ATS scoring");
      }

      // Education (10 pts)
      const hasEdu = d.education?.length > 0 && d.education[0].degree?.trim();
      if (hasEdu) {
        fallbackScore += 6;
        if (d.education[0].grade?.trim()) fallbackScore += 4;
      } else {
        fImprovements.push("Add your education details");
      }

      // Skills (20 pts)
      const skillCount = d.skills?.length || 0;
      if (skillCount >= 8) { fallbackScore += 20; fStrengths.push("Strong technical skills section"); fKeywords.push(...d.skills.slice(0, 8)); }
      else if (skillCount >= 5) { fallbackScore += 13; fImprovements.push("Add more skills — aim for 8+ to improve ATS matching"); fKeywords.push(...d.skills); }
      else if (skillCount >= 3) { fallbackScore += 6; fImprovements.push("Add more relevant skills — you only have " + skillCount); fKeywords.push(...d.skills); }
      else { fImprovements.push("Add at least 5 technical skills relevant to your target role"); }

      // GitHub bonus (5 pts)
      if (d.github?.trim()) { fallbackScore += 5; fStrengths.push("GitHub profile included"); }

      // Penalise if description is very thin
      if (d.experience?.every((e: any) => (e.description || '').trim().length < 50)) {
        fallbackScore = Math.max(0, fallbackScore - 10);
        fImprovements.push("Add detailed descriptions for each experience entry");
      }

      parsed = {
        score: Math.min(94, Math.max(10, fallbackScore)),
        strengths: fStrengths.length > 0 ? fStrengths : ["Resume submitted for analysis"],
        improvements: fImprovements.length > 0 ? fImprovements : ["Tailor keywords for specific roles"],
        keywords: fKeywords.length > 0 ? fKeywords : ["Professional"]
      };
    }

    const { score, strengths, improvements, keywords } = parsed;

    // Save score + feedback to DB
    await (prisma as any).candidateAccount.update({
      where: { id: candidateId },
      data: {
        atsScore: Number(score),
        atsFeedback: JSON.stringify({ strengths, improvements, keywords }),
      },
    });

    return NextResponse.json({ score, strengths, improvements, keywords });
  } catch (error: any) {
    console.error('[resume/analyze]', error);
    return NextResponse.json({ error: 'Analysis failed: ' + error.message }, { status: 500 });
  }
}
