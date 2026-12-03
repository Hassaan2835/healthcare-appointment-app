import Hero from "@/components/Hero";
import Services from "@/components/Services";
import HowItWorks from "@/components/HowItWorks";
import FeaturedDoctors from "@/components/FeaturedDoctors";
import WhyChooseUs from "@/components/WhyChooseUs";
import Testimonials from "@/components/Testimonials";
import { organizationJsonLd, pageMetadata } from "@/lib/seo";

export const metadata = {
  ...pageMetadata({
    title: "HealthCare - Premium Doctor Appointments",
    path: "/",
  }),
  // Home uses the site's default title as-is instead of the template,
  // which would repeat the brand name.
  title: { absolute: "HealthCare - Premium Doctor Appointments" },
};

// Day 25: structured data so search engines understand the clinic
// (name, area served, specialties) instead of guessing from the markup.
export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationJsonLd()),
        }}
      />
      <Hero />
      <Services />
      <HowItWorks />
      <FeaturedDoctors />
      <WhyChooseUs />
      <Testimonials />
    </>
  );
}
