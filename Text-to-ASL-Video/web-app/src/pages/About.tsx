import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Database, Video, Code2, Layers, GitBranch, Sparkles, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const TECH = [
  { icon: <Sparkles className="w-5 h-5" />, color: "bg-indigo-50 text-indigo-600", name: "Local ASL ML Model", role: "Gloss Conversion", desc: "Language model trained on ASL grammar and the WLASL corpus converts English to gloss notation." },
  { icon: <Database className="w-5 h-5" />, color: "bg-violet-50 text-violet-600", name: "Word2Vec + WLASL", role: "Sign Lookup", desc: "1,947 signs with 300-dim embeddings in a local CSV. Exact match first, cosine similarity fallback." },
  { icon: <Video className="w-5 h-5" />, color: "bg-sky-50 text-sky-600", name: "MediaPipe Tasks", role: "Keypoint Extraction", desc: "PoseLandmarker and HandLandmarker extract 33 body + 42 hand landmarks per video frame." },
  { icon: <Code2 className="w-5 h-5" />, color: "bg-emerald-50 text-emerald-600", name: "OpenCV", role: "Avatar Rendering", desc: "Custom renderer draws a stick-figure avatar frame-by-frame with smooth interpolated transitions." },
  { icon: <Layers className="w-5 h-5" />, color: "bg-rose-50 text-rose-600", name: "Flask + Python", role: "Backend API", desc: "REST API for gloss, vector search, video generation, and HTTP range-request video serving." },
  { icon: <GitBranch className="w-5 h-5" />, color: "bg-amber-50 text-amber-600", name: "React + Vite", role: "Frontend", desc: "React 18, Vite, Tailwind CSS, shadcn/ui — live pipeline progress on the Translate page." },
];

const PIPELINE = [
  { n: "1", label: "You type", sub: "English text", color: "bg-indigo-600" },
  { n: "2", label: "ML Model", sub: "[GLOSS]", color: "bg-violet-600" },
  { n: "3", label: "Vector Search", sub: "Video URLs", color: "bg-sky-600" },
  { n: "4", label: "MediaPipe", sub: "Keypoints", color: "bg-emerald-600" },
  { n: "5", label: "OpenCV", sub: "Frames", color: "bg-rose-600" },
  { n: "6", label: "You get", sub: "MP4 video", color: "bg-amber-600" },
];

const About = () => (
  <div className="min-h-screen bg-[#FCFCFD] text-slate-900">
    <Header />

    <main className="max-w-4xl mx-auto px-6 pt-32 pb-20">

      {/* ── Hero ── */}
      <div className="text-center mb-20">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 mb-5 rounded-full border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-medium">
          🤟 About AI-SL
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-4">
          Making Sign Language{" "}
          <span className="text-indigo-600">Accessible</span>
        </h1>
        <p className="text-base text-slate-500 max-w-2xl mx-auto leading-relaxed">
          An open pipeline that converts English text into animated ASL videos using a local ML model,
          Word2Vec vector search, and MediaPipe — all running locally, no external APIs exposed.
        </p>
      </div>

      {/* ── Pipeline ── */}
      <section className="mb-20">
        <h2 className="text-lg font-bold text-slate-900 text-center mb-8">The Full Pipeline</h2>
        <div className="flex flex-wrap justify-center items-start gap-1">
          {PIPELINE.map(({ n, label, sub, color }, i) => (
            <div key={n} className="flex items-center">
              <div className="flex flex-col items-center text-center w-24">
                <div className={`w-9 h-9 rounded-full ${color} text-white flex items-center justify-center text-xs font-bold mb-2 shadow-sm`}>
                  {n}
                </div>
                <p className="text-xs font-semibold text-slate-800">{label}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{sub}</p>
              </div>
              {i < PIPELINE.length - 1 && <span className="text-slate-200 mb-6 mx-0.5 text-sm">→</span>}
            </div>
          ))}
        </div>
      </section>

      {/* ── Tech stack ── */}
      <section className="mb-20">
        <h2 className="text-lg font-bold text-center mb-1">Technology Stack</h2>
        <p className="text-center text-slate-400 text-sm mb-8">Every component runs locally</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TECH.map(({ icon, color, name, role, desc }) => (
            <div key={name} className="p-5 rounded-2xl border border-slate-100 bg-white hover:border-slate-200 hover:shadow-sm transition-all">
              <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-4`}>{icon}</div>
              <h3 className="font-semibold text-sm text-slate-900">{name}</h3>
              <p className="text-[11px] text-slate-400 font-medium mb-2">{role}</p>
              <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Dataset info ── */}
      <section className="mb-20 p-6 rounded-2xl bg-slate-50 border border-slate-100">
        <h2 className="text-base font-bold mb-5 text-slate-900">The Data</h2>
        <div className="grid sm:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
              <h3 className="text-sm font-semibold text-slate-900">WLASL Sign Videos</h3>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed">
              1,947 words performed by real ASL signers from the WLASL dataset. Used to train the gloss model and provide reference clips for the avatar.
            </p>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-violet-500" />
              <h3 className="text-sm font-semibold text-slate-900">Word2Vec Embeddings</h3>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed">
              300-dimensional embeddings per sign, stored locally. Fuzzy matching finds the closest sign when an exact word isn't in the dataset.
            </p>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-3">Try It Now</h2>
        <p className="text-slate-400 text-sm mb-7">Watch the full pipeline run in real time</p>
        <Link to="/translate">
          <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-full px-8 h-11 text-sm shadow-md shadow-indigo-200">
            Open Translator <ArrowRight className="ml-2 w-4 h-4" />
          </Button>
        </Link>
      </div>
    </main>

    <Footer />
  </div>
);

export default About;
