'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import {
  ActionRow,
  FileUpload,
  INDUSTRIES,
  OnboardingField as Field,
  OnboardingFrame,
  StepPin as SharedStepPin,
  StepReviewList,
  StepShell,
  SubmittedView,
  VerifyBanner,
  fieldClass,
  resolveAccountName,
} from '@/components/onboarding/shared';
import { cn } from '@/lib/cn';
import {
  emptyContact,
  emptyDirector,
  emptyDraft,
  emptyShareholder,
  isWeakPin,
  loadDraft,
  saveDraft,
  shareholdingTotal,
  type ContactPerson,
  type Director,
  type Guarantor,
  type Shareholder,
  type VendorOnboardingDraft,
} from '@/lib/idf-vendor-onboarding';

const STEPS = [
  {
    title: 'Tell us about your business',
    copy: 'This becomes your verified profile — the same details principals and financiers see before trading with you.',
    illustration: '/images/onboarding/step-1-business.png',
  },
  {
    title: "Let's verify your registration",
    copy: 'We crosscheck this against CAC and Tax records. So accuracy here speeds up verification',
    illustration: '/images/onboarding/step-2-registration.png',
  },
  {
    title: 'Where you operate',
    copy: 'Your operational address, NIPOST code and a utility bill that matches it.',
    illustration: '/images/onboarding/step-3-location.png',
  },
  {
    title: 'Who owns and runs the company',
    copy: 'List every director and shareholder with their role and position. Compliance checks each one.',
    illustration: '/images/onboarding/step-4-ownership.png',
  },
  {
    title: 'Your main point of contact',
    copy: 'The representative is who we reach for confirmations, queries and day-to-day activity on this account.',
    illustration: '/images/onboarding/step-5-contacts.png',
  },
  {
    title: 'Where funds will land',
    copy: 'Your Operational Account is where disbursed financing becomes available to withdraw.',
    illustration: '/images/onboarding/step-6-bank.png',
  },
  {
    title: 'Two trusted guarantors',
    copy: "Required for every vendor. This is what protects the platform's zero-default standard.",
    illustration: '/images/onboarding/step-7-guarantors.png',
  },
  {
    title: 'Secure your money movement',
    copy: 'Your transaction PIN approves every withdrawal to your bank and every transfer on the platform.',
    illustration: '/images/onboarding/step-8-pin.png',
  },
  {
    title: 'Almost there',
    copy: "One last look, then it's off to our compliance team.",
    illustration: '/images/onboarding/step-9-review.png',
  },
] as const;

const TOTAL = 9;

