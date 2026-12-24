import { useEffect, useRef, useState } from 'react';
import { Check, Copy, FileAudio, Loader2, Mic, Square, Trash2, Upload } from 'lucide-react';
import type { AuthSession } from '../types/auction';

const SESSION_STORAGE_KEY = 'zbsm_auction_session_v1';

interface AudioTranscribePanelProps {
  tournamentName: string;
  currentPlayerName?: string | null;
}

function getSessionToken(): string | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    return parsed?.token || null;
  } catch {
    return null;
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read audio bytes.'));
    reader.readAsDataURL(blob);
  });
}

export function AudioTranscribePanel({
  tournamentName,
  currentPlayerName,
}: AudioTranscribePanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioLabel, setAudioLabel] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioMimeType, setAudioMimeType] = useState<string>('audio/webm');
  const [contextHint, setContextHint] = useState(
    currentPlayerName
      ? `${tournamentName}, Lot: ${currentPlayerName}`
      : tournamentName,
  );
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioPreviewUrl) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
    };
  }, [audioPreviewUrl]);

  const setLoadedAudio = (blob: Blob, mime: string, label: string) => {
    if (audioPreviewUrl) {
      URL.revokeObjectURL(audioPreviewUrl);
    }
    const url = URL.createObjectURL(blob);
    setAudioPreviewUrl(url);
    setAudioBlob(blob);
    setAudioMimeType(mime);
    setAudioLabel(label);
    setErrorMsg(null);
  };

  const handleStartRecording = async () => {
    setErrorMsg(null);
    setTranscript('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Microphone capture is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };
      recorder.onstop = () => {
        const cleanMime = (recorder.mimeType || 'audio/webm').split(';')[0];
        const recordedBlob = new Blob(chunksRef.current, { type: cleanMime });
        setLoadedAudio(
          recordedBlob,
          cleanMime,
          `Live Microphone Clip (${recordSeconds}s)`,
        );
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordSeconds(0);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Microphone permission denied or unavailable: ${err.message}`
          : 'Could not access microphone.',
      );
    }
  };

  const handleStopRecording = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 18 * 1024 * 1024) {
      setErrorMsg('Audio file must be under 18 MB.');
      e.target.value = '';
      return;
    }
    const mime = file.type || 'audio/mp3';
    setLoadedAudio(file, mime, file.name);
    setTranscript('');
    e.target.value = '';
  };

  const handleTranscribe = async () => {
    if (!audioBlob) return;
    const token = getSessionToken();
    if (!token) {
      setErrorMsg('Active Host Admin or Manager session required to transcribe.');
      return;
    }
    setIsTranscribing(true);
    setErrorMsg(null);
    try {
      const base64 = await blobToBase64(audioBlob);
      const res = await fetch('/api/ai/transcribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: audioMimeType,
          contextPrompt: contextHint,
        }),
      });
      const data = (await res.json()) as { transcript?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Transcription failed (${res.status}).`);
      }
      setTranscript(data.transcript || '(No spoken words detected in clip.)');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to transcribe audio.');
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleCopy = () => {
    if (!transcript) return;
    navigator.clipboard?.writeText(transcript).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleClear = () => {
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioPreviewUrl(null);
    setAudioBlob(null);
    setAudioLabel(null);
    setTranscript('');
    setErrorMsg(null);
  };

  return (
    <section className="bg-[#111622] border border-white/10 rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h3 className="text-base font-display font-bold text-white">
            Live Audio &amp; Commentary Transcription
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Record live microphone auction announcements or upload pre-recorded MP3/WAV/WebM clips
            to generate accurate transcripts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isRecording ? (
            <button
              type="button"
              onClick={() => void handleStartRecording()}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Record Microphone</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopRecording}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop Recording ({recordSeconds}s)</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.webm,.ogg,.m4a"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={isRecording}
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 rounded-lg border border-white/15 hover:border-white/30 disabled:opacity-40 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            <span>Upload Audio File</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Optional Context Hint (Player Names / Terms)
            </label>
            <input
              type="text"
              value={contextHint}
              onChange={(e) => setContextHint(e.target.value)}
              placeholder="e.g. ZBSM Auction, Batch '18, Tanvir Rahman"
              className="w-full h-10 px-3 rounded-lg bg-[#090C12] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="p-4 rounded-xl bg-[#090C12] border border-white/10 space-y-3">
            {isRecording ? (
              <div className="py-6 text-center space-y-2">
                <Mic className="w-7 h-7 text-red-400 mx-auto" />
                <p className="text-sm font-semibold text-white">
                  Recording Audio... <span className="font-mono text-amber-400">{recordSeconds}s</span>
                </p>
                <p className="text-xs text-slate-400">
                  Speak clearly, then click Stop Recording to review &amp; transcribe.
                </p>
              </div>
            ) : audioPreviewUrl ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-white flex items-center gap-1.5 truncate">
                    <FileAudio className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="truncate">{audioLabel}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleClear}
                    aria-label="Clear audio clip"
                    className="p-1.5 text-slate-400 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <audio controls src={audioPreviewUrl} className="w-full h-10" />
                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={() => void handleTranscribe()}
                  className="w-full h-10 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2"
                >
                  {isTranscribing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Transcribing Audio...</span>
                    </>
                  ) : (
                    <span>Generate Accurate Transcript</span>
                  )}
                </button>
              </div>
            ) : (
              <div className="py-8 text-center space-y-1.5">
                <FileAudio className="w-7 h-7 text-slate-600 mx-auto" />
                <p className="text-xs font-medium text-slate-300">No Audio Clip Loaded</p>
                <p className="text-[11px] text-slate-500">
                  Use Record Microphone or Upload Audio File above.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#090C12] border border-white/10 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-300">Generated Transcript</span>
            {transcript && (
              <button
                type="button"
                onClick={handleCopy}
                className="px-2.5 py-1 rounded-md border border-white/15 hover:border-white/30 text-xs text-slate-200 flex items-center gap-1"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            )}
          </div>

          <textarea
            rows={8}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Your transcript will appear here once generated..."
            className="w-full flex-1 p-3 rounded-lg bg-[#111622] border border-white/10 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>
    </section>
  );
}
