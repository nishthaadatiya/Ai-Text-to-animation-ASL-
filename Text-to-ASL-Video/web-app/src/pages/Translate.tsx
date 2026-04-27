import { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import {
  Loader2, ArrowRight, Download, CheckCircle2,
  XCircle, AlertCircle, Hand, Video
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const API_BASE_URL = 'http://localhost:5000';

const EXAMPLES = [
  { label: 'Girl & Dog', text: 'Girl see dog run fast. She laugh happy.' },
  { label: 'Family Meal', text: 'Mother cook food. Family eat together happy.' },
  { label: 'Boy & Dog', text: 'Boy play outside. Find dog bring home together.' },
  { label: 'I love you', text: 'I love you' },
  { label: 'Thank you', text: 'Thank you' },
  { label: 'Hello', text: 'Hello my name' },
];

type StepStatus = 'idle' | 'running' | 'success' | 'error';
interface PipelineStep { label: string; status: StepStatus; detail: string; }
interface SignResult { phrase: string; matched: boolean; videoUrl?: string; matchedWord?: string; }

const StatusDot = ({ status }: { status: StepStatus }) => {
  if (status === 'running') return <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />;
  if (status === 'success') return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />;
  if (status === 'error') return <XCircle className="w-3.5 h-3.5 text-rose-500" />;
  return <div className="w-3 h-3 rounded-full border-2 border-slate-200" />;
};

const Translate = () => {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [gloss, setGloss] = useState('');
  const [signResults, setSignResults] = useState<SignResult[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [signCount, setSignCount] = useState(0);
  const videoRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const t = searchParams.get('text');
    if (t) setText(t);
  }, [searchParams]);

  const [steps, setSteps] = useState<PipelineStep[]>([
    { label: 'Convert to ASL Gloss', status: 'idle', detail: '' },
    { label: 'Find sign videos', status: 'idle', detail: '' },
    { label: 'Generate animation', status: 'idle', detail: '' },
  ]);

  const updateStep = (i: number, status: StepStatus, detail = '') =>
    setSteps(prev => prev.map((s, idx) => idx === i ? { ...s, status, detail } : s));

  const reset = () => {
    setGloss(''); setSignResults([]); setVideoUrl(''); setSignCount(0); setProgress(0);
    setSteps([
      { label: 'Convert to ASL Gloss', status: 'idle', detail: '' },
      { label: 'Find sign videos', status: 'idle', detail: '' },
      { label: 'Generate animation', status: 'idle', detail: '' },
    ]);
  };

  const handleTranslate = async () => {
    if (!text.trim()) { toast({ title: 'Enter some text first', variant: 'destructive' }); return; }
    setLoading(true); reset();
    try {
      updateStep(0, 'running'); setProgress(15);
      const g = await fetch(`${API_BASE_URL}/api/text-to-asl-gloss`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }),
      });
      if (!g.ok) throw new Error('Gloss conversion failed');
      const gd = await g.json();
      const aslGloss: string = gd.gloss || '';
      setGloss(aslGloss); updateStep(0, 'success', aslGloss); setProgress(35);

      updateStep(1, 'running');
      const phrases: string[] = aslGloss.match(/\[([^\]]+)\]/g)?.map((p: string) => p.slice(1, -1)) || [];
      if (!phrases.length) throw new Error('No phrases found in gloss');

      const urls: string[] = [];
      const results: SignResult[] = [];
      for (const phrase of phrases) {
        const q = phrase.toLowerCase().replace(/_/g, ' ');
        try {
          const r = await fetch(`${API_BASE_URL}/api/word-to-video`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q }),
          });
          const d = await r.json();
          if (d.match && d.video_url) { urls.push(d.video_url); results.push({ phrase, matched: true, videoUrl: d.video_url, matchedWord: d.matching_word }); }
          else { results.push({ phrase, matched: false }); }
        } catch { results.push({ phrase, matched: false }); }
      }
      setSignResults(results);
      const m = results.filter(r => r.matched).length;
      updateStep(1, m > 0 ? 'success' : 'error', `${m}/${phrases.length} found`); setProgress(65);
      if (!urls.length) throw new Error('No matching sign videos found');

      updateStep(2, 'running');
      const v = await fetch(`${API_BASE_URL}/api/generate-asl-video`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ video_urls: urls, text }),
      });
      if (!v.ok) throw new Error('Video generation failed');
      const vd = await v.json();
      const url = vd.video_url.startsWith('http') ? vd.video_url : `${API_BASE_URL}${vd.video_url}`;
      setVideoUrl(url); setSignCount(vd.sign_count || urls.length);
      updateStep(2, 'success', `${vd.sign_count} sign${vd.sign_count !== 1 ? 's' : ''}`); setProgress(100);
      setTimeout(() => videoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
      toast({ title: '✅ Done!', description: `${vd.sign_count} sign(s) combined` });
    } catch (err: any) {
      setSteps(prev => prev.map(s => s.status === 'running' ? { ...s, status: 'error', detail: err.message } : s));
      toast({ title: 'Translation failed', description: err.message, variant: 'destructive' });
    } finally { setLoading(false); }
  };

  const isActive = steps.some(s => s.status !== 'idle');

  return (
    <div className="min-h-screen bg-[#FCFCFD] text-slate-900">
      <Header />

      <main className="max-w-2xl mx-auto px-6 pt-28 pb-20">
        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight mb-2">ASL Translator</h1>
          <p className="text-slate-400 text-sm">Type English, get a sign-language animation</p>
        </div>

        {/* Input card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-4 shadow-sm">
          <Textarea
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleTranslate(); } }}
            placeholder='Try: "Girl see dog run fast. She laugh happy."'
            className="border-slate-200 bg-slate-50 min-h-[80px] text-sm resize-none focus:ring-1 focus:ring-indigo-300 focus:border-indigo-300 rounded-xl"
            disabled={loading}
          />

          {/* Example chips */}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {EXAMPLES.map(ex => (
              <button
                key={ex.text}
                onClick={() => setText(ex.text)}
                className="text-[11px] px-3 py-1 rounded-full border border-slate-200 text-slate-500 hover:text-indigo-700 hover:border-indigo-300 hover:bg-indigo-50 transition-all"
              >
                {ex.label}
              </button>
            ))}
          </div>

          <Button
            onClick={handleTranslate}
            disabled={loading}
            className="w-full mt-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl h-11 text-sm font-semibold shadow-sm shadow-indigo-200 transition-all"
          >
            {loading
              ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Translating…</>
              : <><Hand className="mr-2 h-4 w-4" /> Translate <ArrowRight className="ml-2 h-4 w-4" /></>}
          </Button>
        </div>

        {/* Pipeline */}
        {isActive && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Pipeline</span>
              <span className="text-xs text-slate-300">{progress}%</span>
            </div>
            <Progress value={progress} className="h-1.5 bg-slate-100 mb-3 [&>div]:bg-indigo-500" />
            <div className="space-y-1.5">
              {steps.map((s, i) => (
                <div key={i} className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${s.status === 'running' ? 'bg-indigo-50' :
                    s.status === 'success' ? 'bg-emerald-50' :
                      s.status === 'error' ? 'bg-rose-50' : 'bg-slate-50'
                  }`}>
                  <StatusDot status={s.status} />
                  <span className="text-slate-700 flex-1 text-xs">{s.label}</span>
                  {s.detail && <span className="text-slate-400 text-[11px] truncate max-w-[160px]">{s.detail}</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Gloss */}
        {gloss && (
          <div className="bg-white rounded-2xl border border-indigo-100 p-4 mb-4 shadow-sm">
            <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-1.5">ASL Gloss</p>
            <p className="text-lg font-bold text-indigo-700 font-mono tracking-wider">{gloss}</p>
          </div>
        )}

        {/* Sign grid */}
        {signResults.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-4 shadow-sm">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">
              Signs — <span className="text-emerald-600">{signResults.filter(r => r.matched).length}</span>
              <span className="text-slate-300">/{signResults.length}</span> matched
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {signResults.map((r, i) => (
                <div key={i} className={`rounded-xl overflow-hidden border ${r.matched ? 'border-slate-200' : 'border-rose-100'}`}>
                  {r.matched && r.videoUrl
                    ? <video src={r.videoUrl} autoPlay loop muted playsInline className="w-full h-16 object-cover bg-slate-50" />
                    : <div className="w-full h-16 flex items-center justify-center bg-rose-50"><AlertCircle className="w-4 h-4 text-rose-300" /></div>
                  }
                  <div className="px-2 py-1.5 text-center">
                    <p className={`text-[10px] font-semibold uppercase ${r.matched ? 'text-slate-600' : 'text-rose-400'}`}>{r.phrase}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Video output */}
        {videoUrl && (
          <div ref={videoRef} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-4 pt-4 pb-2 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-sm flex items-center gap-1.5 text-slate-800">
                  <Video className="w-4 h-4 text-indigo-500" /> Combined Video
                </h3>
                <p className="text-slate-400 text-xs mt-0.5">{signCount} sign{signCount !== 1 ? 's' : ''} stitched</p>
              </div>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                Ready ✓
              </span>
            </div>
            <div className="bg-slate-900">
              <video key={videoUrl} controls autoPlay loop playsInline className="w-full max-h-[400px] object-contain">
                <source src={videoUrl} type="video/mp4" />
              </video>
            </div>
            <div className="p-4">
              <Button
                onClick={() => { const a = document.createElement('a'); a.href = videoUrl; a.download = 'asl-translation.mp4'; a.click(); }}
                variant="outline"
                className="w-full border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-indigo-700 hover:border-indigo-200 rounded-xl h-10 text-sm shadow-none"
              >
                <Download className="w-4 h-4 mr-2" /> Download MP4
              </Button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Translate;
