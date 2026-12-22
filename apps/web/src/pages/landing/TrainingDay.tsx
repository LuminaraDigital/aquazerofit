import { Link } from 'react-router-dom';
import { COACHES } from '@aquazerofit/shared';
import { TargetsLabel } from './TargetsLabel';

export function TrainingDay() {
  return (
    <section id="training" className="grid scroll-mt-24 items-center gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <p className="fight-tag">Training &amp; recovery</p>
        <h2 className="fight-title">Your first round starts at home.</h2>
        <p className="fight-lead">No gym? Pick shadow boxing from the workout library. Practise footwork and combinations in the air, then log the session. Add strength work with the equipment you have.</p>
        <div className="fight-session">
          <img src="/coaches/king/portrait-hd.webp" loading="lazy" alt="King Yamsiri in Muay Thai guard" />
          <div>
            <p className="stat-label text-primary">From the exercise library</p>
            <h3>Shadow boxing</h3>
            <p>Beginner · Cardio · No equipment</p>
            <Link to="/features#training">Explore training plans ↗</Link>
          </div>
        </div>
        <p className="mt-6 text-on-surface-variant">Choose your goal and activity level to preview daily calories, macros and water. Change any setting to see how your targets adjust.</p>
      </div>
      <TargetsLabel />
    </section>
  );
}
