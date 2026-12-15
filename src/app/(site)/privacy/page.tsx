import type { Metadata } from 'next';
import LegalPage, { CONTACT } from '@/components/legal/LegalPage';

export const metadata: Metadata = { title: 'Privacy Policy', description: 'What Mochi stores, where, and why. Your code runs in your browser.', alternates: { canonical: '/privacy' } };

export default function Privacy() {
  return (
    <LegalPage here="/privacy" title="Privacy Policy" intro="Mochi collects as little as it can. There are no ads, no trackers and no selling of data. Here is exactly what is kept, where, and why.">
      <h2>Without an account</h2>
      <p>Your progress, code, notes, chat history and settings are saved in your own browser (local storage) on your device. They are not sent to Mochi's servers, except the parts you send to the AI teacher (below). Clearing your browser's site data deletes them.</p>
      <h2>When you talk to the AI teacher</h2>
      <p>When you ask Mochi something, or start a guided or solve session, your message, the current problem, your code and the recent conversation are sent through Mochi's server to Anthropic, which runs the Claude model, so it can answer. Mochi does not keep a copy of these messages on its server. Anthropic processes them under its own commercial terms and privacy policy, and does not use them to train its models by default.</p>
      <p>Don't put personal or sensitive information in your messages or code that the teacher doesn't need.</p>
      <h2>Daily message limits</h2>
      <p>To keep Mochi free, each person gets a few messages with the AI teacher a day. For guests, Mochi counts them by a scrambled, one-way code made from your internet address. The address itself is never stored, and the code can’t be turned back into it. For signed-in learners, the count is kept with the account. Counts only matter for the day they count.</p>
      <h2>If you use your own Claude key</h2>
      <p>You can give Mochi your own Claude API key to remove the daily limit. It is saved in your browser only and is not added to your account. It is sent with each request to Mochi’s server, which passes it to Anthropic for that one call and never stores or logs it. Messages sent with your key are billed to you by Anthropic. Remove it in the app at any time, or delete it in the Claude Console to stop it working everywhere.</p>
      <h2>If you sign in</h2>
      <p>Where sign-in is available, you sign in with Google or GitHub. Mochi then stores:</p>
      <ul>
        <li>your name, email address and profile picture, as given by Google or GitHub;</li>
        <li>a session record so you stay signed in (with the device's IP address and browser name, for security);</li>
        <li>a copy of your progress, code, notes and settings, so it follows you across devices (your chats with Mochi stay in the browser);</li>
        <li>how many AI messages you have used each day, to apply the free daily limit.</li>
      </ul>
      <p>Mochi never sees your Google or GitHub password. This data is stored in a Postgres database run by Neon, in Frankfurt, Germany.</p>
      <h2>Your own Claude API key</h2>
      <p>If Mochi lets you use your own key, it is used only to make your requests to Claude. It is never sold, shared or written to logs.</p>
      <h2>Cookies</h2>
      <p>Mochi uses only the cookies it needs to keep you signed in. There are no advertising or analytics cookies.</p>
      <h2>Hosting</h2>
      <p>Mochi is hosted on Vercel. Like any web host, Vercel handles basic request information, such as IP addresses, to serve the site and protect it from abuse.</p>
      <h2>Who your data is shared with</h2>
      <p>Only the services above, and only to run Mochi: Anthropic (the AI teacher), Neon (the database), Vercel (hosting), and Google or GitHub (sign-in). Nothing is sold or shared for marketing.</p>
      <h2>How long it is kept</h2>
      <p>Account data and saved progress are kept until you ask for them to be deleted. Daily message counts are only needed for the day they count.</p>
      <h2>Your choices</h2>
      <p>You can ask to see, correct, export or delete your data at any time by emailing <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. Deletion removes your account and saved progress. Data stored only in your browser can be removed by clearing it there.</p>
      <h2>Children</h2>
      <p>Mochi is meant for students and job seekers aged 16 and over.</p>
      <h2>Changes</h2>
      <p>If this policy changes, the date at the top will change too, and significant changes will be noted on the site.</p>
    </LegalPage>
  );
}
