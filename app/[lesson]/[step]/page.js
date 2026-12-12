import { notFound } from 'next/navigation';
import { LESSONS, byId } from '@/lib/content/curriculum';
import { LessonShell } from '@/components/LessonShell';

/* A static export has no server to resolve an unknown param, so anything not
   listed below must be refused outright rather than attempted — without this,
   a mistyped URL is a 500 instead of a 404. */
export const dynamicParams = false;

/* Every lesson step is its own URL and its own pre-rendered page, so the
   whole course can be exported as static files and hosted anywhere. */
export function generateStaticParams() {
  return LESSONS.flatMap(lesson =>
    lesson.steps.map((_, i) => ({ lesson: lesson.id, step: String(i + 1) }))
  );
}

export async function generateMetadata({ params }) {
  const { lesson: id, step } = await params;
  const lesson = byId(id);
  if (!lesson) return {};
  const index = Math.min(Math.max(Number(step) - 1, 0), lesson.steps.length - 1);
  return {
    title: `${lesson.title} · step ${index + 1} — OS Lab`,
    description: lesson.steps[index].plain ?? lesson.thesis.replace(/<[^>]+>/g, '')
  };
}

export default async function LessonStepPage({ params }) {
  const { lesson: id, step } = await params;
  const lesson = byId(id);
  if (!lesson) notFound();
  const index = Number(step) - 1;
  if (!Number.isInteger(index) || index < 0 || index >= lesson.steps.length) notFound();
  return <LessonShell lessonId={id} stepIndex={index} />;
}
