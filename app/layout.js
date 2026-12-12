import Script from 'next/script';
import './globals.css';

export const metadata = {
  title: 'OS Lab — interactive operating systems',
  description:
    'Learn operating systems by watching them run: schedulers, paging, deadlock and concurrency as live simulations.'
};

/* Applies the saved theme before first paint. Without this the page renders
   light and then flips, which is worse than a slow load. */
const themeScript = `
try {
  var t = localStorage.getItem('oslab-theme');
  if (t) document.documentElement.dataset.theme = t;
} catch (e) {}
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        {/* next/script rather than a bare <script>: React 19 warns about
            script tags rendered inside a component, and this one must land in
            the initial HTML to beat the first paint. */}
        <Script
          id="theme-before-paint"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
