import { bearer, identityClient } from '../../lib/identity';

export async function listVerificationSubmissions(access: string, cursor?: string) {
  try {
    const { data, response } = await identityClient().GET('/verification/submissions', {
      headers: bearer(access),
      params: { query: { cursor } },
    });
    return {
      result: response.status === 200 && data?.success ? data.data : undefined,
      status: response.status,
    };
  } catch {
    return { status: 503 };
  }
}

export async function getVerificationSubmission(access: string, submissionId: string) {
  try {
    const { data, response } = await identityClient().GET(
      '/verification/submissions/{submissionId}',
      {
        headers: bearer(access),
        params: { path: { submissionId } },
      },
    );
    return {
      result: response.status === 200 && data?.success ? data.data : undefined,
      status: response.status,
    };
  } catch {
    return { status: 503 };
  }
}
