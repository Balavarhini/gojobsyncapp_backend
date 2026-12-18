import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileBridge';

const DEFAULT_SETTINGS = {
  notificationsEnabled: true,
  jobAlerts: true,
  applicationUpdates: true,
  biometricEnabled: false,
  language: 'English',
};

function parseSettings(raw?: string | null) {
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function GET(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: who.id },
    select: {
      profileVisible: true,
      twoFactorEnabled: true,
      twoFactorMethod: true,
      settingsJson: true,
      lastLoginAt: true,
      lastLogoutAllAt: true,
      email: true,
      phone: true,
    },
  });
  if (!account) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  return NextResponse.json({
    profileVisible: account.profileVisible,
    twoFactorEnabled: account.twoFactorEnabled,
    twoFactorMethod: account.twoFactorMethod,
    settings: parseSettings(account.settingsJson),
    lastLoginAt: account.lastLoginAt,
    lastLogoutAllAt: account.lastLogoutAllAt,
  });
}

export async function PUT(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const body = await req.json().catch(() => ({}));
  const current = await (prisma as any).candidateAccount.findUnique({
    where: { id: who.id },
    select: { settingsJson: true, profileVisible: true },
  });
  if (!current) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const prev = parseSettings(current.settingsJson);
  const nextSettings = {
    ...prev,
    ...(typeof body.notificationsEnabled === 'boolean' ? { notificationsEnabled: body.notificationsEnabled } : {}),
    ...(typeof body.jobAlerts === 'boolean' ? { jobAlerts: body.jobAlerts } : {}),
    ...(typeof body.applicationUpdates === 'boolean' ? { applicationUpdates: body.applicationUpdates } : {}),
    ...(typeof body.hrMessages === 'boolean' ? { hrMessages: body.hrMessages } : {}),
    ...(typeof body.emailNotifications === 'boolean' ? { emailNotifications: body.emailNotifications } : {}),
    ...(typeof body.twoFactorEnabled === 'boolean' ? { twoFactorEnabled: body.twoFactorEnabled } : {}),
    ...(typeof body.biometricEnabled === 'boolean' ? { biometricEnabled: body.biometricEnabled } : {}),
    ...(typeof body.language === 'string' && body.language.trim() ? { language: body.language.trim() } : {}),
  };

  const updated = await (prisma as any).candidateAccount.update({
    where: { id: who.id },
    data: {
      settingsJson: JSON.stringify(nextSettings),
      ...(typeof body.profileVisible === 'boolean' ? { profileVisible: body.profileVisible } : {}),
    },
    select: { profileVisible: true, settingsJson: true },
  });

  return NextResponse.json({
    profileVisible: updated.profileVisible,
    settings: parseSettings(updated.settingsJson),
  });
}

