import type { Metadata } from 'next';
import LegalPage, { CONTACT } from '@/components/legal/LegalPage';

export const metadata: Metadata = {
  title: 'Mochi for iPhone and iPad: Support',
  description: 'Help with streaks, syncing between devices, widgets and deleting your data in the Mochi app.',
  alternates: { canonical: '/ios/support' },
};

const QA: [string, React.ReactNode][] = [
  ['How does the streak work?', 'Answer three cards in a day and that day counts. The streak keeps going as long as you practise every day.'],
  ['Do I need an account?', 'No. Everything works without signing in. Signing in with Apple only keeps your progress in step between your iPhone and iPad through your own iCloud.'],
  ["My progress isn't showing on my other device.", 'Check that both devices use the same Apple Account, that iCloud is on, and that you signed in to Mochi on both. Syncing can take a minute.'],
  ['How do I add the widget?', 'Touch and hold the Home Screen or the Lock Screen, tap Edit, then add Mochi. Mochi sleeps on the widget until you finish the day’s cards.'],
  ['How do I turn the sounds off?', 'Open the Progress tab, tap the gear, and switch off Sounds. The Ring/Silent switch also mutes Mochi.'],
  ['How do I delete my data?', <>Open the Progress tab, tap the gear, then <b>Delete account</b> (signed in) or <b>Erase all data on this device</b> (not signed in).</>],
  ['How do I write full solutions?', 'Each lesson has an optional link to open the full lesson on this website, where your code runs against hidden tests.'],
  ['Mochi fell asleep.', 'Mochi naps after two quiet minutes. Tap Mochi to wake him up.'],
];

export default function IosSupport() {
  return (
    <LegalPage here="/ios/support" title="Support for the iPhone and iPad app" intro="Mochi helps you get ready for coding assessments with five short cards a day: predict the output, spot the bug, pick the complexity, a quick check, and name the pattern.">
      {QA.map(([q, a]) => (
        <section key={q}>
          <h2>{q}</h2>
          <p>{a}</p>
        </section>
      ))}
      <h2>Still stuck?</h2>
      <p>Write to <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. Say what you tapped and what happened, and which device you use. You should get a reply within five working days.</p>
    </LegalPage>
  );
}
