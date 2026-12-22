import React, { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, Square, Trash2, Volume2 } from 'lucide-react';
import {
  AI_COACH_PROMPTS,
  loadCoachVoiceReplies,
  saveCoachVoiceReplies,
  type CoachPromptItem,
  type CreatorVoiceReply,
} from './aiCoachThread';

const WAVE_BARS = [35, 72, 50, 90, 42, 85, 60, 95, 48, 76, 38, 82, 58, 92, 44, 70] as const;

export const AICoachVoiceThread: React.FC = () => {
  const [playingPromptId, setPlayingPromptId] = useState<string | null>(null);
  const [recordingPromptId, setRecordingPromptId] = useState<string | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [repliesByPrompt, setRepliesByPrompt] = useState<Record<string, CreatorVoiceReply[]>>(() =>
    loadCoachVoiceReplies()
  );
  const [playingReplyId, setPlayingReplyId] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const replyAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (replyAudioRef.current) {
        replyAudioRef.current.pause();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const stopPromptPlayback = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingPromptId(null);
  };

  const handleTogglePlayPrompt = (prompt: CoachPromptItem) => {
    if (playingPromptId === prompt.id) {
      stopPromptPlayback();
      return;
    }
    stopPromptPlayback();
    setPlayingPromptId(prompt.id);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const utter = new SpeechSynthesisUtterance(prompt.transcript);
        utter.rate = 0.98;
        utter.pitch = 1.02;
        utter.onend = () => setPlayingPromptId(null);
        utter.onerror = () => setPlayingPromptId(null);
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Fallback timer below
      }
    }

    window.setTimeout(() => {
      setPlayingPromptId((cur) => (cur === prompt.id ? null : cur));
    }, 3500);
  };

  const appendReply = (promptId: string, durationSec: number, audioDataUrl: string | null) => {
    const newReply: CreatorVoiceReply = {
      id: `reply-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      promptId,
      createdAt: Date.now(),
      durationSec: Math.max(1, durationSec),
      audioDataUrl,
      label: audioDataUrl ? 'Recorded Voice Reply' : 'Voice Reply Saved',
    };
    setRepliesByPrompt((prev) => {
      const next = {
        ...prev,
        [promptId]: [...(prev[promptId] || []), newReply],
      };
      saveCoachVoiceReplies(next);
      return next;
    });
    setStatusNote('Voice reply added to coaching thread!');
    window.setTimeout(() => setStatusNote(null), 2600);
  };

  const handleStartRecording = async (promptId: string) => {
    stopPromptPlayback();
    setRecordingPromptId(promptId);
    setRecordSeconds(0);
    chunksRef.current = [];

    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setRecordSeconds((prev) => prev + 1);
    }, 1000);

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          const finalSec = Math.max(1, recordSeconds);
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
          }
          if (blob.size > 0 && blob.size < 1_200_000) {
            const reader = new FileReader();
            reader.onloadend = () => {
              const dataUrl = typeof reader.result === 'string' ? reader.result : null;
              appendReply(promptId, finalSec, dataUrl);
            };
            reader.readAsDataURL(blob);
          } else {
            appendReply(promptId, finalSec, null);
          }
        };
        recorder.start();
      } catch {
        // Microphone unavailable — will save clean fallback voice note on stop
      }
    }
  };

  const handleStopRecording = (promptId: string) => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const elapsed = Math.max(1, recordSeconds);
    setRecordingPromptId(null);
    setRecordSeconds(0);

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    } else {
      appendReply(promptId, elapsed, null);
    }
  };

  const handlePlayReply = (reply: CreatorVoiceReply) => {
    if (playingReplyId === reply.id) {
      replyAudioRef.current?.pause();
      setPlayingReplyId(null);
      return;
    }
    if (reply.audioDataUrl) {
      const audio = new Audio(reply.audioDataUrl);
      replyAudioRef.current = audio;
      setPlayingReplyId(reply.id);
      audio.onended = () => setPlayingReplyId(null);
      audio.onerror = () => setPlayingReplyId(null);
      void audio.play().catch(() => setPlayingReplyId(null));
    } else {
      setPlayingReplyId(reply.id);
      window.setTimeout(() => setPlayingReplyId(null), 1500);
    }
  };

  const handleDeleteReply = (promptId: string, replyId: string) => {
    setRepliesByPrompt((prev) => {
      const next = {
        ...prev,
        [promptId]: (prev[promptId] || []).filter((r) => r.id !== replyId),
      };
      saveCoachVoiceReplies(next);
      return next;
    });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#FFE8B0]">
          <Volume2 className="w-4 h-4 text-[#4ADE80]" />
          <span>AI Coach & Admin Tips (Voice Thread)</span>
        </div>
        <span className="text-[9px] font-bold uppercase tracking-wider text-[#86EFAC]">
          2-Way Async
        </span>
      </div>

      {statusNote && (
        <p className="rounded-lg bg-[#059669]/25 border border-[#4ADE80]/50 px-2.5 py-1.5 text-[10px] font-bold text-[#86EFAC]">
          {statusNote}
        </p>
      )}

      <div className="space-y-2.5">
        {AI_COACH_PROMPTS.map((prompt) => {
          const isPlaying = playingPromptId === prompt.id;
          const isRecording = recordingPromptId === prompt.id;
          const replies = repliesByPrompt[prompt.id] || [];

          return (
            <div
              key={prompt.id}
              className="rounded-2xl border border-[#E7BA5A]/45 bg-gradient-to-b from-[#1B1209] to-[#0B1710] p-3 space-y-2"
            >
              {/* Prompt Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-[#E7BA5A]/20 border border-[#E7BA5A]/45 text-[8.5px] font-black uppercase text-[#FFE8B0]">
                      {prompt.role}
                    </span>
                    <span className="text-[9.5px] text-white/50">{prompt.timestamp}</span>
                  </div>
                  <p className="text-[11.5px] font-bold text-white leading-snug mt-1">
                    {prompt.title}
                  </p>
                </div>
              </div>

              {/* Async Voice Note Player */}
              <div className="rounded-xl bg-black/55 border border-white/10 px-2.5 py-2 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleTogglePlayPrompt(prompt)}
                  aria-label={isPlaying ? `Pause ${prompt.title}` : `Play ${prompt.title}`}
                  className="w-8 h-8 rounded-full bg-gradient-to-b from-[#4ADE80] to-[#059669] text-[#052E16] flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
                >
                  {isPlaying ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  )}
                </button>

                <div className="flex-1 flex items-center gap-[3px] h-6">
                  {WAVE_BARS.map((h, i) => (
                    <span
                      key={`${prompt.id}-b-${i}`}
                      className={`flex-1 rounded-full transition-all duration-300 ${
                        isPlaying ? 'bg-[#FFD60A] animate-pulse' : 'bg-[#E7BA5A]/55'
                      }`}
                      style={{ height: `${isPlaying ? Math.max(25, ((h + i * 11) % 100)) : h}%` }}
                    />
                  ))}
                </div>

                <span className="text-[10px] font-mono text-white/65 tabular-nums shrink-0">
                  0:{String(prompt.durationSec).padStart(2, '0')}
                </span>
              </div>

              <p className="text-[10px] text-white/75 leading-relaxed">{prompt.transcript}</p>

              {/* Saved Creator Voice Replies */}
              {replies.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-white/10">
                  {replies.map((reply) => {
                    const playingReply = playingReplyId === reply.id;
                    return (
                      <div
                        key={reply.id}
                        className="rounded-xl bg-[#059669]/18 border border-[#4ADE80]/35 px-2.5 py-1.5 flex items-center justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => handlePlayReply(reply)}
                          className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#86EFAC] cursor-pointer"
                        >
                          {playingReply ? (
                            <Pause className="w-3 h-3 fill-current" />
                          ) : (
                            <Play className="w-3 h-3 fill-current" />
                          )}
                          <span>
                            {reply.label} · 0:{String(reply.durationSec).padStart(2, '0')}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteReply(prompt.id, reply.id)}
                          aria-label="Delete voice reply"
                          className="text-white/45 hover:text-[#F87171] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* One-Tap Voice Reply Recorder */}
              {isRecording ? (
                <button
                  type="button"
                  onClick={() => handleStopRecording(prompt.id)}
                  className="w-full h-9 rounded-xl bg-[#DC2626] border border-[#FECACA] text-white text-[10.5px] font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer animate-pulse"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop & Send Reply · 0:{String(recordSeconds).padStart(2, '0')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleStartRecording(prompt.id)}
                  className="w-full h-9 rounded-xl bg-gradient-to-r from-[#F5C56B] to-[#C88A16] text-[#1A0D02] text-[10.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Tap to Record Voice Reply</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
