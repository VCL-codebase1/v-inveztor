'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import {
  ActionRow,
  CORPORATE_FUND_SOURCES,
  FileUpload,
  INDUSTRIES,
  OnboardingField,
  OnboardingFrame,
  StepBankFields,
  StepPin,
  StepReviewList,
  StepShell,
  SubmittedView,
  VerifyBanner,
  fieldClass,
  resolveAccountName,
} from '@/components/onboarding/shared';
import {
  emptyCorporateDraft,
  emptyContact,
  emptyDirector,
  emptyShareholder,
  loadCorporateDraft,
  saveCorporateDraft,
  type FinancierCorporateDraft,
} from '@/lib/idf-financier-corporate';
import {
  isWeakPin,
  shareholdingTotal,
  type ContactPerson,
  type Director,
  type Shareholder,
} from '@/lib/idf-vendor-onboarding';

const STEPS = [
  {
    title: 'Company details',
    copy: 'Compliance checks every item. Accurate details speed up approval.',
    illustration: '/images/onboarding/step-1-business.png',
  },
  {
    title: 'Registration documents',
    copy: 'Compliance checks every item. Accurate details speed up approval.',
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
    title: 'Account signatory',
    copy: 'Compliance checks every item. Accurate details speed up approval.',
    illustration: '/images/onboarding/step-5-contacts.png',
  },
  {
    title: 'Source of funds',
    copy: 'Compliance checks every item. Accurate details speed up approval.',
    illustration: '/images/onboarding/step-6-bank.png',
  },
  {
    title: 'Bank account',
    copy: 'Your Operational Account is where disbursed financing becomes available to withdraw.',
    illustration: '/images/onboarding/step-6-bank.png',
  },
  {
    title: 'Secure your money movement',
    copy: 'Your PIN approves every withdrawal from your wallet. Choose one only you know.',
    illustration: '/images/onboarding/step-8-pin.png',
  },
  {
    title: 'Almost there',
    copy: "One last look, then it's off to our compliance team.",
    illustration: '/images/onboarding/step-9-review.png',
  },
] as const;

const TOTAL = 9;

