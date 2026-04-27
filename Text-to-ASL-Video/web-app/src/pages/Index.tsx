import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ArrowRight, Zap, Database, Video } from "lucide-react";

const STEPS = [
  {
    icon: <Zap className="w-5 h-5 text-indigo-600" />,
    bg: "bg-indigo-50",
    num: "01",
    title: "Text → ASL Gloss",
    desc: "Local ML model maps English to ASL grammar — [I] [LOVE] [YOU] — using rules learned from the WLASL dataset.",
  },
  {
    icon: <Database className="w-5 h-5 text-violet-600" />,
    bg: "bg-violet-50",
    num: "02",
    title: "Sign Lookup",
    desc: "Each word is matched against 1,947 WLASL signs using Word2Vec similarity search to find the right video clip.",
  },
  {
    icon: <Video className="w-5 h-5 text-sky-600" />,
    bg: "bg-sky-50",
    num: "03",
    title: "Render Animation",
    desc: "MediaPipe extracts skeleton keypoints, renders a stick-figure avatar, and stitches clips into one smooth MP4.",
  },
];

const STORIES = [
  { text: "Girl see dog run fast. She laugh happy.", signs: 8, color: "border-indigo-100 hover:border-indigo-300" },
  { text: "Mother cook food. Family eat together happy.", signs: 7, color: "border-violet-100 hover:border-violet-300" },
  { text: "Boy play outside. Find dog bring home together.", signs: 8, color: "border-sky-100 hover:border-sky-300" },
];

const Index = () => {
  return (
    <div className="min-h-screen bg-[#FCFCFD] text-slate-900">
      <Header />

      <main>
        {/* ── Hero ── */}
        <section className="max-w-3xl mx-auto px-6 pt-36 pb-24 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 mb-6 rounded-full border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
            Local ASL ML Model · WLASL Dataset · MediaPipe
          </div>

          <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight leading-[1.1] mb-5">
            Turn any text into an{" "}
            <span className="text-indigo-600">ASL video</span>
          </h1>

          <p className="text-base text-slate-500 max-w-xl mx-auto leading-relaxed mb-10">
            Type a sentence. Our pipeline converts it to ASL gloss, finds matching sign
            videos, and renders a stitched animation — powered by a local ML model and MediaPipe.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/translate">
              <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-full px-8 h-12 text-sm shadow-md shadow-indigo-200 transition-all hover:shadow-indigo-300">
                Start Translating <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
            <Link to="/about">
              <Button variant="outline" className="border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 rounded-full px-8 h-12 text-sm shadow-none">
                How it works
              </Button>
            </Link>
          </div>

          {/* Stats */}
          <div className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { v: "1,947", l: "ASL Signs", c: "text-indigo-600" },
              { v: "100%", l: "Story Coverage", c: "text-violet-600" },
              { v: "3-step", l: "Pipeline", c: "text-sky-600" },
              { v: "Local", l: "Vector Search", c: "text-emerald-600" },
            ].map(({ v, l, c }) => (
              <div key={l} className="text-center py-4 rounded-2xl bg-white border border-slate-100">
                <p className={`text-2xl font-bold ${c}`}>{v}</p>
                <p className="text-xs text-slate-400 mt-1">{l}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── How it works ── */}
        <section className="bg-white border-y border-slate-100">
          <div className="max-w-4xl mx-auto px-6 py-20">
            <h2 className="text-2xl font-bold text-center text-slate-900 mb-2">How It Works</h2>
            <p className="text-center text-slate-400 text-sm mb-12">Three steps from text to animation</p>
            <div className="grid sm:grid-cols-3 gap-6">
              {STEPS.map(({ icon, bg, num, title, desc }) => (
                <div key={num} className="relative p-6 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center mb-4`}>
                    {icon}
                  </div>
                  <span className="absolute top-5 right-5 text-4xl font-black text-slate-100 select-none">{num}</span>
                  <h3 className="text-sm font-bold text-slate-900 mb-1.5">{title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Demo stories ── */}
        <section className="max-w-3xl mx-auto px-6 py-20">
          <h2 className="text-2xl font-bold text-center mb-2">Try a Story</h2>
          <p className="text-center text-slate-400 text-sm mb-10">
            100% sign coverage — click to load instantly in the translator
          </p>

          <div className="grid sm:grid-cols-3 gap-4">
            {STORIES.map(({ text, signs, color }) => (
              <Link to={`/translate?text=${encodeURIComponent(text)}`} key={text}>
                <div className={`p-5 rounded-2xl border bg-white hover:shadow-sm transition-all group h-full flex flex-col ${color}`}>
                  <p className="text-sm text-slate-700 leading-relaxed flex-1">"{text}"</p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-xs text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full">{signs}/{signs} signs ✓</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="text-center mt-10">
            <Link to="/translate">
              <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-full px-8 h-11 text-sm shadow-md shadow-indigo-200">
                Open Translator <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Index;
