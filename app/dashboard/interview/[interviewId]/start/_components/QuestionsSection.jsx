"use client";

import { Lightbulb, Volume2, VolumeX, HelpCircle, MessageSquareText } from "lucide-react";



import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

const QuestionsSection = ({
  mockInterviewQuestion = [],

  activeQuestionIndex,
  onSelectIndex,
}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const currentQuestion =
    mockInterviewQuestion?.[activeQuestionIndex]?.question ||
    "Your interview question will appear here.";

  useEffect(() => {
    // Stop audio for the previous question when moving to another one.
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [activeQuestionIndex]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);


  const textToSpeech = (text) => {
    if (!("speechSynthesis" in window)) {
      window.alert("Sorry, your browser does not support text to speech.");
      return;



    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;


    }

    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    speech.rate = 0.95;
    speech.pitch = 1;
    speech.onstart = () => setIsSpeaking(true);
    speech.onend = () => setIsSpeaking(false);
    speech.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(speech);




  };




  return (
    <div className="glass-panel flex h-full min-h-[500px] flex-col justify-between gap-7 rounded-3xl border border-slate-200/70 p-5 dark:border-white/10 sm:p-7">
      <div className="space-y-7">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Interview question
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Work through each prompt at your own pace.
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-cyan-500/20 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300">
            <MessageSquareText className="h-5 w-5" />
          </span>
        </div>

        <div className="flex flex-wrap gap-2" aria-label="Choose interview question">
          {mockInterviewQuestion.map((question, index) => {
            const isActive = activeQuestionIndex === index;
            return (
              <button
                key={`${index}-${question?.question || "question"}`}
                type="button"
                onClick={() => onSelectIndex?.(index)}
                aria-current={isActive ? "step" : undefined}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all duration-200 ${isActive
                  ? "bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-lg shadow-cyan-500/20"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                  }`}
              >
                Q#{index + 1}
              </button>
            );
          })}

        </div>

        <motion.div
          key={activeQuestionIndex}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="rounded-2xl border border-slate-200/80 bg-white/60 p-5 dark:border-white/10 dark:bg-slate-950/40 sm:p-6"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-xs font-bold text-violet-600 dark:text-violet-300">
              <HelpCircle className="h-3.5 w-3.5" />
              Prompt {activeQuestionIndex + 1}

            </span>

            <button
              type="button"
              onClick={() => textToSpeech(currentQuestion)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${isSpeaking
                ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:border-cyan-500/40 hover:text-cyan-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:text-cyan-300"
                }`}
              aria-label={isSpeaking ? "Stop reading question" : "Read question aloud"}
            >
              {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              {isSpeaking ? "Stop audio" : "Listen to question"}
            </button>


          </div>

          <h2 className="text-xl font-bold leading-relaxed text-slate-900 dark:text-white sm:text-2xl">
            {currentQuestion}
          </h2>
          <p className="mt-5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Take a moment to organize your thoughts, then answer as if you were
            speaking with an interviewer.
          </p>
        </motion.div>
      </div>

      <div className="rounded-2xl border border-cyan-500/15 bg-cyan-500/[0.06] p-4 sm:p-5">
        <div className="mb-2 flex items-center gap-2 text-xs font-bold text-cyan-700 dark:text-cyan-300">
          <Lightbulb className="h-4 w-4" />
          Pro interview tip
        </div>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Use the <strong>STAR method</strong> (Situation, Task, Action, Result)
          for experience-based questions. For technical questions, explain your
          approach and mention important trade-offs.
        </p>
      </div>
    </div>
  );

}
export default QuestionsSection;
