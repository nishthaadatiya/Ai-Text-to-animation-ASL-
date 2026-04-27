import { Button } from "@/components/ui/button";
import { Upload, Download } from "lucide-react";
import { Link } from "react-router-dom";

const Hero = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center pt-20 px-6 overflow-hidden">
      {/* Background shapes */}
      <div className="floating-shape w-96 h-96 bg-gradient-to-r from-pink-300 to-purple-300 top-20 -left-48 animation-delay-0"></div>
      <div className="floating-shape w-80 h-80 bg-gradient-to-r from-blue-300 to-cyan-300 top-1/3 -right-40 animation-delay-1000"></div>
      <div className="floating-shape w-64 h-64 bg-gradient-to-r from-yellow-300 to-orange-300 bottom-20 left-1/4 animation-delay-2000"></div>
      <div className="floating-shape w-72 h-72 bg-gradient-to-r from-green-300 to-emerald-300 bottom-1/3 right-1/4 animation-delay-3000"></div>

      <div className="relative z-10 text-center max-w-4xl mx-auto">
        <h1 className="text-5xl md:text-7xl font-bold text-slate-800 mb-6 animate-fade-in">
          From Text to{" "}
          <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            ASL Video
          </span>
        </h1>

        <p className="text-xl md:text-2xl text-slate-600 mb-12 max-w-2xl mx-auto leading-relaxed animate-fade-in">
          Transform any text into ASL videos instantly with our AI-powered
          Chrome extension and web platform
        </p>

        <div className="flex flex-col md:flex-row gap-6 justify-center items-center animate-fade-in">
          <Link to="/upload" className="w-full max-w-md">
            <div className="glass-card rounded-3xl p-8 h-full">
              <Button className="w-full glass-button rounded-2xl py-6 text-lg font-semibold text-slate-800 hover:scale-105 transition-all duration-300 group">
                <Upload className="mr-3 h-5 w-5 group-hover:rotate-12 transition-transform" />
                Upload Document
              </Button>
              <p className="text-sm text-slate-500 mt-4">
                Support for TXT and PDF files
              </p>
            </div>
          </Link>

          <Link to="/extension" className="w-full max-w-md">
            <div className="glass-card rounded-3xl p-8 max-w-md">
              <Button className="w-full glass-button rounded-2xl py-6 text-lg font-semibold text-slate-800 hover:scale-105 transition-all duration-300 group bg-gradient-to-r from-blue-500/20 to-purple-500/20">
                <Download className="mr-3 h-5 w-5 group-hover:scale-110 transition-transform" />
                Chrome Extension
              </Button>
              <p className="text-sm text-slate-500 mt-4">
                Translate any text on any website
              </p>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default Hero;
