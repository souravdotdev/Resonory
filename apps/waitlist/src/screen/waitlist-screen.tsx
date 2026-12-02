import { SiteFooter } from "@/app/site-footer";
import { SiteNav } from "@/app/site-nav";
import { Toaster } from "@/components/ui/sonner";
import { SignupProvider } from "@/waitlist/signup";
import { ClosingCta } from "./closing-cta";
import { FeaturesSection } from "./features/features-section";
import { Hero } from "./hero";

/**
 * The waitlist home page: the logo-only header, the hero (the forgotten save,
 * the headline, the paragraph, a signup form and the privacy line), the
 * features section, the closing call to action with a second signup form,
 * and the footer. Both forms post through one signup provider, and their
 * joining, joined and error states show as toasts.
 */
export function WaitlistScreen() {
  return (
    <SignupProvider>
      <div className="flex flex-col bg-[radial-gradient(60%_50%_at_50%_46%,var(--color-surface-soft)_0%,var(--color-canvas)_100%)]">
        <SiteNav />
        <main id="main" className="flex grow items-center justify-center px-5 pt-[72px] pb-12">
          <Hero />
        </main>
      </div>

      <FeaturesSection />

      <ClosingCta />

      <SiteFooter />
      <Toaster />
    </SignupProvider>
  );
}
