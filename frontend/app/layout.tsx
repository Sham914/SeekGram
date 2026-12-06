import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider, CollegesProvider, EventsProvider, ReviewsProvider, KEAMProvider } from './providers';
import Header from '@/components/Header';

export const metadata: Metadata = {
  title: 'SeekGram : Your Gateway to Kerala\'s Tech Ecosystem',
  description: 'Discover hackathons, explore engineering colleges, and predict your KEAM rank - all in one place. Join Kerala\'s largest tech community today.',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AuthProvider>
          <CollegesProvider>
            <EventsProvider>
              <ReviewsProvider>
                <KEAMProvider>
                  <div className="min-h-screen bg-gray-50">
                    <Header />
                    <main>{children}</main>
                  </div>
                </KEAMProvider>
              </ReviewsProvider>
            </EventsProvider>
          </CollegesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
