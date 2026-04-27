import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="border-t border-slate-100 py-10 mt-24 bg-white">
    <div className="max-w-5xl mx-auto px-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-indigo-600 flex items-center justify-center text-xs">🤟</div>
          <span className="text-sm font-bold text-slate-900">AI-SL</span>
          <span className="text-slate-200 mx-1">·</span>
          <span className="text-xs text-slate-400">Local ASL ML Model · WLASL Dataset · MediaPipe</span>
        </div>
        <div className="flex gap-5 text-sm">
          <Link to="/" className="text-slate-400 hover:text-indigo-600 transition-colors">Home</Link>
          <Link to="/about" className="text-slate-400 hover:text-indigo-600 transition-colors">About</Link>
          <Link to="/translate" className="text-slate-400 hover:text-indigo-600 transition-colors">Translate</Link>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
