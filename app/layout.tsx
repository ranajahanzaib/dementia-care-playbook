import Providers from "@/components/providers";
import type { ReactNode } from "react";
import "./style.css";
export const metadata = {
  title: "CareCircle Playbook",
  description: "A shared space for everyday family care.",
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
