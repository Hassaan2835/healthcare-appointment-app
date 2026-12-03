// Day 25: sign-in is a client component and must never be indexed,
// so its metadata lives in this server layout.
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Sign In",
  description: "Sign in to your HealthCare Appointments account to manage your bookings.",
  path: "/login",
  noindex: true,
});

export default function LoginLayout({ children }) {
  return children;
}
