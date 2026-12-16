import type { Metadata } from 'next';
import LegalPage, { CONTACT } from '@/components/legal/LegalPage';

export const metadata: Metadata = {
  title: 'Mochi for iPhone and iPad: Privacy Policy',
  description: 'What the Mochi iPhone and iPad app keeps, where it stays, and how to delete it.',
  alternates: { canonical: '/ios/privacy' },
};

export default function IosPrivacy() {
  return (
    <LegalPage here="/ios/privacy" title="Privacy Policy for the iPhone and iPad app" intro="Mochi for iPhone and iPad is built to know as little about you as possible.">
      <h2>What the app keeps</h2>
      <ul>
        <li><b>Your practice progress:</b> which cards you answered, whether you got them right, and when. This is how your streak, level and progress work.</li>
        <li><b>Your settings</b>, such as whether sounds and haptics are on.</li>
      </ul>
      <p>Both stay on your device. The app has no analytics, no ads, no tracking and no third-party code.</p>
      <h2>If you sign in with Apple</h2>
      <p>Signing in is optional. If you do:</p>
      <ul>
        <li>The app stores the anonymous user identifier Apple gives it, and your first name if you choose to share it, on your device only.</li>
        <li>Your progress moves to your own private iCloud database, so it stays in step across your devices. Apple holds that data under your Apple Account. The developer cannot see or read it.</li>
        <li>The app never receives your email address.</li>
      </ul>
      <h2>Deleting your data</h2>
      <ul>
        <li><b>Settings › Delete account</b> erases your progress on the device and in your iCloud, removes your sign-in, and resets the app. To end the sign-in link, the app sends a one-time code from Apple to this website&apos;s server, which asks Apple to revoke the app&apos;s access. The server does not store the code or anything else about you.</li>
        <li>Not signed in? <b>Settings › Erase all data on this device</b> removes everything.</li>
        <li>Deleting the app also removes everything stored on the device.</li>
      </ul>
      <h2>This website</h2>
      <p>Some lessons offer an optional link to this website, which opens in a browser view inside the app. The website is covered by its own <a href="/privacy">privacy policy</a>.</p>
      <h2>Children</h2>
      <p>The app is meant for students and adults. It does not knowingly collect personal information from anyone.</p>
      <h2>Changes</h2>
      <p>If this policy changes, the new version will appear here and in the app, with a new date.</p>
      <h2>Contact</h2>
      <p>Questions about privacy: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
    </LegalPage>
  );
}
