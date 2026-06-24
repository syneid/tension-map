import './globals.css';

export const metadata = {
  title: 'Tension Map',
  description: 'Paste any argument — see what it isn\'t resolving',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
