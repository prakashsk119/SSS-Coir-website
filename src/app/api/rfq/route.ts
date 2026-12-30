import { NextResponse } from 'next/server';
import { rfqSchema } from '@/lib/validation/rfq';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { sendRfqEmails } from '@/lib/email/send-rfq';
import { generateReferenceCode } from '@/lib/utils';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = rfqSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Validation failed. Please check required fields.',
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Honeypot triggered — respond 200 silently without storing spam
    if (data.website && data.website.length > 0) {
      return NextResponse.json({
        ok: true,
        referenceCode: generateReferenceCode(),
      });
    }

    const referenceCode = generateReferenceCode('SSS');

    // Store in Supabase if configured
    let savedToDb = false;
    const supabase = createSupabaseAdminClient() || (await createSupabaseServerClient());
    if (supabase) {
      const { error } = await supabase.from('rfq_inquiries').insert({
        reference_code: referenceCode,
        company_name: data.companyName,
        contact_name: data.contactName,
        email: data.email,
        phone: data.phone || null,
        country: data.country,
        destination_port: data.destinationPort || null,
        products_of_interest: data.productsOfInterest,
        quantity: data.quantity || null,
        unit: data.unit || null,
        incoterms: data.incoterms || null,
        packaging_preference: data.packagingPreference || null,
        specification_notes: data.specificationNotes || null,
        sample_requested: data.sampleRequested,
        message: data.message || null,
        locale: data.locale || 'en',
        source_page: data.sourcePage || '/contact',
        status: 'new',
      });
      if (!error) {
        savedToDb = true;
      } else {
        console.error('[RFQ] Supabase insert error:', error.message);
      }
    }

    // Attempt email delivery (Resend or SMTP)
    const mailResult = await sendRfqEmails(referenceCode, data);
    if (!mailResult.sent && mailResult.provider !== 'none') {
      console.error('[RFQ] Email delivery error:', mailResult.error);
    }

    return NextResponse.json({
      ok: true,
      referenceCode,
      savedToDb,
      emailSent: mailResult.sent,
    });
  } catch (err) {
    console.error('[RFQ] Unexpected error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to process your inquiry at this moment.' },
      { status: 500 }
    );
  }
}