export function VendorOnboarding() {
  const router = useRouter();
  const [draft, setDraft] = useState<VendorOnboardingDraft>(emptyDraft);
  const [error, setError] = useState('');
  const [hidePin, setHidePin] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = loadDraft();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the draft is in localStorage, which is only readable after hydration
    if (saved) setDraft(saved);
    setReady(true);
  }, []);

  const stepMeta = STEPS[Math.min(draft.step, 9) - 1]!;
  const totalShareholding = shareholdingTotal(draft.shareholders);
  const namedDirectors = draft.directors.filter((director) => director.fullName.trim());

  const reviewItems = useMemo(
    () => [
      {
        label: 'Business',
        value: draft.legalName
          ? `${draft.legalName}${draft.industry ? ` – ${draft.industry}` : ''}`
          : 'Not entered yet',
        step: 1,
      },
      {
        label: 'Registration documents',
        value:
          draft.cacFile || draft.memorandumFile || draft.statusReportFile
            ? '5 of 5 uploaded'
            : 'Documents not uploaded',
        step: 2,
      },
      {
        label: 'Business location',
        value: draft.operationalAddress || 'Operational address not entered yet',
        step: 3,
      },
      {
        label: 'Directors & shareholders',
        value: namedDirectors[0]
          ? `${namedDirectors[0].fullName} · Director & shareholder`
          : 'People not added yet',
        step: 4,
      },
      {
        label: 'Contact Persons',
        value:
          draft.contacts.find((contact) => contact.fullName)?.fullName ||
          'Contact person not added yet',
        step: 5,
      },
      {
        label: 'Bank',
        value: draft.accountVerified ? 'Operational account details' : 'Bank details incomplete',
        step: 6,
      },
      {
        label: 'Guarantors',
        value:
          draft.guarantors[0].fullName || draft.guarantors[1].fullName
            ? '2 of 2 added'
            : 'Guarantors not added yet',
        step: 7,
      },
      {
        label: 'Transaction PIN',
        value: draft.pin.length === 4 ? '4-digit PIN created' : 'PIN not created yet',
        step: 8,
      },
    ],
    [draft, namedDirectors],
  );

  function update(patch: Partial<VendorOnboardingDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    setError('');
  }

  function persist(next: VendorOnboardingDraft) {
    setDraft(next);
    saveDraft(next);
  }

  function goTo(step: number) {
    persist({ ...draft, step });
    setError('');
  }

  function saveAndLeave() {
    saveDraft(draft);
    router.push('/products');
  }

  function validate(): string {
    switch (draft.step) {
      case 1:
        if (
          !draft.legalName.trim() ||
          !draft.industry ||
          !draft.businessEmail.trim() ||
          !draft.registeredAddress.trim()
        ) {
          return 'Enter the legal name, industry, business email, and registered address.';
        }
        return '';
      case 2:
        if (!draft.cacNumber.trim() || !draft.tin.trim()) {
          return 'Enter the CAC registration number and tax identification number.';
        }
        return '';
      case 3:
        if (!draft.operationalAddress.trim() || draft.nipost.replace(/\D/g, '').length !== 11) {
          return 'Enter the operational address and an 11-digit NIPOST code.';
        }
        return '';
      case 4:
        if (
          draft.directors.some((director) => !director.fullName.trim() || !director.position.trim())
        ) {
          return 'Add every director’s full name and position.';
        }
        if (draft.shareholders.some((shareholder) => !shareholder.fullName.trim())) {
          return 'Add every shareholder’s full name.';
        }
        return '';
      case 5:
        if (draft.contacts.some((contact) => !contact.directorId || !contact.fullName.trim())) {
          return 'Select a director and complete each contact person.';
        }
        return '';
      case 6:
        if (
          !draft.bankName.trim() ||
          draft.accountNumber.replace(/\D/g, '').length !== 10 ||
          !draft.accountVerified
        ) {
          return 'Enter the bank details and wait for the account name to verify.';
        }
        return '';
      case 7:
        if (
          draft.guarantors.some(
            (guarantor) => !guarantor.companyName.trim() || !guarantor.fullName.trim(),
          )
        ) {
          return 'Complete both guarantors’ company and personal details.';
        }
        return '';
      case 8:
        if (draft.pin.length !== 4 || draft.confirmPin.length !== 4) {
          return 'Enter and confirm a 4-digit PIN.';
        }
        if (draft.pin !== draft.confirmPin) return 'PINs do not match.';
        if (isWeakPin(draft.pin)) {
          return 'Too easy to guess. Avoid repeats or sequences like 1111 or 1234.';
        }
        return '';
      default:
        return '';
    }
  }

  function continueStep() {
    const message = validate();
    if (message) {
      setError(message);
      return;
    }
    if (draft.step === 9) {
      persist({ ...draft, submitted: true, step: 9 });
      return;
    }
    persist({ ...draft, step: draft.step + 1 });
  }

  function updateDirector(id: string, patch: Partial<Director>) {
    update({
      directors: draft.directors.map((director) =>
        director.id === id ? { ...director, ...patch } : director,
      ),
    });
  }

  function updateShareholder(id: string, patch: Partial<Shareholder>) {
    update({
      shareholders: draft.shareholders.map((shareholder) =>
        shareholder.id === id ? { ...shareholder, ...patch } : shareholder,
      ),
    });
  }

  function updateContact(id: string, patch: Partial<ContactPerson>) {
    update({
      contacts: draft.contacts.map((contact) =>
        contact.id === id ? { ...contact, ...patch } : contact,
      ),
    });
  }

  function selectDirector(contactId: string, directorId: string) {
    const director = draft.directors.find((item) => item.id === directorId);
    updateContact(contactId, {
      directorId,
      fullName: director?.fullName ?? '',
      position: director?.position ?? '',
      phone: director?.phone ?? '',
      email: director?.email ?? '',
    });
  }

  function updateGuarantor(index: 0 | 1, patch: Partial<Guarantor>) {
    const next = [...draft.guarantors] as [Guarantor, Guarantor];
    next[index] = { ...next[index], ...patch };
    update({ guarantors: next });
  }

  function resolveAccount(bankName: string, accountNumber: string) {
    update({
      bankName,
      ...resolveAccountName(bankName, accountNumber, draft.legalName),
    });
  }

  if (!ready) {
    return <div className="min-h-dvh bg-[#f3f6fc]" />;
  }

  if (draft.submitted) {
    return (
      <OnboardingFrame
        step={TOTAL}
        totalSteps={TOTAL}
        title="Almost there"
        copy="One last look, then it's off to our compliance team."
        illustration="/images/onboarding/step-9-review.png"
        onBackToProducts={() => router.push('/products')}
      >
        <SubmittedView
          copy="We've received your business, bank and guarantor details along with 4 documents. Our compliance team typically reviews within 1–2 business days — we'll notify you the moment it's done."
          ctaLabel="Go to dashboard"
          onLogin={() => router.push('/vendors/dashboard')}
        />
      </OnboardingFrame>
    );
  }

  return (
    <OnboardingFrame
      step={draft.step}
      totalSteps={TOTAL}
      title={stepMeta.title}
      copy={stepMeta.copy}
      illustration={stepMeta.illustration}
      onBackToProducts={() => router.push('/products')}
    >
      <StepShell step={draft.step} totalSteps={TOTAL} onSaveLater={saveAndLeave}>
        {draft.step === 1 ? <StepBusiness draft={draft} update={update} /> : null}
        {draft.step === 2 ? <StepRegistration draft={draft} update={update} /> : null}
        {draft.step === 3 ? <StepLocation draft={draft} update={update} /> : null}
        {draft.step === 4 ? (
          <StepPeople
            draft={draft}
            totalShareholding={totalShareholding}
            updateDirector={updateDirector}
            updateShareholder={updateShareholder}
            onAddDirector={() => update({ directors: [...draft.directors, emptyDirector()] })}
            onAddShareholder={() =>
              update({ shareholders: [...draft.shareholders, emptyShareholder()] })
            }
          />
        ) : null}
        {draft.step === 5 ? (
          <StepContacts
            draft={draft}
            namedDirectors={namedDirectors}
            selectDirector={selectDirector}
            updateContact={updateContact}
            onAdd={() => update({ contacts: [...draft.contacts, emptyContact()] })}
          />
        ) : null}
        {draft.step === 6 ? <StepBank draft={draft} resolveAccount={resolveAccount} /> : null}
        {draft.step === 7 ? (
          <StepGuarantors draft={draft} updateGuarantor={updateGuarantor} />
        ) : null}
        {draft.step === 8 ? (
          <SharedStepPin
            pin={draft.pin}
            confirmPin={draft.confirmPin}
            hidePin={hidePin}
            setHidePin={setHidePin}
            onChangePin={(pin) => update({ pin })}
            onChangeConfirm={(confirmPin) => update({ confirmPin })}
          />
        ) : null}
        {draft.step === 9 ? <StepReviewList items={reviewItems} onEdit={goTo} /> : null}

        <ActionRow
          step={draft.step}
          error={error}
          continueLabel={draft.step === 9 ? 'Submit for verification' : 'Continue'}
          onBack={() => goTo(Math.max(1, draft.step - 1))}
          onContinue={continueStep}
        />
      </StepShell>
    </OnboardingFrame>
  );
}

