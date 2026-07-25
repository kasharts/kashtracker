import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kash Tracker",
  description: "Personal finance tracker for DBB salary + Kash Arts income.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Kash Tracker",
  },
};

export const viewport: Viewport = {
  themeColor: "#17181c",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  // Lets content/fixed elements extend under the iOS notch/home indicator
  // so we can pad for it ourselves instead of the browser clipping it.
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-dvh bg-background text-foreground">
        <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background">
          {children}
        </div>
      </body>
    </html>
  );
}
