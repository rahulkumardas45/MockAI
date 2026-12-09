"use client";

import { Button } from "@/components/ui/button";
import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  CameraOff,
  StopCircle,
  Loader2,
  Radio,
  Video,
  Headphones,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { chatSession } from "@/utils/GeminiAIModal";
import { db } from "@/utils/db";
import { UserAnswer } from "@/utils/schema";
import { useUser } from "@clerk/nextjs";
import moment from "moment";
import { AnimatePresence, motion } from "framer-motion";

const AI_INTERVIEWER_IMAGE =
  "https://www.whiteroomstudio.com.sg/wordpress/wp-content/uploads/2021/10/professional-headshot-photography-linkedin-singapore-5.jpeg";

const RecordAnswerSection = ({
  mockInterviewQuestion = [],
  activeQuestionIndex = 0,
  interviewData,
  onAnswerSave,
}) => {
  const [userAnswer, setUserAnswer] = useState("");
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [webcamEnabled, setWebcamEnabled] = useState(false);

  const recognitionRef = useRef(null);
  const webcamRef = useRef(null);
  const webcamStreamRef = useRef(null);

  // Clear the transcript when the question changes.
  useEffect(() => {
    setUserAnswer("");
  }, [activeQuestionIndex]);

  // Initialize speech recognition once.
  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      recognitionRef.current = null;
      return undefined;
    }

    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onstart = () => {
      setIsRecording(true);
    };

    recognition.onresult = (event) => {
      let finalTranscript = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i += 1
      ) {
        if (event.results[i].isFinal) {
          finalTranscript += `${event.results[i][0].transcript} `;
        }
      }

      if (finalTranscript.trim()) {
        setUserAnswer((previous) =>
          `${previous} ${finalTranscript}`.trim()
        );
      }
    };

    recognition.onerror = (event) => {
      console.warn("Speech recognition error:", event.error);

      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        toast.error(
          "Microphone access denied. Please allow microphone permission."
        );
      } else if (
        event.error !== "no-speech" &&
        event.error !== "aborted"
      ) {
        toast.error(
          "Speech recognition stopped. You can type your answer instead."
        );
      }

      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.onstart = null;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;

      try {
        recognition.stop();
      } catch (error) {
        // Recognition may already be stopped.
      }
    };
  }, []);

  // Attach the camera stream after the video element has rendered.
  useEffect(() => {
    if (
      webcamEnabled &&
      webcamRef.current &&
      webcamStreamRef.current
    ) {
      webcamRef.current.srcObject = webcamStreamRef.current;
    }
  }, [webcamEnabled]);

  // Release camera resources when the component unmounts.
  useEffect(() => {
    return () => {
      webcamStreamRef.current
        ?.getTracks()
        .forEach((track) => track.stop());

      webcamStreamRef.current = null;
    };
  }, []);

  // Enable the candidate's webcam.
  const EnableWebcam = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error(
        "Camera access is not supported in this browser."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });

      webcamStreamRef.current = stream;
      setWebcamEnabled(true);

      toast.success("Camera enabled.");
    } catch (error) {
      console.error("Webcam error:", error);

      toast.error(
        "Could not access the camera. Check your browser permissions."
      );
    }
  };

  // Disable the candidate's webcam.
  const DisableWebcam = () => {
    webcamStreamRef.current
      ?.getTracks()
      .forEach((track) => track.stop());

    webcamStreamRef.current = null;

    if (webcamRef.current) {
      webcamRef.current.srcObject = null;
    }

    setWebcamEnabled(false);
    toast.info("Camera disabled.");
  };

  // Start or stop voice recording.
  const StartStopRecording = () => {
    const recognition = recognitionRef.current;

    if (!recognition) {
      toast.error(
        "Speech-to-text is not supported in this browser. You can type your answer instead."
      );
      return;
    }

    if (isRecording) {
      try {
        recognition.stop();
      } catch (error) {
        console.warn("Could not stop recognition:", error);
      }

      setIsRecording(false);
      toast.info("Recording stopped.");
      return;
    }

    try {
      recognition.start();
      setIsRecording(true);
      toast.info("Listening... Speak clearly.");
    } catch (error) {
      console.error("Could not start recording:", error);

      toast.error(
        "Recording could not start. Please try again."
      );

      setIsRecording(false);
    }
  };

  // Evaluate the answer with Gemini and save it to the database.
  const UpdateUserAnswer = async () => {
    const answerText = userAnswer.trim();

    if (!answerText) {
      toast.error(
        "Please speak or type an answer before submitting."
      );
      return;
    }

    if (isRecording && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (error) {
        // Recognition may already have stopped.
      }

      setIsRecording(false);
    }

    setLoading(true);

    try {
      const currentQ =
        mockInterviewQuestion?.[activeQuestionIndex]?.question || "";

      const modelA =
        mockInterviewQuestion?.[activeQuestionIndex]?.answer || "";

      const feedbackPrompt = `You are a senior technical interviewer.

Question: "${currentQ}"
Candidate Answer: "${answerText}"
Ideal Model Answer: "${modelA}"

Evaluate the answer. Return strictly a JSON object formatted as:
{
  "rating": <number from 1 to 10>,
  "feedback": "<2-3 constructive sentences covering strengths, technical accuracy, and specific areas for improvement>"
}`;

      const result = await chatSession.sendMessage(feedbackPrompt);
      const rawText = await result.response.text();

      const cleaned = rawText
        .replace(/```\s*json\s*/gi, "")
        .replace(/```/g, "")
        .trim();

      let jsonFeedbackResp = {};

      try {
        jsonFeedbackResp = JSON.parse(cleaned);
      } catch (parseError) {
        const match = cleaned.match(/\{[\s\S]*\}/);

        if (match) {
          try {
            jsonFeedbackResp = JSON.parse(match[0]);
          } catch (nestedParseError) {
            console.warn(
              "Could not parse AI feedback JSON:",
              nestedParseError
            );
          }
        }
      }

      const parsedRating = Number(jsonFeedbackResp?.rating);

      const rating = Number.isFinite(parsedRating)
        ? Math.min(10, Math.max(1, parsedRating))
        : 7;

      const answerRecord = {
        mockIdRef: interviewData?.mockId || "",
        question: currentQ,
        correctAns: modelA,
        userAns: answerText,
        feedback:
          jsonFeedbackResp?.feedback ||
          "Your answer was recorded. Review your final interview analytics for detailed feedback.",
        rating: String(rating),
        userEmail:
          user?.primaryEmailAddress?.emailAddress || "anonymous",
        createdAt: moment().format("DD-MM-YYYY"),
      };

      await db.insert(UserAnswer).values(answerRecord);

      toast.success(
        "Answer evaluated and saved successfully!"
      );

      setUserAnswer("");
      onAnswerSave?.(answerRecord);
    } catch (error) {
      console.error("Answer save error:", error);

      toast.error(
        "Could not evaluate or save your answer. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel relative flex h-full min-h-[640px] flex-col justify-between gap-5 overflow-hidden rounded-3xl border border-slate-200/70 p-4 dark:border-white/10 sm:p-6">
      {/* AI evaluation loading overlay */}
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 flex flex-col items-center justify-center space-y-4 bg-slate-950/85 p-6 text-center backdrop-blur-md"
          >
            <Loader2 className="h-12 w-12 animate-spin text-cyan-400" />

            <div>
              <h3 className="font-bold text-white">
                AI is evaluating your answer...
              </h3>

              <p className="mt-1 text-sm text-slate-300">
                Reviewing your response and preparing feedback.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-5">
        {/* AI interviewer avatar */}
        <section className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-slate-100 via-white to-cyan-50 p-4 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/70 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/20 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300">
                <Headphones className="h-5 w-5" />
              </span>

              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  AI Interviewer
                </p>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Live interview assistant
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={
                webcamEnabled ? DisableWebcam : EnableWebcam
              }
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white/70 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-cyan-500/40 hover:text-cyan-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:text-cyan-300"
              aria-pressed={webcamEnabled}
            >
              {webcamEnabled ? (
                <>
                  <CameraOff className="h-4 w-4 text-red-400" />
                  Hide camera
                </>
              ) : (
                <>
                  <Video className="h-4 w-4 text-cyan-500" />
                  Show camera
                </>
              )}
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,1fr)_132px]">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

                {isRecording
                  ? "Listening to your answer"
                  : "Session ready"}
              </span>

              <h3 className="text-lg font-bold leading-snug text-slate-900 dark:text-white sm:text-xl">
                {isRecording
                  ? "I'm listening. Take your time."
                  : "Whenever you're ready, let's begin."}
              </h3>

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Speak clearly to record your answer, or type it
                below. Your response will be evaluated when you
                submit it.
              </p>

              {/* Animated voice indicator */}
              <div
                className="flex items-center gap-1.5 pt-1"
                aria-label={
                  isRecording
                    ? "Audio recording active"
                    : "Audio recording inactive"
                }
              >
                {[0, 1, 2, 3, 4, 5, 6].map((bar) => (
                  <motion.span
                    key={bar}
                    className="w-1.5 rounded-full bg-gradient-to-t from-cyan-500 to-violet-500"
                    animate={
                      isRecording
                        ? {
                          height: [
                            5,
                            15 + (bar % 3) * 4,
                            7,
                            21,
                            5,
                          ],
                        }
                        : { height: 5 }
                    }
                    transition={{
                      duration: 0.8,
                      repeat: isRecording ? Infinity : 0,
                      delay: bar * 0.07,
                    }}
                  />
                ))}

                <span className="ml-2 text-[11px] text-slate-500 dark:text-slate-400">
                  {isRecording ? "Recording" : "Voice assisted"}
                </span>
              </div>
            </div>

            <div className="mx-auto w-full max-w-[150px] sm:max-w-none">
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/20 bg-slate-200 shadow-lg shadow-slate-950/10 dark:bg-slate-800">
                <img
                  src={AI_INTERVIEWER_IMAGE}
                  alt="AI interviewer avatar"
                  className="h-full w-full object-cover object-center"
                  loading="lazy"
                />

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 to-transparent px-3 pb-3 pt-8">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white">
                    AI Interviewer
                  </p>

                  <p className="mt-0.5 text-[10px] text-slate-200">
                    {isRecording
                      ? "Listening now"
                      : "Ready to listen"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Candidate webcam preview */}
        <AnimatePresence>
          {webcamEnabled && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black"
            >
              <video
                ref={webcamRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover"
              />

              <div className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-lg border border-white/10 bg-black/60 px-2.5 py-1.5 text-[10px] font-semibold text-white backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Your camera preview
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Recording status */}
        <AnimatePresence>
          {isRecording && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-300"
            >
              <Radio className="h-4 w-4 animate-pulse" />

              Recording live — your speech is being transcribed below.
            </motion.div>
          )}
        </AnimatePresence>

        {/* Typed answer and speech transcript */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <label htmlFor="interview-answer" className="font-medium">
              Your response (speech or typed)
            </label>

            <span className="tabular-nums">
              {userAnswer.length} characters
            </span>
          </div>

          <textarea
            id="interview-answer"
            className="min-h-[132px] w-full resize-y rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-sm leading-relaxed text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/15 dark:border-white/10 dark:bg-slate-950/50 dark:text-white dark:placeholder:text-slate-500"
            placeholder="Click Record answer to speak, or type your answer here..."
            value={userAnswer}
            onChange={(event) => setUserAnswer(event.target.value)}
            disabled={loading}
          />
        </div>
      </div>

      {/* Recording and evaluation controls */}
      <div className="mt-auto grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 dark:border-white/10 sm:grid-cols-2">
        <Button
          type="button"
          disabled={loading}
          variant="outline"
          onClick={StartStopRecording}
          className={`h-12 rounded-xl border text-xs font-bold transition-all ${isRecording
            ? "border-red-500/40 bg-red-500/10 text-red-600 hover:bg-red-500/15 dark:text-red-300"
            : "border-slate-200 text-slate-800 hover:border-cyan-500/40 hover:bg-cyan-500/5 dark:border-white/10 dark:text-slate-200"
            }`}
        >
          {isRecording ? (
            <>
              <StopCircle className="mr-2 h-4 w-4 text-red-500" />
              Stop recording
            </>
          ) : (
            <>
              <Mic className="mr-2 h-4 w-4 text-cyan-500" />
              Record answer
            </>
          )}
        </Button>

        <Button
          type="button"
          onClick={UpdateUserAnswer}
          disabled={
            loading || !userAnswer.trim() || isRecording
          }
          className="h-12 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-600 text-xs font-bold text-white shadow-lg shadow-cyan-500/15 transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle2 className="mr-2 h-4 w-4" />
          )}

          {isRecording
            ? "Stop recording to submit"
            : "Save & evaluate answer"}
        </Button>
      </div>
    </div>
  );
};

export default RecordAnswerSection;