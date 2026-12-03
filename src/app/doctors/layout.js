// Day 25: the doctors listing is a client component, so its metadata
// lives in this server layout instead — search engines get a real
// title and description for the page patients land on most.
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Find a Doctor",
  description:
    "Browse verified doctors in Rawalpindi and Islamabad by specialty, fee and experience — and book an appointment in minutes.",
  path: "/doctors",
});

export default function DoctorsLayout({ children }) {
  return children;
}
