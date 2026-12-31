import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { retryDeliveryLog } from '@/lib/notifications/outbox';
import { writeAuditLog } from '@/lib/security/audit';

const retrySchema = z.object({ id: z.string().uuid() });

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.superOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const parsed = retrySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid log id' }, { status: 400 });
  }

  const result = await retryDeliveryLog(parsed.data.id);
  await writeAuditLog({
    session,
    action: 'retry_notification',
    resourceType: 'notification_delivery_logs',
    resourceId: parsed.data.id,
    changes: { status: result.status, ok: result.ok },
  });

  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