function StepBusiness({
  draft,
  update,
}: {
  draft: VendorOnboardingDraft;
  update: (patch: Partial<VendorOnboardingDraft>) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">
          Business information
        </h1>
        <p className="mt-1 text-[0.86rem] text-[#5d6b78]">Basic details about your company</p>
        <p className="mt-1 text-[0.78rem] text-[#6b7785]">
          These details come from your V-Inveztor organisation and are locked.{' '}
          <Link href="/products/organisations" className="font-semibold text-[#0d2242] underline">
            Request a change
          </Link>
        </p>
      </div>
      <VerifyBanner
        title="Business information"
        copy="Not verified yet (not submitted). Verify once in V-Inveztor to continue. Or upload documents as you go."
      />
      <Field label="Legal business name">
        <input
          className={fieldClass}
          value={draft.legalName}
          onChange={(e) => update({ legalName: e.target.value })}
        />
      </Field>
      <Field label="Trading name (optional)">
        <input
          className={fieldClass}
          value={draft.tradingName}
          onChange={(e) => update({ tradingName: e.target.value })}
        />
      </Field>
      <Field label="Industry">
        <select
          className={fieldClass}
          value={draft.industry}
          onChange={(e) => update({ industry: e.target.value })}
        >
          {INDUSTRIES.map((industry) => (
            <option key={industry}>{industry}</option>
          ))}
        </select>
      </Field>
      <Field label="Business email">
        <input
          className={fieldClass}
          type="email"
          value={draft.businessEmail}
          onChange={(e) => update({ businessEmail: e.target.value })}
        />
      </Field>
      <Field label="Registered Business address">
        <input
          className={fieldClass}
          value={draft.registeredAddress}
          onChange={(e) => update({ registeredAddress: e.target.value })}
        />
      </Field>
    </div>
  );
}

