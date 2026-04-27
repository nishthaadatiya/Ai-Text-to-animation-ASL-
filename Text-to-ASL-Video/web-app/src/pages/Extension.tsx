import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Chrome, Pointer, Video, Zap, Download } from "lucide-react";

const Extension = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-blue-50">
      <Header />

      {/* Background shapes */}
      <div className="floating-shape w-96 h-96 bg-gradient-to-r from-green-300 to-cyan-300 top-20 -left-48"></div>
      <div className="floating-shape w-80 h-80 bg-gradient-to-r from-yellow-300 to-orange-300 top-1/3 -right-40"></div>

      <main className="pt-20 px-6 pb-12">
        <div className="container mx-auto max-w-4xl">
          {/* Hero Section */}
          <div className="text-center mb-16 animate-fade-in">
            <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
              <Chrome className="w-12 h-12 text-white" />
            </div>
            <h1 className="text-5xl md:text-6xl font-bold text-slate-800 mb-6">
              AI-SL Chrome{" "}
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Extension
              </span>
            </h1>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Translate text to ASL video anywhere you browse.
            </p>
          </div>

          {/* How it Works Section */}
          <div className="glass-card rounded-3xl p-8 mb-12 animate-fade-in">
            <h2 className="text-3xl font-bold text-slate-800 mb-8 text-center">
              How It Works
            </h2>
            <div className="grid md:grid-cols-3 gap-8 text-center">
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Pointer className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-slate-800 mb-2">
                  1. Highlight Text
                </h3>
                <p className="text-slate-600">
                  Select any text on any webpage you're visiting.
                </p>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Zap className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-slate-800 mb-2">
                  2. Right-Click & Convert
                </h3>
                <p className="text-slate-600">
                  Use the context menu to instantly generate an ASL video.
                </p>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Video className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-slate-800 mb-2">
                  3. Watch & Understand
                </h3>
                <p className="text-slate-600">
                  An ASL video appears in a pop-up, making content accessible.
                </p>
              </div>
            </div>
          </div>

          {/* Features Grid */}
          <div className="mb-16">
            <h2 className="text-3xl font-bold text-slate-800 mb-8 text-center">
              Key Features
            </h2>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="glass-card rounded-2xl p-6">
                <h3 className="text-xl font-semibold text-slate-800 mb-3">
                  Seamless Integration
                </h3>
                <p className="text-slate-600">
                  The extension fits perfectly into your browsing experience
                  without being intrusive.
                </p>
              </div>
              <div className="glass-card rounded-2xl p-6">
                <h3 className="text-xl font-semibold text-slate-800 mb-3">
                  Instant & Accurate
                </h3>
                <p className="text-slate-600">
                  Powered by our advanced AI, translations are fast and capture
                  the nuance of the text.
                </p>
              </div>
              <div className="glass-card rounded-2xl p-6">
                <h3 className="text-xl font-semibold text-slate-800 mb-3">
                  Privacy-Focused
                </h3>
                <p className="text-slate-600">
                  Your text is processed securely, and we never store your data.
                </p>
              </div>
              <div className="glass-card rounded-2xl p-6">
                <h3 className="text-xl font-semibold text-slate-800 mb-3">
                  Always Improving
                </h3>
                <p className="text-slate-600">
                  We continuously update our models to provide the most accurate
                  ASL translations.
                </p>
              </div>
            </div>
          </div>

          {/* Download Section */}
          <div className="text-center animate-fade-in">
            <h2 className="text-3xl font-bold text-slate-800 mb-6">
              Get the Extension
            </h2>
            <p className="text-lg text-slate-600 mb-8 max-w-3xl mx-auto">
              Ready to make the web more accessible? Download the AI-SL
              extension from the Chrome Web Store today.
            </p>
            <Button
              size="lg"
              className="glass-button rounded-xl px-12 py-6 font-bold text-lg text-slate-800 hover:scale-105 transition-all duration-300 bg-gradient-to-r from-blue-500/30 to-purple-500/30"
              onClick={() =>
                window.open("https://chrome.google.com/webstore", "_blank")
              }
            >
              <Download className="mr-3 w-6 h-6" />
              Download from Chrome Store
            </Button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Extension;
