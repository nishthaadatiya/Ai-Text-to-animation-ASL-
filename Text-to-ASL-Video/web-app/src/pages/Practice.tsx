
import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Mic, Square, Upload } from 'lucide-react';
import Header from '@/components/Header';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import VideoToGifDemo from '@/components/VideoToGifDemo';

const Practice = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [isTraining, setIsTraining] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  const readingScript = `
    Welcome to AI-SL voice training. This reading exercise will help us create a custom voice model for you.
    
    The quick brown fox jumps over the lazy dog. This sentence contains every letter of the alphabet.
    
    Technology has revolutionized the way we communicate. Artificial intelligence and machine learning
    are transforming industries across the globe. From healthcare to education, these innovations
    are making services more accessible and efficient.
    
    Sign language is a beautiful and expressive form of communication. It uses hand shapes, movements,
    facial expressions, and body language to convey meaning. American Sign Language is a complete
    language with its own grammar and syntax.
    
    Please read this text clearly and at a comfortable pace. Take your time and speak naturally.
    This recording will be used to train your personalized voice model for text-to-speech conversion.
  `;

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (event) => {
        chunks.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/wav' });
        setAudioBlob(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      toast({
        title: "Error",
        description: "Could not access microphone. Please check your permissions.",
        variant: "destructive"
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const submitTraining = async () => {
    if (!audioBlob || !user) {
      toast({
        title: "Error",
        description: "Please record audio and ensure you're logged in.",
        variant: "destructive"
      });
      return;
    }

    setIsTraining(true);

    try {
      const formData = new FormData();
      formData.append('audio_file', audioBlob, 'voice_training.wav');
      formData.append('user_id', user.id);
      formData.append('script', readingScript);

      // This would be sent to your backend API
      // const response = await fetch('/api/voice-train', {
      //   method: 'POST',
      //   body: formData
      // });

      // Simulate API call for now
      await new Promise(resolve => setTimeout(resolve, 2000));

      toast({
        title: "Success",
        description: "Voice training submitted successfully! We'll notify you when your model is ready.",
      });

      setAudioBlob(null);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to submit voice training. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsTraining(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      <Header />
      <div className="pt-20 px-6 pb-12">
        <div className="container mx-auto max-w-4xl">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-slate-800 mb-4">Voice Practice</h1>
            <p className="text-xl text-slate-600">
              Train your personalized voice model for better ASL video generation
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mic className="w-5 h-5" />
                  Reading Script
                </CardTitle>
                <CardDescription>
                  Please read this text aloud clearly and naturally
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-white/50 rounded-lg p-4 max-h-96 overflow-y-auto">
                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                    {readingScript}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Voice Recording</CardTitle>
                <CardDescription>
                  Record yourself reading the script
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="text-center">
                  {!isRecording ? (
                    <Button
                      onClick={startRecording}
                      size="lg"
                      className="glass-button w-32 h-32 rounded-full"
                      disabled={!user}
                    >
                      <Mic className="w-8 h-8" />
                    </Button>
                  ) : (
                    <Button
                      onClick={stopRecording}
                      size="lg"
                      variant="destructive"
                      className="w-32 h-32 rounded-full animate-pulse"
                    >
                      <Square className="w-8 h-8" />
                    </Button>
                  )}
                </div>

                <div className="text-center">
                  <p className="text-slate-600 mb-4">
                    {isRecording ? "Recording... Click to stop" : "Click to start recording"}
                  </p>
                  
                  {!user && (
                    <p className="text-orange-600 text-sm">
                      Please log in to use voice training features
                    </p>
                  )}
                </div>

                {audioBlob && (
                  <div className="space-y-4">
                    <div className="bg-green-50 p-4 rounded-lg">
                      <p className="text-green-700 text-sm mb-2">Recording completed!</p>
                      <audio 
                        controls 
                        src={URL.createObjectURL(audioBlob)}
                        className="w-full"
                      />
                    </div>
                    
                    <Button
                      onClick={submitTraining}
                      disabled={isTraining}
                      className="w-full glass-button"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {isTraining ? "Training Model..." : "Submit for Training"}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Video to GIF Demo Section */}
          <div className="mt-12">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-slate-800 mb-4">Video to GIF Converter</h2>
              <p className="text-lg text-slate-600">
                Test our video to GIF conversion technology used in ASL translations
              </p>
            </div>
            <VideoToGifDemo />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Practice;
