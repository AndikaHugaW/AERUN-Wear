import Link from "next/link";
import TextFlip from "@/components/TextFlip";
import { STORE_NAME } from "@/lib/config";

export default function HeroSection() {
  return (
    <section className="relative text-white min-h-screen flex items-center overflow-hidden">
      {/* Latar netral sampai foto AERUN tersedia */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900 to-black z-0"></div>

      {/* Cloud Background Effect */}
      <div className="absolute inset-0 opacity-10 z-0">
        <div className="absolute top-20 right-10 w-64 h-32 bg-white rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-32 w-48 h-24 bg-white rounded-full blur-2xl"></div>
        <div className="absolute top-40 left-20 w-56 h-28 bg-white rounded-full blur-3xl"></div>
      </div>

      <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 relative z-10 py-16">
        <div className="flex items-center min-h-[80vh]">
          {/* Text Content */}
          <div className="space-y-6">
            <div className="inline-block">
              <span className="border-2 border-white text-white px-6 py-3 rounded-full text-base font-semibold bg-transparent">
                Running Apparel
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="text-[8vw] sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-normal leading-tight max-w-4xl flex flex-col gap-2 md:gap-3 lg:gap-4">
              <span className="whitespace-nowrap text-white flex items-baseline">
                <TextFlip 
                  text="" 
                  words={["JERSEY", "CELANA", "KAOS KAKI", "JAKET"]}
                  duration={3000}
                  className="text-white"
                />
                <span className="ml-[0.3em]">LARI</span>
              </span>
              <span className="text-white xl:whitespace-nowrap">
                {STORE_NAME.toUpperCase()}
              </span>
            </h1>

            {/* Description */}
            <p className="text-lg md:text-xl lg:text-2xl text-white/90 leading-relaxed max-w-2xl font-light">
              Jersey, celana, dan kaos kaki ready stock. Jaket lewat <span className="whitespace-nowrap">pre-order</span>.
            </p>

            <Link
              href="/products"
              className="inline-flex items-center justify-between bg-white text-black pl-6 pr-2 h-[85px] rounded-full font-medium hover:bg-white/95 transition-all duration-200 mt-[2px] shadow-sm"
            >
              <span className="text-base">Lihat produk</span>
              <span className="bg-black text-white w-[70px] h-[70px] rounded-full flex items-center justify-center flex-shrink-0 ml-4">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M17 7H7M17 7V17" />
                </svg>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