export function FinancierCorporateOnboarding() {
  const router = useRouter();
  const [draft, setDraft] = useState<FinancierCorporateDraft>(emptyCorporateDraft);
  const [error, setError] = useState('');
  const [hidePin, setHidePin] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = loadCorporateDraft();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the draft is in localStorage, which is only readable after hydration
    if (saved) setDraft(saved);
    setReady(true);
  }, []);

  const stepMeta = STEPS[Math.min(draft.step, TOTAL) - 1]!;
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
            ? 'Documents uploaded'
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
          ? `${namedDirectors[0].fullName} · Director`
          : 'People not added yet',
        step: 4,
      },
      {
        label: 'Account signatory',
        value:
          draft.signatories.find((item) => item.fullName)?.fullName || 'Signatory not added yet',
        step: 5,
      },
      {
        label: 'Source of funds',
        value: draft.sourceOfFunds
          ? `${draft.sourceOfFunds}${draft.proofOfFundsFile ? ' · proof uploaded' : ''}`
          : 'Not selected yet',
        step: 6,
      },
      {
        label: 'Bank',
        value: draft.accountVerified ? 'Operational account details' : 'Bank details incomplete',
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

  function update(patch: Partial<FinancierCorporateDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    setError('');
  }

  function persist(next: FinancierCorporateDraft) {
    setDraft(next);
    saveCorporateDraft(next);
  }

  function goTo(step: number) {
    persist({ ...draft, step });
    setError('');
  }

  function saveAndLeave() {
    saveCorporateDraft(draft);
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
          return 'Enter the legal company name, industry, business email, and registered office address.';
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
        if (draft.signatories.some((item) => !item.directorId || !item.fullName.trim())) {
          return 'Select a director and complete each account signatory.';
        }
        return '';
      case 6:
        if (!draft.sourceOfFunds) return 'Select a source of funds.';
        return '';
      case 7:
        if (
          !draft.bankName.trim() ||
          draft.accountNumber.replace(/\D/g, '').length !== 10 ||
          !draft.accountVerified
        ) {
          return 'Enter the bank details and wait for the account name to verify.';
        }
        return '';
      case 8:
        if (draft.pin.length !== 4 || draft.confirmPin.length !== 4)
          return 'Enter and confirm a 4-digit PIN.';
        if (draft.pin !== draft.confirmPin) return 'PINs do not match.';
        if (isWeakPin(draft.pin))
          return 'Too easy to guess. Avoid repeats or sequences like 1111 or 1234.';
        return '';
      case 9:
        if (!draft.agreed) return 'Accept the agreement before submitting.';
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
    if (draft.step === TOTAL) {
      persist({ ...draft, submitted: true, step: TOTAL });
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

  function updateSignatory(id: string, patch: Partial<ContactPerson>) {
    update({
      signatories: draft.signatories.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  }

  function selectDirector(signatoryId: string, directorId: string) {
    const director = draft.directors.find((item) => item.id === directorId);
    updateSignatory(signatoryId, {
      directorId,
      fullName: director?.fullName ?? '',
      position: director?.position ?? '',
      phone: director?.phone ?? '',
      email: director?.email ?? '',
    });
  }

  function resolveAccount(bankName: string, accountNumber: string) {
    update({
      bankName,
      ...resolveAccountName(bankName, accountNumber, draft.legalName),
    });
  }

  if (!ready) return <div className="min-h-dvh bg-[#f3f6fc]" />;

  if (draft.submitted) {
    return (
      <OnboardingFrame
        step={TOTAL}
        totalSteps={TOTAL}
        title="Thank you"
        copy="One last look, then it's off to our compliance team."
        illustration="/images/onboarding/step-9-review.png"
        onBackToProducts={() => router.push('/products')}
      >
        <SubmittedView
          copy="We have your company details, documents and bank account. You can sign in any time to see where your application stands."
          bullets={[
            'Compliance reviews your details and documents.',
            'We email and SMS you the moment there is an update.',
            'Then browse opportunities and place your first bid.',
          ]}
          minInvestment="₦1,000,000"
          onLogin={() => router.push('/login')}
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
        {draft.step === 1 ? (
          <div className="flex flex-col gap-4">
            <div>
              <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">
                Company details
              </h1>
              <p className="mt-1 text-[0.86rem] text-[#5d6b78]">Tell us about your company.</p>
              <p className="mt-1 text-[0.78rem] text-[#6b7785]">
                These details come from your V-Inveztor organisation and are locked.{' '}
                <Link
                  href="/products/organisations"
                  className="font-semibold text-[#0d2242] underline"
                >
                  Request a change
                </Link>
              </p>
            </div>
            <VerifyBanner
              title="Business information"
              copy="Not verified yet (not submitted). Verify once in V-Inveztor to continue. Or upload documents as you go."
            />
            <OnboardingField label="Legal company name">
              <input
                className={fieldClass}
                value={draft.legalName}
                onChange={(e) => update({ legalName: e.target.value })}
              />
            </OnboardingField>
            <OnboardingField label="Trading name (optional)">
              <input
                className={fieldClass}
                value={draft.tradingName}
                onChange={(e) => update({ tradingName: e.target.value })}
              />
            </OnboardingField>
            <OnboardingField label="Industry">
              <select
                className={fieldClass}
                value={draft.industry}
                onChange={(e) => update({ industry: e.target.value })}
              >
                {INDUSTRIES.map((industry) => (
                  <option key={industry}>{industry}</option>
                ))}
              </select>
            </OnboardingField>
            <OnboardingField label="Business email">
              <input
                className={fieldClass}
                type="email"
                value={draft.businessEmail}
                onChange={(e) => update({ businessEmail: e.target.value })}
              />
            </OnboardingField>
            <OnboardingField label="Registered office address">
              <input
                className={fieldClass}
                value={draft.registeredAddress}
                onChange={(e) => update({ registeredAddress: e.target.value })}
              />
            </OnboardingField>
          </div>
        ) : null}

        {draft.step === 2 ? (
          <div className="flex flex-col gap-4">
            <div>
              <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">
                Registration information
              </h1>
              <p className="mt-1 text-[0.86rem] text-[#5d6b78]">
                We verify this against CAC records
              </p>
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
            <OnboardingField label="CAC registration number">
              <input
                className={fieldClass}
                placeholder="RC - 123456"
                value={draft.cacNumber}
                onChange={(e) => update({ cacNumber: e.target.value })}
              />
            </OnboardingField>
            <OnboardingField label="Tax identification number (TIN)">
              <input
                className={fieldClass}
                placeholder="TIN - 0000000000"
                value={draft.tin}
                onChange={(e) => update({ tin: e.target.value })}
              />
            </OnboardingField>
            <OnboardingField label="VAT registration number">
              <input
                className={fieldClass}
                value={draft.vatNumber}
                onChange={(e) => update({ vatNumber: e.target.value })}
              />
            </OnboardingField>
          </div>
        ) : null}

        {draft.step === 3 ? (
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
            <OnboardingField label="Operational Business address">
              <input
                className={fieldClass}
                value={draft.operationalAddress}
                onChange={(e) =>
                  update({ operationalAddress: e.target.value, sameAsRegistered: false })
                }
              />
            </OnboardingField>
            <label className="flex min-h-11 items-center gap-2 text-[0.8rem] text-[#16325a]">
              <input
                type="checkbox"
                checked={draft.sameAsRegistered}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  const checked = e.target.checked;
                  update({
                    sameAsRegistered: checked,
                    operationalAddress: checked
                      ? draft.registeredAddress
                      : draft.operationalAddress,
                  });
                }}
              />
              Same as registered office address
            </label>
            <OnboardingField label="NIPOST code (11digits)">
              <input
                className={fieldClass}
                inputMode="numeric"
                value={draft.nipost}
                onChange={(e) => update({ nipost: e.target.value.replace(/\D/g, '').slice(0, 11) })}
              />
            </OnboardingField>
          </div>
        ) : null}

        {draft.step === 4 ? (
          <PeopleStep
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
          <div className="flex flex-col gap-4">
            <div>
              <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">
                Designated account signatory
              </h1>
              <p className="mt-1 text-[0.86rem] leading-snug text-[#5d6b78]">
                This must be principal director(s) of the company. Pick each one from your directors
              </p>
            </div>
            {draft.signatories.map((signatory) => (
              <div
                key={signatory.id}
                className="rounded-[0.9rem] border border-dashed border-[#9eb0c2] p-4"
              >
                <OnboardingField label="Director">
                  <select
                    className={fieldClass}
                    value={signatory.directorId}
                    onChange={(e) => selectDirector(signatory.id, e.target.value)}
                  >
                    <option value="">Select a director</option>
                    {namedDirectors.map((director) => (
                      <option key={director.id} value={director.id}>
                        {director.fullName}
                      </option>
                    ))}
                  </select>
                </OnboardingField>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <OnboardingField label="Title">
                    <input
                      className={fieldClass}
                      value={signatory.title}
                      onChange={(e) => updateSignatory(signatory.id, { title: e.target.value })}
                    />
                  </OnboardingField>
                  <OnboardingField label="Full name">
                    <input
                      className={fieldClass}
                      value={signatory.fullName}
                      onChange={(e) => updateSignatory(signatory.id, { fullName: e.target.value })}
                    />
                  </OnboardingField>
                  <OnboardingField label="Position/Role">
                    <input
                      className={fieldClass}
                      value={signatory.position}
                      onChange={(e) => updateSignatory(signatory.id, { position: e.target.value })}
                    />
                  </OnboardingField>
                  <OnboardingField label="Phone">
                    <input
                      className={fieldClass}
                      value={signatory.phone}
                      onChange={(e) => updateSignatory(signatory.id, { phone: e.target.value })}
                    />
                  </OnboardingField>
                </div>
                <div className="mt-3 flex flex-col gap-3">
                  <OnboardingField label="Email">
                    <input
                      className={fieldClass}
                      value={signatory.email}
                      onChange={(e) => updateSignatory(signatory.id, { email: e.target.value })}
                    />
                  </OnboardingField>
                  <OnboardingField label="Residential address">
                    <input
                      className={fieldClass}
                      value={signatory.address}
                      onChange={(e) => updateSignatory(signatory.id, { address: e.target.value })}
                    />
                  </OnboardingField>
                  <OnboardingField label="NIPOST code (11 digits)">
                    <input
                      className={fieldClass}
                      value={signatory.nipost}
                      onChange={(e) =>
                        updateSignatory(signatory.id, {
                          nipost: e.target.value.replace(/\D/g, '').slice(0, 11),
                        })
                      }
                    />
                  </OnboardingField>
                </div>
              </div>
            ))}
            <button
              type="button"
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[0.7rem] border border-dashed border-[#9eb0c2] bg-transparent px-3 text-[0.82rem] font-semibold text-[#0b8f75]"
              onClick={() => update({ signatories: [...draft.signatories, emptyContact()] })}
            >
              + Add another contact person
            </button>
          </div>
        ) : null}

        {draft.step === 6 ? (
          <div className="flex flex-col gap-4">
            <div>
              <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">
                Source of funds
              </h1>
              <p className="mt-1 text-[0.86rem] text-[#5d6b78]">
                We are required to ask where the money the company invests comes from.
              </p>
            </div>
            <OnboardingField label="Source of funds">
              <select
                className={fieldClass}
                value={draft.sourceOfFunds}
                onChange={(e) => update({ sourceOfFunds: e.target.value })}
              >
                <option value="">Select one</option>
                {CORPORATE_FUND_SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
              </select>
            </OnboardingField>
            <FileUpload
              title="Proof of funds"
              hint="Bank statement or similar"
              value={draft.proofOfFundsFile}
              onChange={(proofOfFundsFile) => update({ proofOfFundsFile })}
            />
          </div>
        ) : null}

        {draft.step === 7 ? (
          <StepBankFields
            title="Bank account"
            copy="This is your Operational Account. Top-ups come from it and wallet withdrawals go back to it. Minimum investment: ₦1,000,000."
            bankName={draft.bankName}
            accountNumber={draft.accountNumber}
            accountName={draft.accountName}
            accountVerified={draft.accountVerified}
            onBankName={(bankName) => resolveAccount(bankName, draft.accountNumber)}
            onAccountNumber={(accountNumber) => resolveAccount(draft.bankName, accountNumber)}
          />
        ) : null}

        {draft.step === 8 ? (
          <StepPin
            pin={draft.pin}
            confirmPin={draft.confirmPin}
            hidePin={hidePin}
            setHidePin={setHidePin}
            onChangePin={(pin) => update({ pin })}
            onChangeConfirm={(confirmPin) => update({ confirmPin })}
          />
        ) : null}

        {draft.step === 9 ? (
          <StepReviewList
            items={reviewItems}
            onEdit={goTo}
            subtitle="Check everything, accept the agreement, then send it for verification."
            agreement="I confirm the company details are accurate and I agree to IDF financier terms, including how identity and funding data are processed."
            agreed={draft.agreed}
            onAgree={(agreed) => update({ agreed })}
          />
        ) : null}

        <ActionRow
          step={draft.step}
          error={error}
          continueLabel={draft.step === TOTAL ? 'Submit for verification' : 'Continue'}
          onBack={() => goTo(Math.max(1, draft.step - 1))}
          onContinue={continueStep}
        />
      </StepShell>
    </OnboardingFrame>
  );
}

function PeopleStep({
  draft,
  totalShareholding,
  updateDirector,
  updateShareholder,
  onAddDirector,
  onAddShareholder,
}: {
  draft: FinancierCorporateDraft;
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
              <OnboardingField label="Full name">
                <input
                  className={fieldClass}
                  value={director.fullName}
                  onChange={(e) => updateDirector(director.id, { fullName: e.target.value })}
                />
              </OnboardingField>
              <OnboardingField label="Position">
                <input
                  className={fieldClass}
                  value={director.position}
                  onChange={(e) => updateDirector(director.id, { position: e.target.value })}
                />
              </OnboardingField>
              <OnboardingField label="Email">
                <input
                  className={fieldClass}
                  value={director.email}
                  onChange={(e) => updateDirector(director.id, { email: e.target.value })}
                />
              </OnboardingField>
              <OnboardingField label="Phone">
                <input
                  className={fieldClass}
                  value={director.phone}
                  onChange={(e) => updateDirector(director.id, { phone: e.target.value })}
                />
              </OnboardingField>
              <OnboardingField label="BVN or NIN (11 digits)">
                <input
                  className={fieldClass}
                  value={director.bvn}
                  onChange={(e) =>
                    updateDirector(director.id, {
                      bvn: e.target.value.replace(/\D/g, '').slice(0, 11),
                    })
                  }
                />
              </OnboardingField>
              <OnboardingField label="Politically exposed person?">
                <select
                  className={fieldClass}
                  value={director.pep}
                  onChange={(e) => updateDirector(director.id, { pep: e.target.value })}
                >
                  <option value="">Select</option>
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </OnboardingField>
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
              <OnboardingField label="Full name">
                <input
                  className={fieldClass}
                  value={shareholder.fullName}
                  onChange={(e) => updateShareholder(shareholder.id, { fullName: e.target.value })}
                />
              </OnboardingField>
              <OnboardingField label="Shareholding%">
                <input
                  className={fieldClass}
                  value={shareholder.shareholding}
                  onChange={(e) =>
                    updateShareholder(shareholder.id, {
                      shareholding: e.target.value.replace(/[^\d.]/g, ''),
                    })
                  }
                />
              </OnboardingField>
              <OnboardingField label="Email">
                <input
                  className={fieldClass}
                  value={shareholder.email}
                  onChange={(e) => updateShareholder(shareholder.id, { email: e.target.value })}
                />
              </OnboardingField>
              <OnboardingField label="Phone">
                <input
                  className={fieldClass}
                  value={shareholder.phone}
                  onChange={(e) => updateShareholder(shareholder.id, { phone: e.target.value })}
                />
              </OnboardingField>
              <OnboardingField label="BVN or NIN (11 digits)">
                <input
                  className={fieldClass}
                  value={shareholder.bvn}
                  onChange={(e) =>
                    updateShareholder(shareholder.id, {
                      bvn: e.target.value.replace(/\D/g, '').slice(0, 11),
                    })
                  }
                />
              </OnboardingField>
              <OnboardingField label="Politically exposed person?">
                <select
                  className={fieldClass}
                  value={shareholder.pep}
                  onChange={(e) => updateShareholder(shareholder.id, { pep: e.target.value })}
                >
                  <option value="">Select</option>
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </OnboardingField>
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
    </div>
  );
}
