import { ArrowRight, BookOpenText, Lightbulb } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../Components/navigation/navConfig';
import type { Weakness } from '../../services/progressService';

export function ReviewNextSteps({ areas }: { areas: Weakness[] }) {
  const focus = areas
    .filter(area => area.subject.trim() && Number.isFinite(area.percent) && area.percent > 0)
    .reduce<Weakness | undefined>((largest, area) => !largest || area.percent > largest.percent ? area : largest, undefined);

  return <section className="review-next-steps" aria-labelledby="review-next-heading">
    <div className="flex items-center gap-2"><Lightbulb size={17} aria-hidden="true"/><h3 id="review-next-heading" className="font-semibold">What to do next</h3></div>
    <p className="mt-2 text-sm text-muted">{focus
      ? <>Start with <strong className="font-medium text-ink">{focus.subject}</strong>, your largest share of recorded mistakes. Review the concept, then choose this topic in Quiz for a short practice session.</>
      : 'Choose a topic you want to strengthen. Review your course notes, then complete a short quiz to start building your review picture.'}</p>
    <div className="review-study-tip"><p className="font-medium">Make each mistake useful</p><p className="mt-1 text-xs text-muted">Before reading the explanation, explain your answer in your own words. Note what you missed and revisit it in your next study session.</p></div>
    <div className="review-next-links"><Link to={ROUTES.quiz}>Practice a topic <ArrowRight size={15} aria-hidden="true"/></Link><Link to={ROUTES.documents}><BookOpenText size={15} aria-hidden="true"/>Browse readings</Link></div>
    {focus && <p className="mt-3 text-xs text-muted">Chart percentages show the share of recorded mistakes by subject, not your overall exam score.</p>}
  </section>;
}
