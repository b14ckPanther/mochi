import type { Metadata } from 'next';
import LegalPage, { CONTACT } from '@/components/legal/LegalPage';

export const metadata: Metadata = { title: 'Accessibility Statement', description: 'How Mochi works with keyboards, screen readers and reduced motion, and how to report a problem.', alternates: { canonical: '/accessibility' } };

export default function Accessibility() {
  return (
    <LegalPage here="/accessibility" title="Accessibility Statement" intro="Mochi should be usable by everyone getting ready for a coding interview. This page says what has been done, what still falls short, and how to reach out when something gets in your way.">
      <h2>The standard we aim for</h2>
      <p>Mochi aims to meet the Web Content Accessibility Guidelines (WCAG) 2.1 at level AA. It has not yet had a formal external audit, so it doesn't claim full conformance. It is tested by hand with a keyboard, at different zoom levels, on phones, and with reduced motion turned on.</p>
      <h2>What's in place</h2>
      <ul>
        <li>Everything can be reached and used with a keyboard, and keyboard focus is always visible.</li>
        <li>When your system asks for reduced motion, the landing page's film, the animations and Mochi's movement are replaced by still frames and simple fades.</li>
        <li>Text and controls are designed for strong contrast on the dark background, and pages still work when zoomed to 200%.</li>
        <li>Sound is optional, off until you interact with the page, and can be muted from a visible switch.</li>
        <li>Headings, landmarks, labels and live regions are marked up for screen readers, and decorative graphics are hidden from them.</li>
        <li>Nothing in Mochi flashes more than three times a second.</li>
        <li>The layout adapts to phones, tablets and desktops, and can be installed as an app.</li>
      </ul>
      <h2>Known limitations</h2>
      <ul>
        <li>Mochi, the 3D character, is a visual companion. Everything it says also appears as text in the teacher panel, but its gestures and where it sits on your code are visual only.</li>
        <li>The code editor (Monaco) has its own accessibility help, opened with Alt+F1 (Option+F1 on a Mac) inside the editor, but some editor features may still be hard to use with a screen reader.</li>
        <li>Diagrams Mochi draws are images. Their source is shown as text if a drawing fails, and Mochi also explains them in words, but they don't yet have full text descriptions.</li>
        <li>The mock assessment is timed. The timer is part of the practice, but you can practise the same problems without a timer in the lessons and free practice.</li>
      </ul>
      <h2>Tell us about a problem</h2>
      <p>If something in Mochi is hard or impossible for you to use, please write to <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. Say which page and what happened, and what you use (for example a screen reader or zoom level) if you're comfortable sharing it. You should get a reply within five working days, and real fixes, not just a reply.</p>
    </LegalPage>
  );
}
