import { Button } from "@/components/ui/button";
import { Link, useLocation } from "react-router-dom";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/translate", label: "Translate" },
];

const Header = () => {
  const { pathname } = useLocation();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-5xl mx-auto px-6">
        <nav className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-base shadow-sm">
              🤟
            </div>
            <span className="text-base font-bold text-slate-900 tracking-tight">AI-SL</span>
          </Link>

          {/* Nav */}
          <div className="hidden sm:flex items-center gap-1">
            {NAV_LINKS.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${pathname === to
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                  }`}
              >
                {label}
              </Link>
            ))}
          </div>

          {/* CTA */}
          <Link to="/translate">
            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-full px-5 h-9 shadow-sm shadow-indigo-200">
              Try Now
            </Button>
          </Link>
        </nav>
      </div>
    </header>
  );
};

export default Header;
