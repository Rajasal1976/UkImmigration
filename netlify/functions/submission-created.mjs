// Sends every application from this website's forms to the Unique Visa Services back office
// (www.uvsuk.co.uk/office/), where it appears with its answers and documents, ready to file and invoice.
//
// Netlify runs this automatically every time a form is submitted (the file name "submission-created"
// is what tells Netlify to do that). The form itself is still saved in Netlify Forms as before.
//
// Setup (once): in Netlify › Site configuration › Environment variables add OFFICE_LINK_KEY with the
// same long password as OFFICE_LINK_KEY on the uvsuk.co.uk site, then redeploy. Until it's set,
// nothing is sent and the forms work exactly as before.
const SITE = 'ukimmigrationadvisor.co.uk';
const OFFICE = process.env.OFFICE_URL || 'https://www.uvsuk.co.uk';

export const handler = async (event) => {
  try {
    const key = process.env.OFFICE_LINK_KEY;
    if (!key) { console.log('Not sent to the back office: OFFICE_LINK_KEY isn’t set'); return { statusCode: 200, body: 'Not linked' }; }
    const payload = JSON.parse(event.body || '{}')?.payload || {};
    const data = payload.data || {};
    if (!data.reference) return { statusCode: 200, body: 'No reference' };
    // Only real applications from the live site (not test copies of it)
    try { if (new URL(String(data.referrer || '')).hostname.includes('--')) return { statusCode: 200, body: 'Preview' }; } catch {}
    const res = await fetch(`${OFFICE}/office/api/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Office': '1', 'X-Office-Link': key },
      body: JSON.stringify({ site: SITE, data: { ...data, 'form-name': data['form-name'] || payload.form_name || '' }, sub: { id: payload.id, created_at: payload.created_at } }),
    });
    if (!res.ok) console.error(`Back office answered ${res.status}: ${await res.text()}`);
    return { statusCode: 200, body: 'Sent' };
  } catch (e) {
    // Never block the submission itself: it's already saved in Netlify
    console.error('Sending to the back office failed:', e.message);
    return { statusCode: 200, body: 'Failed' };
  }
};