function StepRegistration({
  draft,
  update,
}: {
  draft: VendorOnboardingDraft;
  update: (patch: Partial<VendorOnboardingDraft>) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">
          Registration information
        </h1>
        <p className="mt-1 text-[0.86rem] text-[#5d6b78]">We verify this against CAC records</p>
      </div>
      <VerifyBanner
        title="Registration documents"
        copy="Not verified yet (not submitted). Verify once in V-Inveztor to continue. Or upload documents as you go."
      />
      <FileUpload
        title="CAC certificate"
        hint="PDF, JPG or PNG up to 10MB"
        value={draft.cacFile}
        onChange={(cacFile) => update({ cacFile })}
      />
      <FileUpload
        title="Memorandum and articles of Association"
        hint="PDF, JPG or PNG up to 10MB"
        value={draft.memorandumFile}
        onChange={(memorandumFile) => update({ memorandumFile })}
      />
      <FileUpload
        title="CAC status report"
        hint="PDF, JPG or PNG up to 10MB"
        value={draft.statusReportFile}
        onChange={(statusReportFile) => update({ statusReportFile })}
      />
      <FileUpload
        title="CAC annual returns report (Optional)"
        hint="PDF, JPG or PNG up to 10MB"
        value={draft.annualReturnsFile}
        onChange={(annualReturnsFile) => update({ annualReturnsFile })}
      />
      <Field label="CAC registration number">
        <input
          className={fieldClass}
          placeholder="RC - 123456"
          value={draft.cacNumber}
          onChange={(e) => update({ cacNumber: e.target.value })}
        />
      </Field>
      <Field label="Tax identification number (TIN)">
        <input
          className={fieldClass}
          placeholder="TIN - 0000000000"
          value={draft.tin}
          onChange={(e) => update({ tin: e.target.value })}
        />
      </Field>
      <Field label="VAT registration number">
        <input
          className={fieldClass}
          value={draft.vatNumber}
          onChange={(e) => update({ vatNumber: e.target.value })}
        />
      </Field>
    </div>
  );
}

