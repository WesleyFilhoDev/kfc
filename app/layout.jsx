import './globals.css';

export const metadata = {
  title: 'KFC — Frango crocante de verdade',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#E4002B',
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800;900&family=Barlow:wght@400;500;600&display=swap" />
      </head>
      {/* a classe muda durante o loading (is-loading → is-ready), por isso o aviso de hidratação fica desligado */}
      <body className="is-loading" suppressHydrationWarning>{children}</body>
    </html>
  );
}
