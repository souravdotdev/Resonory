import Image from "next/image";

/**
 * A decorative Item chip for the sign-in proof: a 44px photograph, a card-title
 * and a Saved-ago meta line, Card fill, 12px radius and a hairline. Unlit chips
 * stay grayscale and dim; a returned one is less gray and carries the off-white
 * returned-Item dot. It is not a Library Item card: no menu, no link, no delete.
 */
export function ForgottenItemChip({
  title,
  meta,
  photo,
  returned = false,
  className,
}: {
  title: string;
  meta: string;
  photo: string;
  returned?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={
        "pointer-events-none relative flex items-center gap-3 rounded-xl border border-hairline bg-surface-card py-2 pr-3.5 pl-2 text-left " +
        (returned
          ? "shadow-[0_16px_32px_-18px_rgba(0,0,0,0.9)] grayscale-[0.35]"
          : "grayscale opacity-70") +
        (className ? ` ${className}` : "")
      }
    >
      <Image
        src={photo}
        alt=""
        width={44}
        height={44}
        className="block size-11 flex-none rounded-lg object-cover object-[40%_40%]"
      />
      <span className="flex min-w-0 flex-col">
        <span className="text-sm leading-5 font-[550] tracking-[-0.015em] whitespace-nowrap text-text-heading">
          {title}
        </span>
        <span className="text-[13px] leading-5 whitespace-nowrap text-text-secondary">{meta}</span>
      </span>
      {returned ? (
        <span className="absolute -top-[7px] -right-[7px] box-border size-4 rounded-full border-[3px] border-canvas bg-accent" />
      ) : null}
    </div>
  );
}
