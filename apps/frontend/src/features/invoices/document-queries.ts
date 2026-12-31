import { bearer, identityClient } from '@v-inveztor/account/lib/identity';

export async function listInvoiceDocuments(access: string, invoiceId: string, cursor?: string) {
  try {
    const { data, response } = await identityClient().GET('/invoices/{invoiceId}/documents', {
      headers: bearer(access),
      params: { path: { invoiceId }, query: { cursor } },
    });
    return {
      result: response.status === 200 && data?.success ? data.data : undefined,
      status: response.status,
    };
  } catch {
    return { status: 503 };
  }
}
