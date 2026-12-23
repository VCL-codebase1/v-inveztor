import type { components } from '@v-inveztor/contracts';

export const verificationTypeLabels = {
  identity: 'Identity',
  business: 'Business',
  address: 'Address',
  bank_account: 'Bank account',
} satisfies Record<
  components['schemas']['VerificationSubmissionRequest']['verificationType'],
  string
>;

export const verificationStatusLabels = {
  submitted: 'Submitted',
  under_review: 'Under review',
  approved: 'Approved',
  rejected: 'Rejected',
  more_information_required: 'More information required',
} satisfies Record<components['schemas']['VerificationSubmission']['status'], string>;
