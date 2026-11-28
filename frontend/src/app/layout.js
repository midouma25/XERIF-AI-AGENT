import { IBM_Plex_Sans_Arabic, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const arabicSans = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-sans-ar',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata = {
  title: 'XERIF-AI AGENT | مركز القيادة الذكي',
  description: 'Autonomous Multi-Tier Hybrid AI Workstation powered by RTX 2060 & Cloud Intelligence',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className={`dark ${arabicSans.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-obsidian-950 font-sans text-slate-100 antialiased selection:bg-cyan-500/30 selection:text-cyan-100">
        {children}
      </body>
    </html>
  );
}