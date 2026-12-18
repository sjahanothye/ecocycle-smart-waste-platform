import React from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { EcoChatbot } from '@/components/ai/EcoChatbot';

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8faf8] dark:bg-slate-950">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <EcoChatbot />
    </div>
  );
}