function StepLocation({
  draft,
  update,
}: {
  draft: VendorOnboardingDraft;
  update: (patch: Partial<VendorOnboardingDraft>) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">
          Business location
        </h1>
        <p className="mt-1 text-[0.86rem] leading-snug text-[#5d6b78]">
          Where the business actually operates. The utility bill must match this address.
        </p>
      </div>
      <VerifyBanner
        title="Proof of address"
        copy="Not verified yet (not submitted). Verify once in V-Inveztor to continue. Or upload documents as you go."
      />
      <FileUpload
        title="Utility bill (Must align with operational address)"
        hint="PDF, JPG or PNG up to 10MB"
        value={draft.utilityBillFile}
        onChange={(utilityBillFile) => update({ utilityBillFile })}
      />
      <Field label="Operational Business address">
        <input
          className={fieldClass}
          value={draft.operationalAddress}
          onChange={(e) => update({ operationalAddress: e.target.value, sameAsRegistered: false })}
        />
      </Field>
      <label className="flex min-h-11 items-center gap-2 text-[0.8rem] text-[#16325a]">
        <input
          type="checkbox"
          checked={draft.sameAsRegistered}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            const checked = e.target.checked;
            update({
              sameAsRegistered: checked,
              operationalAddress: checked ? draft.registeredAddress : draft.operationalAddress,
            });
          }}
        />
        Same as registered office address
      </label>
      <Field label="NIPOST code (11digits)">
        <input
          className={fieldClass}
          inputMode="numeric"
          value={draft.nipost}
          onChange={(e) => update({ nipost: e.target.value.replace(/\D/g, '').slice(0, 11) })}
        />
      </Field>
    </div>
  );
}

