'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  ActionRow,
  FileUpload,
  INDIVIDUAL_FUND_SOURCES,
  OnboardingField,
  OnboardingFrame,
  StepBankFields,
  StepPin,
  StepReviewList,
  StepShell,
  SubmittedView,
  fieldClass,
  resolveAccountName,
} from '@/components/onboarding/shared';
import { isWeakPin } from '@/lib/idf-vendor-onboarding';
import {
  emptyIndividualDraft,
  loadIndividualDraft,
  saveIndividualDraft,
  type FinancierIndividualDraft,
} from '@/lib/idf-financier-individual';

const STEPS = [
  {
    title: 'Personal details',
    copy: 'Compliance checks every item. Accurate details speed up approval.',
    illustration: '/images/onboarding/step-5-contacts.png',
  },
  {
    title: 'Residential address',
    copy: 'Compliance checks every item. Accurate details speed up approval.',
    illustration: '/images/onboarding/step-3-location.png',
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

const TOTAL = 6;

export function FinancierIndividualOnboarding() {
  const router = useRouter();
  const [draft, setDraft] = useState<FinancierIndividualDraft>(emptyIndividualDraft);
  const [error, setError] = useState('');
  const [hidePin, setHidePin] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = loadIndividualDraft();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the draft is in localStorage, which is only readable after hydration
    if (saved) setDraft(saved);
    setReady(true);
  }, []);

  const stepMeta = STEPS[Math.min(draft.step, TOTAL) - 1]!;

  const reviewItems = useMemo(
    () => [
      {
        label: 'Personal',
        value: draft.fullName
          ? `${draft.title ? `${draft.title} ` : ''}${draft.fullName}${
              draft.dateOfBirth ? ` · born ${draft.dateOfBirth}` : ''
            }${draft.occupation ? ` · ${draft.occupation}` : ''}`
          : 'Not entered yet',
        step: 1,
      },
      {
        label: 'Identity',
        value: draft.ninFile ? 'NIN uploaded' : 'NIN not uploaded',
        step: 1,
      },
      {
        label: 'Address',
        value: draft.residentialAddress
          ? `${draft.residentialAddress}${draft.nipost ? ` · NIPOST ${draft.nipost}` : ''}`
          : 'Address not entered yet',
        step: 2,
      },
      {
        label: 'Source of funds',
        value: draft.sourceOfFunds
          ? `${draft.sourceOfFunds}${draft.proofOfFundsFile ? ' · proof uploaded' : ''}`
          : 'Not selected yet',
        step: 3,
      },
      {
        label: 'Bank',
        value: draft.accountVerified
          ? `${draft.bankName} ···${draft.accountNumber.slice(-4)} · ${draft.accountName}`
          : 'Bank details incomplete',
        step: 4,
      },
      {
        label: 'Transaction PIN',
        value: draft.pin.length === 4 ? '4-digit PIN created' : 'PIN not created yet',
        step: 5,
      },
    ],
    [draft],
  );

  function update(patch: Partial<FinancierIndividualDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    setError('');
  }

  function persist(next: FinancierIndividualDraft) {
    setDraft(next);
    saveIndividualDraft(next);
  }

  function goTo(step: number) {
    persist({ ...draft, step });
    setError('');
  }

  function saveAndLeave() {
    saveIndividualDraft(draft);
    router.push('/products');
  }

  function validate(): string {
    switch (draft.step) {
      case 1:
        if (
          !draft.ninFile ||
          !draft.title.trim() ||
          !draft.fullName.trim() ||
          !draft.dateOfBirth ||
          !draft.occupation.trim()
        ) {
          return 'Upload your NIN and complete title, full name, date of birth, and occupation.';
        }
        return '';
      case 2:
        if (
          !draft.utilityBillFile ||
          !draft.residentialAddress.trim() ||
          draft.nipost.replace(/\D/g, '').length !== 11
        ) {
          return 'Upload a utility bill and enter the residential address with an 11-digit NIPOST code.';
        }
        return '';
      case 3:
        if (!draft.sourceOfFunds || !draft.proofOfFundsFile) {
          return 'Select a source of funds and upload proof.';
        }
        return '';
      case 4:
        if (
          !draft.bankName.trim() ||
          draft.accountNumber.replace(/\D/g, '').length !== 10 ||
          !draft.accountVerified
        ) {
          return 'Enter the bank details and wait for the account name to verify.';
        }
        return '';
      case 5:
        if (draft.pin.length !== 4 || draft.confirmPin.length !== 4)
          return 'Enter and confirm a 4-digit PIN.';
        if (draft.pin !== draft.confirmPin) return 'PINs do not match.';
        if (isWeakPin(draft.pin))
          return 'Too easy to guess. Avoid repeats or sequences like 1111 or 1234.';
        return '';
      case 6:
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

  function resolveAccount(bankName: string, accountNumber: string) {
    update({
      bankName,
      ...resolveAccountName(bankName, accountNumber, draft.fullName),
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
          copy="We have your personal details, documents and bank account. You can sign in any time to see where your application stands."
          bullets={[
            'Compliance reviews your details and documents.',
            'We email and SMS you the moment there is an update.',
            'Then browse opportunities and place your first bid.',
          ]}
          minInvestment="₦500,000"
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
                Personal details
              </h1>
              <p className="mt-1 text-[0.86rem] text-[#5d6b78]">
                We verify your Identity. Upload your NIN slip or card.
              </p>
            </div>
            <FileUpload
              title="Upload NIN slip or card"
              hint="PDF, JPG or PNG up to 10MB"
              value={draft.ninFile}
              onChange={(ninFile) => update({ ninFile })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <OnboardingField label="Title">
                <input
                  className={fieldClass}
                  placeholder="Enter title"
                  value={draft.title}
                  onChange={(e) => update({ title: e.target.value })}
                />
              </OnboardingField>
              <OnboardingField label="Full name">
                <input
                  className={fieldClass}
                  placeholder="Enter full name"
                  value={draft.fullName}
                  onChange={(e) => update({ fullName: e.target.value })}
                />
              </OnboardingField>
              <OnboardingField label="Date of birth">
                <input
                  className={fieldClass}
                  type="date"
                  value={draft.dateOfBirth}
                  onChange={(e) => update({ dateOfBirth: e.target.value })}
                />
              </OnboardingField>
              <OnboardingField label="Occupation">
                <input
                  className={fieldClass}
                  placeholder="e.g. Surgeon"
                  value={draft.occupation}
                  onChange={(e) => update({ occupation: e.target.value })}
                />
              </OnboardingField>
            </div>
          </div>
        ) : null}

        {draft.step === 2 ? (
          <div className="flex flex-col gap-4">
            <div>
              <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">
                Residential address
              </h1>
              <p className="mt-1 text-[0.86rem] text-[#5d6b78]">
                Your utility bill must show this address and be no older than 3 months.
              </p>
            </div>
            <FileUpload
              title="Utility bill"
              hint="PDF, JPG or PNG up to 10MB"
              value={draft.utilityBillFile}
              onChange={(utilityBillFile) => update({ utilityBillFile })}
            />
            <OnboardingField label="Residential address">
              <input
                className={fieldClass}
                value={draft.residentialAddress}
                onChange={(e) => update({ residentialAddress: e.target.value })}
              />
            </OnboardingField>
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

        {draft.step === 3 ? (
          <div className="flex flex-col gap-4">
            <div>
              <h1 className="text-[1.3rem] font-semibold text-[#0d2242] sm:text-[1.45rem]">
                Source of funds
              </h1>
              <p className="mt-1 text-[0.86rem] text-[#5d6b78]">
                We are required to ask where the money you invest comes from.
              </p>
            </div>
            <OnboardingField label="Source of funds">
              <select
                className={fieldClass}
                value={draft.sourceOfFunds}
                onChange={(e) => update({ sourceOfFunds: e.target.value })}
              >
                <option value="">Select one</option>
                {INDIVIDUAL_FUND_SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
              </select>
            </OnboardingField>
            <FileUpload
              title="Proof of funds"
              hint="Bank statement, payslip of similar"
              value={draft.proofOfFundsFile}
              onChange={(proofOfFundsFile) => update({ proofOfFundsFile })}
            />
            <OnboardingField label="Tax ID (TIN), optional">
              <input
                className={fieldClass}
                value={draft.tin}
                onChange={(e) => update({ tin: e.target.value })}
              />
            </OnboardingField>
          </div>
        ) : null}

        {draft.step === 4 ? (
          <StepBankFields
            title="Bank account"
            copy="This is your Operational Account. Top-ups come from it and wallet withdrawals go back to it. Minimum investment: ₦500,000."
            bankName={draft.bankName}
            accountNumber={draft.accountNumber}
            accountName={draft.accountName}
            accountVerified={draft.accountVerified}
            onBankName={(bankName) => resolveAccount(bankName, draft.accountNumber)}
            onAccountNumber={(accountNumber) => resolveAccount(draft.bankName, accountNumber)}
          />
        ) : null}

        {draft.step === 5 ? (
          <StepPin
            pin={draft.pin}
            confirmPin={draft.confirmPin}
            hidePin={hidePin}
            setHidePin={setHidePin}
            onChangePin={(pin) => update({ pin })}
            onChangeConfirm={(confirmPin) => update({ confirmPin })}
            intro="You'll enter this PIN to approve funds leaving your account. Choose one only you know."
          />
        ) : null}

        {draft.step === 6 ? (
          <StepReviewList
            items={reviewItems}
            onEdit={goTo}
            subtitle="Check everything, accept the agreement, then send it for verification."
            agreement="I confirm the details are accurate and I agree to IDF financier terms, including how my identity and funding data are processed."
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
