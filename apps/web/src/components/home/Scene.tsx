/** Hero backdrop: a quiet dusk-over-the-bay gradient with a soft horizon. No clip-art. */
export function Scene() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#0d0717_0%,#1a0a30_34%,#43115a_58%,#9a2466_76%,#e9516e_90%,#ff8f57_100%)]" />
      {/* low sun glow, off-centre */}
      <div className="absolute bottom-[-30%] right-[-10%] h-[90%] w-[70%] rounded-full bg-[radial-gradient(closest-side,rgb(255_190_110/0.55),rgb(255_90_120/0.25)_55%,transparent)] blur-2xl" />
      {/* horizon + water */}
      <div className="absolute inset-x-0 bottom-0 h-[7%] bg-[linear-gradient(180deg,#2a0c3f,#0d0717)]" />
      <div className="absolute inset-x-0 bottom-[7%] h-px bg-white/30" />
      <div className="absolute inset-x-0 bottom-0 h-[7%] opacity-40 [background:repeating-linear-gradient(180deg,transparent_0_7px,rgb(255_160_190/0.22)_7px_8px)] [mask-image:linear-gradient(180deg,#000,transparent)]" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-canvas" />
    </div>
  );
}
