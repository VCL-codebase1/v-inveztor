import { bearer, identityClient } from '@v-inveztor/account/lib/identity';
import type { components } from '@v-inveztor/contracts';

type Application = components['schemas']['FinancingApplication'];
export const applicationStatusLabels = {
  draft: 'Draft',
  submitted: 'Submitted',
  under_review: 'Under review',
  more_information_required: 'More information required',
  approved: 'Approved',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
  funding: 'Funding',
  funded: 'Funded',
  repayment: 'Repayment',
  completed: 'Completed',
  defaulted: 'Defaulted',
} satisfies Record<Application['status'], string>;

export const financingProductLabels = {
  invoice_discounting: 'Invoice discounting',
  invoice_factoring: 'Invoice factoring',
  purchase_order_financing: 'Purchase order financing',
  rent_financing: 'Rent financing',
  salary_financing: 'Salary financing',
} satisfies Record<Application['productType'], string>;

export async function listFinancingApplications(
  access: string,
  query: { status?: string; cursor?: string },
) {
  try {
    const { data, response } = await identityClient().GET('/financing-applications', {
      headers: bearer(access),
      params: { query: { status: query.status, cursor: query.cursor } },
    });
    return {
      status: response.status,
      result: response.status === 200 && data?.success ? data.data : undefined,
    };
  } catch {
    return { status: 503 };
  }
}

export async function getFinancingApplication(access: string, applicationId: string) {
  try {
    const { data, response } = await identityClient().GET(
      '/financing-applications/{applicationId}',
      {
        headers: bearer(access),
        params: { path: { applicationId } },
      },
    );
    return {
      status: response.status,
      application: response.status === 200 && data?.success ? data.data : undefined,
    };
  } catch {
    return { status: 503 };
  }
}
