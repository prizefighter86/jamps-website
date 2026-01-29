import './globals.css';
import { Providers } from './providers';

export const metadata = {
  title: 'JAMPS OS | v2.0',
  description: 'Retro software discovery platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
