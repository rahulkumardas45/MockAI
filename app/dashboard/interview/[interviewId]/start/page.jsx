"use client";

import { db } from "@/utils/db";
import { MockInterview } from "@/utils/schema";
import { eq } from "drizzle-orm";
import React, { useEffect, useState } from "react";
import QuestionsSection from "./_components/QuestionsSection";
import RecordAnswerSection from "./_components/RecordAnswerSection";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";

const StartInterview = ({ params }) => {
  const [interViewData, setInterviewData] = useState();
  const [mockInterviewQuestion, setMockInterviewQuestion] = useState([]);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    GetInterviewDetails();
    // Keep the existing page flow, and reload if the interview ID changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.interviewId]);

  const GetInterviewDetails = async () => {
    try {
      setIsLoading(true);
      const result = await db
        .select()
        .from(MockInterview)
        .where(eq(MockInterview.mockId, params.interviewId));

      if (result.length > 0) {
        let jsonMockResp;
        try {
          jsonMockResp = JSON.parse(result[0].jsonMockResp);
        } catch (error) {
          console.error("Could not parse interview question JSON:", error);
          jsonMockResp = {};
        }

        const questions =
          jsonMockResp.interview_questions ||
          jsonMockResp.questions ||
          (Array.isArray(jsonMockResp) ? jsonMockResp : []);

        setMockInterviewQuestion(Array.isArray(questions) ? questions : []);
        setInterviewData(result[0]);
        setActiveQuestionIndex(0);
      } else {
        setMockInterviewQuestion([]);
        setInterviewData(undefined);
      }
    } catch (error) {
      console.error("Failed to fetch interview details:", error);
      setMockInterviewQuestion([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswerSave = () => {
    if (activeQuestionIndex < mockInterviewQuestion.length - 1) {
      setActiveQuestionIndex((previous) => previous + 1);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center space-y-4">
        <div className="relative flex h-14 w-14 items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-cyan-500" />
          <span className="absolute inset-0 rounded-full bg-cyan-500/10 blur-xl" />
        </div>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Preparing your AI interview studio...
        </p>
      </div>
    );
  }
  if (!mockInterviewQuestion || mockInterviewQuestion.length === 0) {
    return (
      <div className="glass-panel mx-auto my-12 max-w-md space-y-4 rounded-3xl p-10 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
          No Interview Questions Found
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          We could not load the question bank for this session. Return to the
          interview setup and try again.
        </p>
        <Link href="/dashboard">
          <Button className="mt-2 rounded-xl">Return to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const progressPercentage = Math.round(
    ((activeQuestionIndex + 1) / mockInterviewQuestion.length) * 100
  );

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-5 pb-12 sm:space-y-6">
      {/* Session title and progress */}
      <section className="glass-panel space-y-4 rounded-3xl border border-slate-200/70 p-5 dark:border-white/10 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={`/dashboard/interview/${params.interviewId}`}
              className="shrink-0 rounded-xl bg-slate-100 p-3 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
              title="Back to interview briefing"
              aria-label="Back to interview briefing"
            >
              <ArrowLeft size={18} />
            </Link>
            <div className="min-w-0">
              <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-400">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-500" />
                </span>
                Live AI Session
              </div>
              <h1 className="truncate text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                {interViewData?.jobPosition || "Mock Interview"}
              </h1>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end sm:gap-4">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 sm:text-sm">
              Question {activeQuestionIndex + 1} of {mockInterviewQuestion.length}
            </span>
            <span className="whitespace-nowrap rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1.5 font-mono text-xs font-bold text-cyan-700 dark:text-cyan-300">
              {progressPercentage}% complete
            </span>
          </div>
        </div>

        <div
          className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10"
          role="progressbar"
          aria-valuenow={progressPercentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Interview progress"
        >
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-600"
            animate={{ width: `${progressPercentage}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>
      </section>

      {/* Main interview layout: question left, AI interviewer and response right */}
      <section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2 xl:gap-6">
        <div className="min-w-0">
          <QuestionsSection
            mockInterviewQuestion={mockInterviewQuestion}
            activeQuestionIndex={activeQuestionIndex}
            onSelectIndex={setActiveQuestionIndex}
          />
        </div>

        <div className="min-w-0">
          <RecordAnswerSection
            mockInterviewQuestion={mockInterviewQuestion}
            activeQuestionIndex={activeQuestionIndex}
            interviewData={interViewData}
            onAnswerSave={handleAnswerSave}
          />
        </div>
      </section>

      {/* Question navigation */}
      <section className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 p-4 dark:border-white/10 sm:p-5">
        <div>
          {activeQuestionIndex > 0 && (
            <Button
              variant="outline"
              onClick={() => setActiveQuestionIndex((index) => index - 1)}
              className="h-10 rounded-xl border-slate-200 text-xs font-semibold dark:border-white/10"
            >
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Previous question
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {activeQuestionIndex < mockInterviewQuestion.length - 1 ? (
            <Button
              onClick={() => setActiveQuestionIndex((index) => index + 1)}
              className="h-10 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 sm:px-5"
            >
              Skip / Next question
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          ) : (
            <Link href={`/dashboard/interview/${interViewData?.mockId}/feedback`}>
              <Button className="h-10 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-600 px-4 text-xs font-bold text-white shadow-lg shadow-emerald-500/20 hover:opacity-95 sm:px-5">
                <CheckCircle className="mr-1.5 h-4 w-4" />
                End interview & view feedback
                <Sparkles className="ml-1.5 h-4 w-4" />
              </Button>
            </Link>
          )}
        </div>
      </section>
    </main>
  );
};

export default StartInterview;

