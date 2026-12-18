import { prisma } from '@/lib/db';

export async function getEmployerInterviewScope(employerId: string) {
  const employer = await prisma.employer.findUnique({
    where: { id: employerId },
    select: { id: true, email: true, companyName: true },
  });
  if (!employer) return null;

  const conditions = [
    ...(employer.email ? [{ email: { equals: employer.email.trim(), mode: 'insensitive' as const } }] : []),
    ...(employer.companyName ? [{ companyName: { equals: employer.companyName.trim(), mode: 'insensitive' as const } }] : []),
  ];
  const clients = conditions.length
    ? await prisma.client.findMany({ where: { OR: conditions }, select: { id: true } })
    : [];
  return { employer, clientIds: clients.map(({ id }) => id) };
}

export async function employerOwnsRequirement(employerId: string, requirementId: string) {
  const scope = await getEmployerInterviewScope(employerId);
  if (!scope || scope.clientIds.length === 0) return false;
  const requirement = await prisma.jobRequirement.findFirst({
    where: { id: requirementId, clientId: { in: scope.clientIds } },
    select: { id: true },
  });
  return Boolean(requirement);
}
