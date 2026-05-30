import { Link } from "react-router-dom";
import { TRexSilhouette } from "@/components/svg/DinoSVGs";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-isle-bg1 flex flex-col items-center justify-center px-6 text-center">
      <div className="opacity-15 mb-8">
        <TRexSilhouette width={200} height={130} />
      </div>
      <p className="font-mono text-[0.81rem] tracking-[6px] uppercase text-isle-green mb-3">
        // Error 404
      </p>
      <h1 className="font-heading text-[clamp(4rem,12vw,8rem)] leading-none tracking-widest text-isle-text1 mb-2">
        LOST
      </h1>
      <p className="font-heading text-[clamp(1.5rem,4vw,3rem)] text-isle-orange tracking-[3px] mb-6">
        Your dino wandered off the map
      </p>
      <p className="text-isle-text2 text-sm mb-10 max-w-sm leading-relaxed">
        The page you're looking for doesn't exist, or it moved deeper into the jungle.
      </p>
      <Link
        to="/"
        className="inline-flex items-center px-8 py-3.5 bg-isle-green text-black font-mono text-[0.9rem] tracking-[3px] uppercase font-bold clip-btn transition-all duration-300 hover:-translate-y-0.5"
        style={{ boxShadow: "0 0 14px rgba(212,82,10,0.5)" }}
      >
        Return to Base
      </Link>
    </div>
  );
}
