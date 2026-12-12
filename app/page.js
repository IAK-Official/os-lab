import { LESSONS } from '@/lib/content/curriculum';
import { LessonShell } from '@/components/LessonShell';

/* The front door renders the first lesson rather than redirecting to it:
   a static export has no server to issue a redirect, and this keeps "/" a
   real, fully rendered page. */
export default function Home() {
  return <LessonShell lessonId={LESSONS[0].id} stepIndex={0} />;
}
