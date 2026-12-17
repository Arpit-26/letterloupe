export function HeroLensFallback() {
  return (
    <div
      className="relative h-[132px] md:h-96 flex items-center justify-center select-none overflow-hidden"
      aria-hidden="true"
    >
      <div className="absolute left-8 top-3 md:left-2 md:top-6 w-[30px] h-[30px] md:w-14 md:h-16 rounded-sm md:rounded-tile bg-surface border border-outline border-b-[4px] md:border-b-[7px] border-b-tile-edge flex items-center justify-center font-tile text-tile-sm md:text-tile-lg text-on-surface-variant opacity-45 blur-[2px] -rotate-12">
        T
      </div>
      <div className="absolute right-8 bottom-3 md:right-4 md:top-4 md:bottom-auto w-[30px] h-[30px] md:w-14 md:h-16 rounded-sm md:rounded-tile bg-surface border border-outline border-b-[4px] md:border-b-[7px] border-b-tile-edge flex items-center justify-center font-tile text-tile-sm md:text-tile-lg text-on-surface-variant opacity-45 blur-[2px] rotate-12">
        P
      </div>
      <div className="hidden md:flex absolute left-4 bottom-8 w-14 h-16 rounded-tile bg-surface border border-outline border-b-[7px] border-b-tile-edge items-center justify-center font-tile text-tile-lg text-on-surface-variant opacity-40 blur-[2px] rotate-6">
        M
      </div>
      <div className="hidden md:flex absolute right-2 bottom-6 w-14 h-16 rounded-tile bg-surface border border-outline border-b-[7px] border-b-tile-edge items-center justify-center font-tile text-tile-lg text-on-surface-variant opacity-40 blur-[2px] -rotate-6">
        E
      </div>

      <div className="relative w-[120px] h-[120px] md:w-72 md:h-72 rounded-full bg-surface-container-low border-2 border-primary flex items-center justify-center md:p-gutter-xl">
        <span className="absolute top-2 right-4 md:top-6 md:right-9 w-2.5 h-2.5 md:w-4 md:h-4 rounded-full bg-tangerine" />
        <div className="grid grid-cols-3 gap-gutter-xs md:gap-gutter-md px-gutter-sm md:px-0">
          <div className="w-[30px] h-[30px] md:w-14 md:h-16 rounded-sm md:rounded-tile bg-surface border border-outline border-b-[4px] md:border-b-[7px] border-b-tile-edge flex items-center justify-center font-tile text-tile-sm md:text-tile-lg text-on-surface">
            W
          </div>
          <div className="w-[30px] h-[30px] md:w-14 md:h-16 rounded-sm md:rounded-tile bg-primary border border-primary border-b-[4px] md:border-b-[7px] border-b-primary-edge flex items-center justify-center font-tile text-tile-sm md:text-tile-lg text-on-primary">
            O
          </div>
          <div className="w-[30px] h-[30px] md:w-14 md:h-16 rounded-sm md:rounded-tile bg-surface border border-outline border-b-[4px] md:border-b-[7px] border-b-tile-edge flex items-center justify-center font-tile text-tile-sm md:text-tile-lg text-on-surface">
            R
          </div>
          <div className="w-[30px] h-[30px] md:w-14 md:h-16 rounded-sm md:rounded-tile bg-surface border border-outline border-b-[4px] md:border-b-[7px] border-b-tile-edge flex items-center justify-center font-tile text-tile-sm md:text-tile-lg text-on-surface">
            D
          </div>
          <div className="w-[30px] h-[30px] md:w-14 md:h-16 rounded-sm md:rounded-tile bg-surface border border-outline border-b-[4px] md:border-b-[7px] border-b-tile-edge flex items-center justify-center font-tile text-tile-sm md:text-tile-lg text-on-surface">
            S
          </div>
          <div className="w-[30px] h-[30px] md:w-14 md:h-16 rounded-sm md:rounded-tile bg-surface border border-outline border-b-[4px] md:border-b-[7px] border-b-tile-edge flex items-center justify-center font-tile text-tile-sm md:text-tile-lg text-primary">
            ?
          </div>
        </div>
      </div>
    </div>
  );
}
