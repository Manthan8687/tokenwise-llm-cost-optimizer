import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";
import ReloadScrollReset from "./ReloadScrollReset";

export const metadata: Metadata = {
  title: "TokenWise — LLM Cost Optimizer",

  description:
    "Find the cheapest model stack that meets your quality bar. Free LLM API cost optimization.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ReloadScrollReset />

        {children}
      </body>
    </html>
  );
}