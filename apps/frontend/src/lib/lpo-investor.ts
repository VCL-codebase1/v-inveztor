import { bearer, identityClient } from '@v-inveztor/account/lib/identity';

export async function loadInvestorRecords(access: string, section: string, cursor?: string) {
  const client = identityClient(),
    headers = bearer(access);
  const options = { headers, params: { query: { cursor } } };
  switch (section) {
    case 'kyc':
    case 'documents':
      return client.GET('/verification/submissions', options);
    case 'opportunities':
      return client.GET('/investment-opportunities', {
        headers,
        params: { query: { cursor, sourceType: 'purchase_order' } },
      });
    case 'portfolio':
      return client.GET('/investment-commitments', options);
    default:
      throw new Error('Unsupported investor section');
  }
}
