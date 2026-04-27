import { Link } from "react-router-dom";

const Example = () => {
  const textToGlossExamples = [
    {
      original: "I am going to the store.",
      gloss: "I GO STORE",
      sign: "👋",
      description: "Text to ASL Gloss",
    },
    {
      original: "What is your name?",
      gloss: "YOUR NAME WHAT?",
      sign: "🤔",
      description: "Question formation",
    },
  ];

  const textToVideoExamples = [
    {
      original: "Thank you very much.",
      video: "🎥",
      description: "Text to ASL Video",
      duration: "3s",
    },
    {
      original: "I love learning new things.",
      video: "📹",
      description: "Complex sentence video",
      duration: "5s",
    },
  ];

  const extensionExample = {
    webpage: "🌐",
    highlightedText: "Hello, how are you?",
    action: "Right-click → Generate ASL Video",
    result: "Instant ASL video popup",
  };

  return (
    <section className="py-20 px-6 relative">
      {/* Background accent shapes */}
      <div className="floating-shape w-48 h-48 bg-gradient-to-r from-indigo-200 to-purple-200 top-10 right-10"></div>
      <div className="floating-shape w-32 h-32 bg-gradient-to-r from-pink-200 to-rose-200 bottom-20 left-20"></div>

      <div className="container mx-auto max-w-6xl relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-slate-800 mb-6">
            See AI-SL in{" "}
            <span className="bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
              Action
            </span>
          </h2>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            From ASL gloss to full videos, plus instant translation with our
            Chrome extension
          </p>
        </div>

        {/* Text to ASL Gloss Section */}
        <div className="mb-16">
          <h3 className="text-2xl font-semibold text-slate-800 mb-8 text-center">
            Text to ASL Gloss
          </h3>
          <div className="grid md:grid-cols-2 gap-6">
            {textToGlossExamples.map((example, index) => (
              <div
                key={index}
                className="glass-card rounded-2xl p-6 hover:scale-105 transition-all duration-300 group"
              >
                <div className="text-4xl mb-4 text-center group-hover:scale-110 transition-transform">
                  {example.sign}
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">
                      Original Text:
                    </p>
                    <p className="text-slate-700 italic">
                      "{example.original}"
                    </p>
                  </div>

                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">
                      ASL Gloss:
                    </p>
                    <p className="font-bold text-blue-700 text-lg">
                      {example.gloss}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-white/30">
                    <p className="text-xs text-slate-500">
                      {example.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Text to ASL Video Section */}
        <div className="mb-16">
          <h3 className="text-2xl font-semibold text-slate-800 mb-8 text-center">
            Text to ASL Video
          </h3>
          <div className="grid md:grid-cols-2 gap-6">
            {textToVideoExamples.map((example, index) => (
              <div
                key={index}
                className="glass-card rounded-2xl p-6 hover:scale-105 transition-all duration-300 group"
              >
                <div className="text-4xl mb-4 text-center group-hover:scale-110 transition-transform">
                  {example.video}
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">
                      Original Text:
                    </p>
                    <p className="text-slate-700 italic">
                      "{example.original}"
                    </p>
                  </div>

                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">
                      Generated:
                    </p>
                    <p className="font-bold text-purple-700 text-lg">
                      ASL Video ({example.duration})
                    </p>
                  </div>

                  <div className="pt-2 border-t border-white/30">
                    <p className="text-xs text-slate-500">
                      {example.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chrome Extension Section */}
        <div className="mb-16">
          <h3 className="text-2xl font-semibold text-slate-800 mb-8 text-center">
            Chrome Extension
          </h3>
          <div className="glass-card rounded-2xl p-8 max-w-3xl mx-auto">
            <div className="text-center">
              <div className="text-6xl mb-6">{extensionExample.webpage}</div>

              <div className="space-y-6">
                <div>
                  <p className="text-sm font-medium text-slate-500 mb-2">
                    1. Highlight any text on any website:
                  </p>
                  <div className="bg-yellow-200/50 rounded-lg p-3 inline-block">
                    <p className="text-slate-800 font-medium">
                      "{extensionExample.highlightedText}"
                    </p>
                  </div>
                </div>

                <div className="text-2xl">↓</div>

                <div>
                  <p className="text-sm font-medium text-slate-500 mb-2">
                    2. Right-click action:
                  </p>
                  <p className="text-blue-700 font-semibold">
                    {extensionExample.action}
                  </p>
                </div>

                <div className="text-2xl">↓</div>

                <div>
                  <p className="text-sm font-medium text-slate-500 mb-2">
                    3. Result:
                  </p>
                  <div className="glass-card rounded-lg p-4 bg-gradient-to-r from-green-100/50 to-blue-100/50">
                    <p className="text-green-700 font-bold text-lg">
                      🎬 {extensionExample.result}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center">
          <div className="glass-card rounded-2xl p-6 max-w-2xl mx-auto">
            <h3 className="text-xl font-semibold text-slate-800 mb-3">
              Ready to experience AI-SL?
            </h3>
            <p className="text-slate-600 mb-4">
              Start with our web platform or download the Chrome extension for
              instant translations
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/upload">
                <button className="glass-button rounded-xl px-8 py-3 font-medium text-slate-800 hover:scale-105 transition-all duration-300">
                  Try Web Platform
                </button>
              </Link>
              <Link to="/extension">
                <button className="glass-button rounded-xl px-8 py-3 font-medium text-slate-800 hover:scale-105 transition-all duration-300 bg-gradient-to-r from-blue-500/20 to-purple-500/20">
                  Download Extension
                </button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Example;
