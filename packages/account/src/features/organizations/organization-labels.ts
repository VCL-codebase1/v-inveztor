import type { components } from '@v-inveztor/contracts';

type Organization = components['schemas']['Organization'];

export const organizationTypeLabels = {
  vendor: 'Vendor',
  investor: 'Investor',
  corporate: 'Corporate',
  other: 'Other',
} satisfies Record<Organization['type'], string>;

export const organizationStatusLabels = {
  draft: 'Draft',
  pending_verification: 'Pending verification',
  active: 'Active',
  suspended: 'Suspended',
  rejected: 'Rejected',
} satisfies Record<Organization['status'], string>;
