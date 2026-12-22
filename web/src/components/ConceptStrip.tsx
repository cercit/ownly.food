export function ConceptStrip() {
  return (
    <div data-testid="concept-strip" className="w-full bg-[#111D35] text-white text-[11px] sm:text-xs py-2 px-4 text-center font-semibold">
      <span>Concept prototype by <a href="https://samsm.vercel.app/" className="underline underline-offset-2 hover:text-[#FFB3CF]">Sameer Mittimani</a>. Not an official Rapido product.</span>{' '}
      <a href="./case-study/index.html" className="text-[#FFB3CF] underline underline-offset-2 hover:text-white">How it was built</a>
    </div>
  );
}
