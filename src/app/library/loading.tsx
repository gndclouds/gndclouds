/** Mirrors LibraryLanding's split columns so the swap to content is quiet. */
export default function Loading() {
  return (
    <main className="min-h-screen w-full flex flex-col overflow-x-hidden bg-primary-gray font-inter max-md:overflow-y-auto md:h-[100dvh] md:max-h-[100dvh] md:min-h-0 md:overflow-hidden dark:bg-backgroundDark">
      <div className="flex min-h-0 flex-1 flex-col max-md:flex-none md:flex-row">
        {/* Left: intro panel */}
        <div className="flex w-full max-w-full flex-col bg-primary-gray md:min-h-0 md:w-1/3 md:min-w-0 md:overflow-hidden px-4 py-4 sm:p-6 max-md:pb-0 md:pt-4 md:pb-4 md:pl-2 md:pr-2 dark:bg-backgroundDark">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-primary-white max-md:flex-none dark:bg-[#242424] px-6 py-8 sm:px-7 sm:py-9">
            <div className="h-4 w-16 animate-pulse rounded bg-primary-black/[0.06] dark:bg-white/[0.06]" />
            <div className="mt-6 h-7 w-24 animate-pulse rounded-full bg-primary-black/[0.06] dark:bg-white/[0.06]" />
            <div className="mt-4 h-8 w-40 animate-pulse rounded bg-primary-black/[0.06] dark:bg-white/[0.06]" />
            <div className="mt-4 space-y-2">
              <div className="h-4 w-full animate-pulse rounded bg-primary-black/[0.06] dark:bg-white/[0.06]" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-primary-black/[0.06] dark:bg-white/[0.06]" />
            </div>
            <div className="mt-6 h-4 w-20 animate-pulse rounded bg-primary-black/[0.06] dark:bg-white/[0.06]" />
            <div className="mt-8 space-y-3 border-t border-gray-200/90 pt-8 dark:border-gray-600/50">
              {Array.from({ length: 4 }, (_, i) => (
                <div
                  key={i}
                  className="h-5 w-28 animate-pulse rounded bg-primary-black/[0.06] dark:bg-white/[0.06]"
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right: controls + cards */}
        <div className="flex min-h-0 w-full max-w-full flex-1 flex-col px-4 pb-0 pt-0 sm:px-6 md:w-2/3 md:min-w-0 md:pb-0 md:pl-4 md:pr-0">
          <div className="pb-4 pt-4">
            <div className="flex flex-col gap-2 rounded-2xl bg-primary-white/80 px-2 py-2 dark:bg-zinc-900/55 sm:px-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                <div className="h-10 min-w-0 flex-1 animate-pulse rounded-xl bg-gray-100/85 dark:bg-zinc-800/80" />
                <div className="h-9 w-full animate-pulse rounded-xl bg-gray-100/85 dark:bg-zinc-800/80 sm:w-20" />
              </div>
              <div className="flex flex-wrap gap-1.5 px-1">
                {Array.from({ length: 5 }, (_, i) => (
                  <div
                    key={i}
                    className="h-5 w-16 animate-pulse rounded-md bg-gray-100/85 dark:bg-zinc-800/80"
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-6">
            {[0, 1].map((column) => (
              <div
                key={column}
                className="flex min-w-0 flex-1 flex-col gap-5 sm:gap-6"
              >
                {Array.from({ length: 3 }, (_, i) => (
                  <div
                    key={i}
                    className="overflow-hidden rounded-2xl border border-primary-black/[0.08] bg-primary-white dark:border-white/[0.08] dark:bg-zinc-900"
                  >
                    <div className="p-3 pb-0">
                      <div className="aspect-[3/2] w-full animate-pulse rounded-xl bg-primary-gray/60 dark:bg-zinc-800/90" />
                    </div>
                    <div className="px-4 pb-4 pt-4">
                      <div className="h-5 w-3/4 animate-pulse rounded bg-primary-black/[0.06] dark:bg-white/[0.06]" />
                      <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-primary-black/[0.06] dark:bg-white/[0.06]" />
                      <div className="mt-3 h-4 w-16 animate-pulse rounded-md bg-primary-black/[0.06] dark:bg-white/[0.06]" />
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
