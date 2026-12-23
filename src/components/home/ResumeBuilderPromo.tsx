import Link from 'next/link'

export function ResumeBuilderPromo() {
  return (
    <section aria-labelledby="resume-builder-promo-title" className="px-4 py-7 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 overflow-hidden rounded-2xl border border-blue-200 bg-gradient-to-r from-[#0d1f4e] via-[#173b83] to-[#2455b8] p-6 text-white shadow-lg sm:flex-row sm:items-center sm:p-8">
        <div className="flex min-w-0 items-start gap-4">
          <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/12 sm:flex" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 3.75h7l4 4v12.5a1.75 1.75 0 0 1-1.75 1.75h-9.5A1.75 1.75 0 0 1 5 20.25V5.5A1.75 1.75 0 0 1 6.75 3.75Z" />
              <path d="M14 4v4h4M8 13h8M8 17h8" />
            </svg>
          </div>
          <div>
            <span className="mb-2 inline-flex rounded-full bg-emerald-300/15 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-emerald-200">
              Free career tool
            </span>
            <h2 id="resume-builder-promo-title" className="!text-white text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
              Build Your Professional Resume — Free
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100 sm:text-base">
              Create a polished CV with professional templates, colour themes and guided writing. No account required to get started.
            </p>
          </div>
        </div>
        <Link
          href="/resume/build"
          className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#f07020] px-6 py-4 text-center text-base font-extrabold text-white no-underline shadow-md transition hover:bg-[#dc5d12] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:w-auto"
        >
          Create Your Free Resume
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </Link>
      </div>
    </section>
  )
}
