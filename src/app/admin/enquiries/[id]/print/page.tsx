import { notFound, redirect } from 'next/navigation';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { PrintButton } from '@/components/admin/PrintButton';

export default async function EnquiryPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.salesOrAdmin)) {
    redirect('/admin/login');
  }

  const { id } = await params;
  const supabase = createSupabaseAdminClient();
  if (!supabase) notFound();

  const { data: rfq } = await supabase
    .from('rfq_inquiries')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (!rfq) notFound();

  const rows: [string, string][] = [
    ['Reference', rfq.reference_code],
    ['Status', String(rfq.status).replace(/_/g, ' ').toUpperCase()],
    ['Submitted', new Date(rfq.created_at).toUTCString()],
    ['Company Name', rfq.company_name],
    ['Contact Person', rfq.contact_name],
    ['Business Email', rfq.email],
    ['Phone / WhatsApp', rfq.phone || '—'],
    ['Destination Country', rfq.country],
    ['Destination Port', rfq.destination_port || '—'],
    [
      'Products',
      Array.isArray(rfq.products_of_interest)
        ? rfq.products_of_interest.join(', ')
        : '—',
    ],
    ['Quantity', [rfq.quantity, rfq.unit].filter(Boolean).join(' ') || '—'],
    ['Incoterms', rfq.incoterms || '—'],
    ['Packaging', rfq.packaging_preference || '—'],
    ['EC / Moisture / Grade', rfq.specification_notes || '—'],
    ['Sample Requested', rfq.sample_requested ? 'Yes' : 'No'],
    ['Additional Notes', rfq.message || '—'],
    ['Internal Notes', rfq.internal_notes || '—'],
  ];

  return (
    <div className="min-h-screen bg-ivory p-8 text-obsidian print:bg-white print:p-0">
      <div className="mx-auto max-w-3xl rounded-2xl border border-gold/40 bg-white p-10 shadow-sm print:border-0 print:shadow-none">
        <div className="flex items-start justify-between gap-4 border-b-2 border-obsidian pb-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-gold-600">
              SSS &amp; COMPANY · SSS Coir
            </p>
            <h1 className="mt-2 font-serif text-3xl text-obsidian">
              Enquiry Sheet
            </h1>
            <p className="mt-1 font-mono text-sm text-obsidian/70">
              {rfq.reference_code}
            </p>
          </div>
          <PrintButton />
        </div>

        <table className="mt-6 w-full border-collapse text-sm">
          <tbody>
            {rows.map(([label, val]) => (
              <tr key={label} className="border-b border-forest/10">
                <th className="w-1/3 py-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-forest/70">
                  {label}
                </th>
                <td className="py-3 text-obsidian whitespace-pre-line">{val}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="mt-8 border-t border-forest/10 pt-4 text-center text-xs text-obsidian/55">
          SSS &amp; COMPANY (SSS Coir) · Pollachi, Tamil Nadu, India · info@ssscoir.com · +91 99766 44440
        </p>
      </div>
    </div>
  );
}
