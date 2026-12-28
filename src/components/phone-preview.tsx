/** The prepared message as it will appear in WhatsApp. Drawn by the site, not a conversation. */
export function PhonePreview({ message }: { message: string }) {
  return (
    <figure className="mx-auto w-full max-w-88">
      <div className="rounded-[2.25rem] border-8 border-ink bg-sand">
        <div className="flex items-center gap-3 rounded-t-[1.7rem] bg-leaf px-5 py-4 text-ivory">
          <span
            aria-hidden
            className="grid size-9 place-items-center rounded-full bg-gold font-display text-lg text-forest"
          >
            L
          </span>
          <span className="text-sm font-bold">LEAFY</span>
        </div>
        <div className="min-h-88 px-3 py-5">
          <p
            data-testid="whatsapp-message"
            className="ml-auto w-fit max-w-[94%] rounded-md rounded-tr-none bg-mist px-3.5 py-2.5 text-xs whitespace-pre-line"
          >
            {message}
          </p>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-soft">
        Preview of your message
      </figcaption>
    </figure>
  );
}
