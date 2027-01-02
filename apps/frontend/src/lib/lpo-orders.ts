import { identityClient, bearer } from '@v-inveztor/account/lib/identity';
import { toRow } from '../components/lpo/orders';

export async function listPurchaseOrders(access: string, cursor?: string, status?: string) {
  try {
    const { data, response } = await identityClient().GET('/purchase-orders', {
      headers: bearer(access),
      params: { query: { cursor, status } },
    });
    if (!data?.success) return { status: response.status };
    const { purchaseOrders, page } = data.data;
    return {
      status: response.status,
      rows: purchaseOrders.map(toRow),
      next: page.hasMore ? page.nextCursor : null,
    };
  } catch {
    return { status: 503 };
  }
}

export async function getPurchaseOrder(access: string, purchaseOrderId: string) {
  try {
    const { data, response } = await identityClient().GET('/purchase-orders/{purchaseOrderId}', {
      headers: bearer(access),
      params: { path: { purchaseOrderId } },
    });
    return { status: response.status, order: data?.success ? data.data : undefined };
  } catch {
    return { status: 503 };
  }
}
