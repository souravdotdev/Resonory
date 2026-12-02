import { SiteFooter } from "@/app/site-footer";
import { SiteNav } from "@/app/site-nav";
import { SignupProvider } from "@/waitlist/signup";
import { WaitlistForm } from "@/waitlist/waitlist-form";
import { ClosingCta } from "./closing-cta";
import { ForgottenSave } from "./forgotten-save";

/**
 * The waitlist home page: the logo-only header, the hero (the forgotten save,
 * the headline, the paragraph, a signup form and the privacy line), the
 * features section, the closing call to action with a second signup form,
 * and the footer. Both forms share one signup state.
 */
export function WaitlistScreen() {
  return (
    <SignupProvider>
      <div className="flex flex-col bg-[radial-gradient(60%_50%_at_50%_46%,var(--color-surface-soft)_0%,var(--color-canvas)_100%)]">
        <SiteNav />
        <main id="main" className="flex grow items-center justify-center px-5 pt-[72px] pb-12">
          <div className="flex w-full max-w-[640px] flex-col items-center text-center">
            <ForgottenSave />
            <h1 className="text-[clamp(36px,4.4vw,60px)] leading-[1.06] font-[525] tracking-[-0.01em] text-balance text-text-heading">
              Everything you save online, back when you need it
            </h1>
            <p className="mt-5 max-w-[30em] text-[15px] leading-6 text-pretty text-text-body sm:text-[17px] sm:leading-7">
              Resonory keeps the articles, posts and videos you save, then hands them back while you
              browse or work on something related. No folders, no searching.
            </p>
            <WaitlistForm className="mt-10" />
            <p className="mt-4 max-w-[28em] text-[13px] leading-5 text-text-muted">
              Your library is <span className="font-medium text-text-heading">private to you</span>.
              We never sell your saves or show them to anyone.
            </p>
          </div>
        </main>
      </div>

      {/* The features section (#253) goes here, between the hero and the closing call to action. */}

      <ClosingCta />

      <SiteFooter>
        <p className="mt-2 text-pretty">
          Wikimedia Commons: Lofoten by Ximonic (Simo Räsänen), CC BY-SA 3.0; Faroe road by Sanshiro
          KUBOTA, CC BY 2.0. Unsplash: the other photos.
        </p>
      </SiteFooter>
    </SignupProvider>
  );
}
