import type { components } from '@v-inveztor/contracts';

type Bid = components['schemas']['Bid'];

const statusLabels = {
  submitted: 'Submitted',
  withdrawn: 'Withdrawn',
  accepted: 'Accepted',
  rejected: 'Rejected',
  expired: 'Expired',
} satisfies Record<Bid['status'], string>;

const dateTime = new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

export function BidFields({ bid }: { bid: Bid }) {
  return (
    <dl>
      <dt>Status</dt>
      <dd>{statusLabels[bid.status]}</dd>
      <dt>Offered amount</dt>
      <dd>
        {bid.currency} {bid.offeredAmount}
      </dd>
      <dt>Discount rate</dt>
      <dd>{bid.discountRate}%</dd>
      {bid.maturityDate && (
        <>
          <dt>Maturity date</dt>
          <dd>
            <time dateTime={bid.maturityDate}>{bid.maturityDate}</time>
          </dd>
        </>
      )}
      <dt>Investor organization ID</dt>
      <dd className="break-all">{bid.investorOrganizationId}</dd>
      <dt>Created (UTC)</dt>
      <dd>
        <time dateTime={bid.createdAt}>{dateTime.format(new Date(bid.createdAt))}</time>
      </dd>
    </dl>
  );
}
