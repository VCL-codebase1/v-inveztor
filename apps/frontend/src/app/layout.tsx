import { ServiceWorker } from './ServiceWorker';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Geist_Mono, Inter, Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  weight: ['400', '500', '600', '700'],
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  weight: ['400', '500', '600', '700'],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta-sans',
  weight: ['400', '500', '600', '700', '800'],
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  weight: ['400', '500', '600', '700'],
});

export const viewport: Viewport = { themeColor: '#2a4ab7' };
export const metadata: Metadata = {
  icons: { apple: '/icons/app-180.png' },
  title: 'V-Inveztor | Funding & financing marketplace',
  description:
    'Capital for every stage of your journey. Connect with lenders and investors for business, personal, and growth financing.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${plusJakartaSans.variable} ${spaceGrotesk.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
