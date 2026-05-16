import type { Metadata } from "next";

import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "DrukCred",
  description: "Trusted Digital Credentials for Bhutan",
  icons: {
    icon: "/drukcred-logo.svg",
    apple: "/drukcred-logo.svg",
  },
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
