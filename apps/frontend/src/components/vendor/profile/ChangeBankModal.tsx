'use client';

import { useState, type FormEvent } from 'react';
import { Modal } from '@/components/portal/ui/Modal';
import { SliderProgressBar } from '@/components/portal/SliderProgressBar';
import {
  DIALOG_BTN,
  DIALOG_BTN_OUTLINE,
  DIALOG_BTN_PRIMARY,
  DialogTextField,
  DialogTitle,
} from '@/components/portal/ui/dialog';
import { toast } from '@/lib/portal/toast';
import { useVendorIdentity } from '@/lib/vendor-portal/store';
import { cn } from '@/lib/cn';

interface ChangeBankModalProps {
  open: boolean;
  onClose: () => void;
}

type Step = 1 | 2;

const TITLES: Record<Step, string> = {
  1: 'Change bank account',
  2: "Confirm it's you",
};

const NOTICES: Record<Step, string> = {
  1: "Withdrawals go to this account. For your protection we'll ask for your PIN and a one-time code, notify your representative, and log this change.",
  2: 'Enter your transaction PIN and the 6-digit code sent to your registered phone',
};

const VALUE_INPUT = 'font-jakarta text-[15px] font-normal text-[#444]';
const CODE_INPUT = 'font-jakarta text-[25.5px] font-normal text-[#101010]';
const GLOW = 'shadow-[0_0_18px_rgba(120,190,255,0.45)]';

const digitsOnly = (v: string, max: number) => v.replace(/\D/g, '').slice(0, max);

/** Two-step "Change bank account" request: new account details, then PIN + one-time code. */
export function ChangeBankModal({ open, onClose }: ChangeBankModalProps) {
  const { vendorName } = useVendorIdentity();
  const [step, setStep] = useState<Step>(1);
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [pin, setPin] = useState('');
  const [otp, setOtp] = useState('');

  const close = () => {
    setStep(1);
    setBankName('');
    setAccountNumber('');
    setPin('');
    setOtp('');
    onClose();
  };

  const accountResolved = accountNumber.length === 10;
  const ready =
    step === 1
      ? bankName.trim().length > 1 && accountResolved
      : pin.length === 4 && otp.length === 6;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    if (step === 1) {
      setStep(2);
      return;
    }
    close();
    toast.success('Request made successfully');
  };

  return (
    <Modal
      open={open}
      onClose={close}
      persistent
      hideClose
      variant="dialog"
      width={656}
      bodyClassName="sm:pb-[36px]"
      title={<DialogTitle className="relative -top-[4px]">{TITLES[step]}</DialogTitle>}
    >
      <form onSubmit={onSubmit} noValidate>
        <SliderProgressBar variant="pill" percent={step * 50} className="h-[6.5px]" />

        <p
          className={cn(
            'font-jakarta mt-[32px] rounded-[18px] bg-[#FFE7A2] px-[16px] text-[16.5px] leading-[21px] font-medium text-[#A35F05]',
            step === 1 ? 'py-[22px]' : 'py-[21px] pr-[44px]',
          )}
        >
          {NOTICES[step]}
        </p>

        <div
          className={cn(
            'flex flex-col',
            step === 1 ? 'mt-[24px] gap-[11.5px]' : 'mt-[27px] gap-[15.5px]',
          )}
        >
          {step === 1 ? (
            <>
              <DialogTextField
                label="Bank name"
                value={bankName}
                onChange={setBankName}
                placeholder="Enter bank name"
                autoFocus
                inputClassName={cn(VALUE_INPUT, bankName && GLOW)}
              />
              <div>
                <DialogTextField
                  label="Account number"
                  value={accountNumber}
                  onChange={(v) => setAccountNumber(digitsOnly(v, 10))}
                  placeholder="10 digits"
                  inputMode="numeric"
                  maxLength={10}
                  inputClassName={cn(VALUE_INPUT, accountNumber && GLOW)}
                />
                {accountResolved && (
                  <p className="font-jakarta mt-[10px] pl-[8px] text-[13.4px] leading-5 text-[#1B9A6C]">
                    ✓ {vendorName.toUpperCase()} · matches your registered name
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <DialogTextField
                label="Transaction PIN"
                value={pin}
                onChange={(v) => setPin(digitsOnly(v, 4))}
                placeholder=""
                inputMode="numeric"
                maxLength={4}
                autoFocus
                inputClassName={cn(CODE_INPUT, pin && GLOW)}
              />
              <DialogTextField
                label="One-time code"
                value={otp}
                onChange={(v) => setOtp(digitsOnly(v, 6))}
                placeholder=""
                inputMode="numeric"
                maxLength={6}
                inputClassName={cn(CODE_INPUT, otp && GLOW)}
              />
            </>
          )}
        </div>

        <div
          className={cn(
            'flex justify-end gap-[22px]',
            step === 1
              ? accountResolved
                ? 'mt-[32px] pb-[11px]'
                : 'mt-[24px]'
              : 'mt-[33px] pb-[4px]',
          )}
        >
          <button type="button" onClick={close} className={cn(DIALOG_BTN, DIALOG_BTN_OUTLINE)}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={!ready}
            className={cn(
              DIALOG_BTN,
              ready ? DIALOG_BTN_PRIMARY : '!opacity-100 bg-[#E1F5EA] text-[#0E2A33] shadow-none',
            )}
          >
            {step === 2 && ready ? 'Confirm request' : 'Continue'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
