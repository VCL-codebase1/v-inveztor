import { bearer, identityClient } from '../../lib/identity';

export async function listInvoices(access: string, query: { cursor?: string; status?: string }) {
  try {
    const { data, response } = await identityClient().GET('/invoices', {
      headers: bearer(access),
      params: { query },
    });
    return {
      invoiceList: response.status === 200 && data?.success ? data.data : undefined,
      status: response.status,
    };
  } catch {
    return { status: 503 };
  }
}

export async function getInvoice(access: string, invoiceId: string) {
  try {
    const { data, response } = await identityClient().GET('/invoices/{invoiceId}', {
      headers: bearer(access),
      params: { path: { invoiceId } },
    });
    return {
      invoice: response.status === 200 && data?.success ? data.data : undefined,
      status: response.status,
    };
  } catch {
    return { status: 503 };
  }
}
