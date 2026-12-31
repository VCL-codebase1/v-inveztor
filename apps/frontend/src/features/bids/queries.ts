import { bearer, identityClient } from '@v-inveztor/account/lib/identity';

export async function listInvoiceBids(access: string, invoiceId: string, cursor?: string) {
  try {
    const { data, response } = await identityClient().GET('/invoices/{invoiceId}/bids', {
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

export async function getBid(access: string, bidId: string) {
  try {
    const { data, response } = await identityClient().GET('/bids/{bidId}', {
      headers: bearer(access),
      params: { path: { bidId } },
    });
    return {
      result: response.status === 200 && data?.success ? data.data : undefined,
      status: response.status,
    };
  } catch {
    return { status: 503 };
  }
}
