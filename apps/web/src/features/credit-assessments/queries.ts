import { bearer, identityClient } from '../../lib/identity';

export async function listCreditAssessments(access: string, cursor?: string) {
  try {
    const { data, response } = await identityClient().GET('/credit-assessments', {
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

export async function getCreditAssessment(access: string, assessmentId: string) {
  try {
    const { data, response } = await identityClient().GET('/credit-assessments/{assessmentId}', {
      headers: bearer(access),
      params: { path: { assessmentId } },
    });
    return {
      result: response.status === 200 && data?.success ? data.data : undefined,
      status: response.status,
    };
  } catch {
    return { status: 503 };
  }
}
