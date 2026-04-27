import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookText, Volume2 } from "lucide-react";

interface DictionaryEntry {
  phonetic?: string;
  definition?: string;
  synonyms?: string[];
}

interface DictionaryCardProps {
  term: string;
  entry: DictionaryEntry;
}

const DictionaryCard = ({ term, entry }: DictionaryCardProps) => {
  return (
    <Card className="bg-white/90 border-slate-200 shadow-md backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <BookText className="w-6 h-6 text-blue-600" />
          <span className="capitalize text-2xl font-bold text-slate-800">
            {term}
          </span>
        </CardTitle>
        {entry.phonetic && (
          <div className="flex items-center gap-2 text-slate-500 mt-1">
            <Volume2 className="w-4 h-4" />
            <span>{entry.phonetic}</span>
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {entry.definition && (
          <div>
            <h3 className="font-semibold text-slate-700 mb-1">Definition</h3>
            <p className="text-slate-800 leading-relaxed">{entry.definition}</p>
          </div>
        )}
        {entry.synonyms && entry.synonyms.length > 0 && (
          <div>
            <h3 className="font-semibold text-slate-700 mb-2">Synonyms</h3>
            <div className="flex flex-wrap gap-2">
              {entry.synonyms.map((synonym, index) => (
                <span
                  key={index}
                  className="bg-slate-100 text-slate-700 text-sm font-medium px-3 py-1 rounded-full shadow-sm"
                >
                  {synonym}
                </span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DictionaryCard;