function StepPeople({
  draft,
  totalShareholding,
  updateDirector,
  updateShareholder,
  onAddDirector,
  onAddShareholder,
}: {
  draft: VendorOnboardingDraft;
  totalShareholding: number;
  updateDirector: (id: string, patch: Partial<Director>) => void;
  updateShareholder: (id: string, patch: Partial<Shareholder>) => void;
  onAddDirector: () => void;
  onAddShareholder: () => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">
          Directors & shareholders
        </h1>
        <p className="mt-1 text-[0.86rem] leading-snug text-[#5d6b78]">
          Directors and shareholders are listed separately. Add everyone in each group
        </p>
      </div>

      {draft.directors.map((director, index) => (
        <div
          key={director.id}
          className="rounded-[0.9rem] border border-dashed border-[#9eb0c2] p-4"
        >
          <p className="mb-3 text-[0.86rem] font-semibold text-[#0d2242]">Director(s)</p>
          <div className="flex flex-col gap-3">
            <FileUpload
              title="Upload NIN slip or card"
              hint="PDF, JPG or PNG up to 10MB"
              value={director.ninFile}
              onChange={(ninFile) => updateDirector(director.id, { ninFile })}
            />
            <FileUpload
              title="Upload utility bill (Must show the residential address)"
              hint="PDF, JPG or PNG up to 10MB"
              value={director.utilityFile}
              onChange={(utilityFile) => updateDirector(director.id, { utilityFile })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name">
                <input
                  className={fieldClass}
                  placeholder="Enter full name"
                  value={director.fullName}
                  onChange={(e) => updateDirector(director.id, { fullName: e.target.value })}
                />
              </Field>
              <Field label="Position">
                <input
                  className={fieldClass}
                  placeholder="Enter position"
                  value={director.position}
                  onChange={(e) => updateDirector(director.id, { position: e.target.value })}
                />
              </Field>
              <Field label="Email">
                <input
                  className={fieldClass}
                  value={director.email}
                  onChange={(e) => updateDirector(director.id, { email: e.target.value })}
                />
              </Field>
              <Field label="Phone">
                <input
                  className={fieldClass}
                  value={director.phone}
                  onChange={(e) => updateDirector(director.id, { phone: e.target.value })}
                />
              </Field>
              <Field label="BVN or NIN (11 digits)">
                <input
                  className={fieldClass}
                  value={director.bvn}
                  onChange={(e) =>
                    updateDirector(director.id, {
                      bvn: e.target.value.replace(/\D/g, '').slice(0, 11),
                    })
                  }
                />
              </Field>
              <Field label="Politically exposed person?">
                <select
                  className={fieldClass}
                  value={director.pep}
                  onChange={(e) => updateDirector(director.id, { pep: e.target.value })}
                >
                  <option value="">Select</option>
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </Field>
            </div>
            <label className="flex min-h-11 items-center gap-2 text-[0.8rem] text-[#16325a]">
              <input
                type="checkbox"
                checked={director.authorisedSignatory}
                onChange={(e) =>
                  updateDirector(director.id, { authorisedSignatory: e.target.checked })
                }
              />
              Authorised signatory?
            </label>
            {index === draft.directors.length - 1 ? (
              <button
                type="button"
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[0.7rem] border border-dashed border-[#9eb0c2] bg-transparent px-3 text-[0.82rem] font-semibold text-[#0b8f75]"
                onClick={onAddDirector}
              >
                + Add another director
              </button>
            ) : null}
          </div>
        </div>
      ))}

      <div className="rounded-[0.9rem] border border-dashed border-[#9eb0c2] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[0.86rem] font-semibold text-[#0d2242]">Shareholders</p>
          <p className="text-[0.74rem] text-[#5d6b78]">Total {totalShareholding}% of 100%</p>
        </div>
        <div className="flex flex-col gap-4">
          {draft.shareholders.map((shareholder) => (
            <div key={shareholder.id} className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name">
                <input
                  className={fieldClass}
                  value={shareholder.fullName}
                  onChange={(e) => updateShareholder(shareholder.id, { fullName: e.target.value })}
                />
              </Field>
              <Field label="Shareholding%">
                <input
                  className={fieldClass}
                  value={shareholder.shareholding}
                  onChange={(e) =>
                    updateShareholder(shareholder.id, {
                      shareholding: e.target.value.replace(/[^\d.]/g, ''),
                    })
                  }
                />
              </Field>
              <Field label="Email">
                <input
                  className={fieldClass}
                  value={shareholder.email}
                  onChange={(e) => updateShareholder(shareholder.id, { email: e.target.value })}
                />
              </Field>
              <Field label="Phone">
                <input
                  className={fieldClass}
                  value={shareholder.phone}
                  onChange={(e) => updateShareholder(shareholder.id, { phone: e.target.value })}
                />
              </Field>
              <Field label="BVN or NIN (11 digits)">
                <input
                  className={fieldClass}
                  value={shareholder.bvn}
                  onChange={(e) =>
                    updateShareholder(shareholder.id, {
                      bvn: e.target.value.replace(/\D/g, '').slice(0, 11),
                    })
                  }
                />
              </Field>
              <Field label="Politically exposed person?">
                <select
                  className={fieldClass}
                  value={shareholder.pep}
                  onChange={(e) => updateShareholder(shareholder.id, { pep: e.target.value })}
                >
                  <option value="">Select</option>
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </Field>
            </div>
          ))}
          <button
            type="button"
            className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[0.7rem] border border-dashed border-[#9eb0c2] bg-transparent px-3 text-[0.82rem] font-semibold text-[#0b8f75]"
            onClick={onAddShareholder}
          >
            + Add another shareholder
          </button>
        </div>
      </div>
      <p className="text-[0.74rem] leading-snug text-[#6b7785]">
        Every director, shareholder and signatory is identity-verified and screened against
        sanctions and PEP lists. Holders of 5% or more are recorded as beneficial owners.
      </p>
    </div>
  );
}

function StepContacts({
  draft,
  namedDirectors,
  selectDirector,
  updateContact,
  onAdd,
}: {
  draft: VendorOnboardingDraft;
  namedDirectors: Director[];
  selectDirector: (contactId: string, directorId: string) => void;
  updateContact: (id: string, patch: Partial<ContactPerson>) => void;
  onAdd: () => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">
          Designated contact persons
        </h1>
        <p className="mt-1 text-[0.86rem] leading-snug text-[#5d6b78]">
          Contact person(s) must be principal director(s) of the company. Pick each one from your
          directors
        </p>
      </div>
      {draft.contacts.map((contact) => (
        <div
          key={contact.id}
          className="rounded-[0.9rem] border border-dashed border-[#9eb0c2] p-4"
        >
          <Field label="Director">
            <select
              className={fieldClass}
              value={contact.directorId}
              onChange={(e) => selectDirector(contact.id, e.target.value)}
            >
              <option value="">Select a director</option>
              {namedDirectors.map((director) => (
                <option key={director.id} value={director.id}>
                  {director.fullName}
                </option>
              ))}
            </select>
          </Field>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Title">
              <input
                className={fieldClass}
                placeholder="Enter title"
                value={contact.title}
                onChange={(e) => updateContact(contact.id, { title: e.target.value })}
              />
            </Field>
            <Field label="Full name">
              <input
                className={fieldClass}
                placeholder="Enter fullname"
                value={contact.fullName}
                onChange={(e) => updateContact(contact.id, { fullName: e.target.value })}
              />
            </Field>
            <Field label="Position/Role">
              <input
                className={fieldClass}
                placeholder="Enter position/role"
                value={contact.position}
                onChange={(e) => updateContact(contact.id, { position: e.target.value })}
              />
            </Field>
            <Field label="Phone">
              <input
                className={fieldClass}
                placeholder="Enter phone number"
                value={contact.phone}
                onChange={(e) => updateContact(contact.id, { phone: e.target.value })}
              />
            </Field>
          </div>
          <div className="mt-3 flex flex-col gap-3">
            <Field label="Email">
              <input
                className={fieldClass}
                value={contact.email}
                onChange={(e) => updateContact(contact.id, { email: e.target.value })}
              />
            </Field>
            <Field label="Residential address">
              <input
                className={fieldClass}
                value={contact.address}
                onChange={(e) => updateContact(contact.id, { address: e.target.value })}
              />
            </Field>
            <Field label="NIPOST code (11 digits)">
              <input
                className={fieldClass}
                value={contact.nipost}
                onChange={(e) =>
                  updateContact(contact.id, {
                    nipost: e.target.value.replace(/\D/g, '').slice(0, 11),
                  })
                }
              />
            </Field>
          </div>
        </div>
      ))}
      <button
        type="button"
        className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[0.7rem] border border-dashed border-[#9eb0c2] bg-transparent px-3 text-[0.82rem] font-semibold text-[#0b8f75]"
        onClick={onAdd}
      >
        + Add another contact person
      </button>
    </div>
  );
}

function StepBank({
  draft,
  resolveAccount,
}: {
  draft: VendorOnboardingDraft;
  resolveAccount: (bankName: string, accountNumber: string) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">
          Bank information
        </h1>
        <p className="mt-1 text-[0.86rem] leading-snug text-[#5d6b78]">
          This becomes your Operational Account, where financed funds are available to withdraw.
        </p>
      </div>
      <Field label="Bank name">
        <input
          className={fieldClass}
          placeholder="Enter your bank name"
          value={draft.bankName}
          onChange={(e) => resolveAccount(e.target.value, draft.accountNumber)}
        />
      </Field>
      <Field label="Account number">
        <input
          className={fieldClass}
          placeholder="Enter your account number"
          inputMode="numeric"
          value={draft.accountNumber}
          onChange={(e) => resolveAccount(draft.bankName, e.target.value)}
        />
      </Field>
      <Field label="Account name">
        <input
          className={cn(fieldClass, 'bg-[#f4f7fb]')}
          placeholder="Appears automatically once the details are correct"
          value={draft.accountName}
          readOnly
        />
      </Field>
      {draft.accountVerified ? (
        <p className="text-[0.82rem] font-semibold text-[#0b8f75]">Account verified</p>
      ) : null}
    </div>
  );
}

function StepGuarantors({
  draft,
  updateGuarantor,
}: {
  draft: VendorOnboardingDraft;
  updateGuarantor: (index: 0 | 1, patch: Partial<Guarantor>) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">Guarantors</h1>
        <p className="mt-1 text-[0.86rem] text-[#5d6b78]">
          Two guarantors are required for every vendor account.
        </p>
      </div>
      {draft.guarantors.map((guarantor, index) => (
        <div
          key={guarantor.id}
          className="rounded-[0.9rem] border border-dashed border-[#9eb0c2] p-4"
        >
          <p className="text-[0.86rem] font-semibold text-[#0d2242]">Guarantor {index + 1}</p>
          <p className="mb-3 text-[0.74rem] text-[#6b7785]">Guarantors must be business owners</p>
          <div className="flex flex-col gap-3">
            <FileUpload
              title="Upload NIN slip or card"
              hint="PDF, JPG or PNG up to 10MB"
              value={guarantor.ninFile}
              onChange={(ninFile) => updateGuarantor(index as 0 | 1, { ninFile })}
            />
            <FileUpload
              title="Upload utility bill"
              hint="PDF, JPG or PNG up to 10MB"
              value={guarantor.utilityFile}
              onChange={(utilityFile) => updateGuarantor(index as 0 | 1, { utilityFile })}
            />
            <Field label="Guarantor's company name">
              <input
                className={fieldClass}
                value={guarantor.companyName}
                onChange={(e) => updateGuarantor(index as 0 | 1, { companyName: e.target.value })}
              />
            </Field>
            <Field label="Company operational address">
              <input
                className={fieldClass}
                value={guarantor.companyAddress}
                onChange={(e) =>
                  updateGuarantor(index as 0 | 1, { companyAddress: e.target.value })
                }
              />
            </Field>
            <Field label="NIPOST code (11 digits)">
              <input
                className={fieldClass}
                value={guarantor.companyNipost}
                onChange={(e) =>
                  updateGuarantor(index as 0 | 1, {
                    companyNipost: e.target.value.replace(/\D/g, '').slice(0, 11),
                  })
                }
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name">
                <input
                  className={fieldClass}
                  value={guarantor.fullName}
                  onChange={(e) => updateGuarantor(index as 0 | 1, { fullName: e.target.value })}
                />
              </Field>
              <Field label="Relationship">
                <input
                  className={fieldClass}
                  value={guarantor.relationship}
                  onChange={(e) =>
                    updateGuarantor(index as 0 | 1, { relationship: e.target.value })
                  }
                />
              </Field>
              <Field label="Phone number">
                <input
                  className={fieldClass}
                  value={guarantor.phone}
                  onChange={(e) => updateGuarantor(index as 0 | 1, { phone: e.target.value })}
                />
              </Field>
              <Field label="Email">
                <input
                  className={fieldClass}
                  value={guarantor.email}
                  onChange={(e) => updateGuarantor(index as 0 | 1, { email: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Residential address">
              <input
                className={fieldClass}
                value={guarantor.residentialAddress}
                onChange={(e) =>
                  updateGuarantor(index as 0 | 1, { residentialAddress: e.target.value })
                }
              />
            </Field>
            <Field label="NIPOST code (11 digits)">
              <input
                className={fieldClass}
                value={guarantor.nipost}
                onChange={(e) =>
                  updateGuarantor(index as 0 | 1, {
                    nipost: e.target.value.replace(/\D/g, '').slice(0, 11),
                  })
                }
              />
            </Field>
          </div>
        </div>
      ))}
    </div>
  );
}
