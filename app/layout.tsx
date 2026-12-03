import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { Newsreader } from 'next/font/google';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { ViewTransitions } from 'next-view-transitions';
import { cn } from "@/lib/utils";
import "./globals.css";

// Italic serif for figure captions (components/figure.tsx), used as `font-serif`.
const serif = Newsreader({
    subsets: ['latin'],
    style: ['italic'],
    variable: '--font-serif',
    display: 'swap',
});

export const metadata: Metadata = {
    metadataBase: new URL('https://www.jessedoka.co/'),
    title: { default: 'Jesse Doka', template: '%s | Jesse Doka' },
    description: 'Developer',
    openGraph: {
        title: 'Jesse Doka',
        description: 'Developer',
        url: 'https://www.jessedoka.co/',
        siteName: 'Jesse Doka',
        locale: 'en_GB',
        type: 'website',
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
        },
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <ViewTransitions>
            <html
                lang="en"
                className={cn(
                    'text-black bg-white dark:text-white dark:bg-[#111010]',
                    GeistSans.variable,
                    GeistMono.variable,
                    serif.variable
                )}
            >
                <body>
                    <main>
                        {children}
                    </main>
                    <Analytics />
                    <SpeedInsights />
                </body>
            </html>
        </ViewTransitions>
    );
}
