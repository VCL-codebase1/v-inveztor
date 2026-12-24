import { notFound } from 'next/navigation';

export function requireDesignPreview() {
  if (process.env.NODE_ENV !== 'development' || process.env.FRONTEND_DESIGN_PREVIEW !== '1') {
    notFound();
  }
}
