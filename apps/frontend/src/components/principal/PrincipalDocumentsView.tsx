'use client';

import { useState } from 'react';
import { Modal } from '@/components/portal/ui/Modal';
import { PORTAL_CARD, PORTAL_CARD_TITLE } from '@/components/portal/ui/card';
import { toast } from '@/lib/portal/toast';
import { usePrincipalPortal } from '@/lib/principal-portal/store';
import type { PrincipalAgreementItem, PrincipalDocumentItem } from '@/lib/principal-portal/types';
import { cn } from '@/lib/cn';
import { PrincipalHeroBanner, StatusPill } from './PrincipalUi';

function FileIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-[#475569] dark:text-slate-400"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

export function PrincipalDocumentsView() {
  const { documents, agreements, uploadDocument, acceptAgreement } = usePrincipalPortal();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docFile, setDocFile] = useState('');
  const [viewingDoc, setViewingDoc] = useState<PrincipalDocumentItem | null>(null);
  const [reviewingAgr, setReviewingAgr] = useState<PrincipalAgreementItem | null>(null);

  const processingCount = documents.filter((d) => d.status === 'processing').length;

  const handleUpload = () => {
    if (!docTitle.trim()) {
      toast.error('Please enter a document title.');
      return;
    }
    uploadDocument(docTitle, docFile || `${docTitle.toLowerCase().replace(/\s+/g, '-')}.pdf`);
    toast.success('Document uploaded and scanned');
    setDocTitle('');
    setDocFile('');
    setUploadOpen(false);
  };

  return (
    <div className="animate-smart-ease-out space-y-5">
      <PrincipalHeroBanner
        title="Documents"
        subtitle="Your KYC files and agreements."
        pills={[`${documents.length} files`, `${processingCount} processing`]}
        icon={
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        }
      />

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-xs text-[#64748B] dark:text-slate-400">
          Upload supporting files any time. New files are scanned before compliance verification;
          the preview simulates upload.
        </p>
        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="shadow-btn-glow shrink-0 cursor-pointer self-start rounded-xl bg-portal-navy px-4 py-2.5 text-xs font-bold text-white sm:self-auto"
        >
          + Upload document
        </button>
      </div>

      {/* Documents */}
      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>Documents</h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between gap-4 px-5 py-3.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <FileIcon />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-[#0B1526] dark:text-white">
                    {doc.title}
                  </p>
                  <p className="truncate text-xs text-[#64748B] dark:text-slate-400">
                    {doc.subtitle}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                <StatusPill label="Available" tone="green" />
                <button
                  type="button"
                  onClick={() => setViewingDoc(doc)}
                  className="cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1526] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  View
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Agreements */}
      <section className={cn(PORTAL_CARD, 'overflow-hidden')}>
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className={PORTAL_CARD_TITLE}>Agreements</h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {agreements.map((agr) => (
            <div
              key={agr.id}
              className="flex items-center justify-between gap-4 px-5 py-3.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <FileIcon />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-[#0B1526] dark:text-white">
                    {agr.title}
                  </p>
                  <p className="truncate text-xs text-[#64748B] dark:text-slate-400">
                    {agr.subtitle}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                {agr.status === 'accepted' ? (
                  <>
                    <StatusPill label="Accepted" tone="green" />
                    <button
                      type="button"
                      onClick={() => setReviewingAgr(agr)}
                      className="cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1526] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      View
                    </button>
                  </>
                ) : (
                  <>
                    <StatusPill label="Action required" tone="amber" />
                    <button
                      type="button"
                      onClick={() => setReviewingAgr(agr)}
                      className="cursor-pointer rounded-xl bg-portal-navy px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#16305c]"
                    >
                      Review
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload document"
      >
        <div className="space-y-3">
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Supporting files are scanned before compliance review.
          </p>
          <label className="block text-xs font-semibold text-[#0B1526] dark:text-white">
            Document name
            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="e.g. Board resolution 2026"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0B1526] outline-none focus:border-portal-navy dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </label>
          <label className="block text-xs font-semibold text-[#0B1526] dark:text-white">
            Select file
            <input
              type="file"
              onChange={(e) => setDocFile(e.target.files?.[0]?.name ?? '')}
              className="mt-1.5 block w-full text-xs text-[#64748B]"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleUpload}
              className="cursor-pointer rounded-xl bg-portal-navy px-4 py-2 text-xs font-bold text-white"
            >
              Upload file
            </button>
          </div>
        </div>
      </Modal>

      {/* View Document Modal */}
      <Modal
        open={Boolean(viewingDoc)}
        onClose={() => setViewingDoc(null)}
        title={viewingDoc?.title ?? ''}
      >
        {viewingDoc && (
          <div className="space-y-4">
            <p className="text-xs text-[#64748B] dark:text-slate-400">{viewingDoc.subtitle}</p>
            <div className="rounded-xl border border-[#E6EAF2] bg-[#F8FAFC] p-4 text-xs dark:border-slate-800 dark:bg-slate-950/60">
              <p className="font-mono font-semibold text-[#0B1526] dark:text-white">
                {viewingDoc.fileName}
              </p>
              <p className="mt-1 text-[#64748B]">
                Verified &amp; archived in V-Inveztor compliance vault.
              </p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setViewingDoc(null)}
                className="cursor-pointer rounded-xl bg-portal-navy px-4 py-2 text-xs font-bold text-white"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Agreement Modal */}
      <Modal
        open={Boolean(reviewingAgr)}
        onClose={() => setReviewingAgr(null)}
        title={reviewingAgr?.title ?? ''}
      >
        {reviewingAgr && (
          <div className="space-y-4">
            <p className="text-xs text-[#64748B] dark:text-slate-400">{reviewingAgr.subtitle}</p>
            <p className="text-xs leading-relaxed text-[#334155] dark:text-slate-300">
              {reviewingAgr.summary}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewingAgr(null)}
                className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#475569]"
              >
                Close
              </button>
              {reviewingAgr.status === 'action_required' && (
                <button
                  type="button"
                  onClick={() => {
                    acceptAgreement(reviewingAgr.id);
                    toast.success(`${reviewingAgr.title} accepted`);
                    setReviewingAgr(null);
                  }}
                  className="cursor-pointer rounded-xl bg-portal-navy px-4 py-2 text-xs font-bold text-white"
                >
                  Accept agreement
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
