import { redirect } from 'next/navigation';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { PrintButton } from '@/components/admin/PrintButton';

export default async function ReportsPrintPage() {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.salesOrAdmin)) {
    redirect('/admin/login');
  }

  const supabase = createSupabaseAdminClient();
  const [rfqsRes, distRes, custRes] = supabase
    ? await Promise.all([
        supabase.from('rfq_inquiries').select('country, status, products_of_interest, created_at'),
        supabase.from('distributor_registrations').select('id, status, country, created_at'),
        supabase.from('customers').select('id, status'),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];

  const rfqs = rfqsRes.data ?? [];
  const dists = distRes.data ?? [];
  const customers = custRes.data ?? [];

  const countryMap = new Map<string, number>();
  rfqs.forEach((r) => {
    const k = String(r.country || 'Unknown');
    countryMap.set(k, (countryMap.get(k) || 0) + 1);
  });
  const byCountry = Array.from(countryMap.entries()).sort((a, b) => b[1] - a[1]);

  return (
    <div className="min-h-screen bg-ivory p-8 text-obsidian print:bg-white print:p-0">
      <div className="mx-auto max-w-3xl rounded-2xl border border-gold/40 bg-white p-10 print:border-0">
        <div className="flex items-start justify-between border-b-2 border-obsidian pb-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-gold-600">
              SSS &amp; COMPANY · SSS Coir
            </p>
            <h1 className="mt-2 font-serif text-3xl text-obsidian">
              Enquiry &amp; CRM Report
            </h1>
            <p className="mt-1 text-xs text-obsidian/60">
              Generated {new Date().toUTCString()} · Live database figures
            </p>
          </div>
          <PrintButton />
        </div>

        <div className="mt-8 grid grid-cols-3 gap-4">
          <div className="rounded-xl border border-forest/15 p-4">
            <p className="text-[10px] uppercase tracking-widest text-obsidian/60">Total RFQs</p>
            <p className="mt-1 font-serif text-3xl">{rfqs.length}</p>
          </div>
          <div className="rounded-xl border border-forest/15 p-4">
            <p className="text-[10px] uppercase tracking-widest text-obsidian/60">Distributors</p>
            <p className="mt-1 font-serif text-3xl">{dists.length}</p>
          </div>
          <div className="rounded-xl border border-forest/15 p-4">
            <p className="text-[10px] uppercase tracking-widest text-obsidian/60">CRM Customers</p>
            <p className="mt-1 font-serif text-3xl">{customers.length}</p>
          </div>
        </div>

        <h2 className="mt-8 font-serif text-xl text-obsidian">Enquiries by Country</h2>
        {byCountry.length === 0 ? (
          <p className="mt-2 text-sm text-obsidian/60">No enquiries recorded yet.</p>
        ) : (
          <table className="mt-3 w-full border-collapse text-sm">
            <tbody>
              {byCountry.map(([country, cnt]) => (
                <tr key={country} className="border-b border-forest/10">
                  <td className="py-2">{country}</td>
                  <td className="py-2 text-right font-mono font-semibold">{cnt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
