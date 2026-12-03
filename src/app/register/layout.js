// Day 25: registration is a client component and must never be
// indexed, so its metadata lives in this server layout.
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Create Account",
  description: "Create your HealthCare Appointments account to book visits with verified doctors.",
  path: "/register",
  noindex: true,
});

export default function RegisterLayout({ children }) {
  return children;
}
