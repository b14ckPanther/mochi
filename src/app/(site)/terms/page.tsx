import type { Metadata } from 'next';
import LegalPage, { CONTACT } from '@/components/legal/LegalPage';

export const metadata: Metadata = { title: 'Terms of Use', description: 'The terms for using Mochi, a free practice tool for coding assessments.', alternates: { canonical: '/terms' } };

export default function Terms() {
  return (
    <LegalPage here="/terms" title="Terms of Use" intro="Mochi is a free, open-source practice tool for coding assessments, made by one developer, Nour Alden Mousa. These terms are short on purpose. By using Mochi you agree to them.">
      <h2>What Mochi is</h2>
      <p>Mochi helps you practise for coding online assessments and interviews: lessons, drills, a mock test, pattern cards and an AI teacher. It is a study aid. It is not affiliated with Amazon or any other company it mentions, and it cannot promise what a real assessment will contain or that you will pass one.</p>
      <h2>Using it fairly</h2>
      <ul>
        <li>Use Mochi to practise and learn. Don't use it, or its AI teacher, to get help during a live, proctored assessment or interview. That breaks those companies' rules, and it isn't what Mochi is for.</li>
        <li>Don't try to break, overload or misuse the service, get around its limits, or use the AI teacher for things unrelated to practice.</li>
        <li>Don't use Mochi for anything unlawful.</li>
      </ul>
      <h2>The AI teacher</h2>
      <p>Mochi's teacher runs on Claude, an AI model made by Anthropic. It can be wrong. Check its explanations and code yourself, the way you would with any study partner. Its answers are not professional advice.</p>
      <p>If you use your own Claude API key, you are responsible for that key and for what Anthropic charges you for it. Usage by Mochi may be limited, paused or changed at any time, for example to keep the free version affordable.</p>
      <h2>Your account</h2>
      <p>Where sign-in is available, you sign in with Google or GitHub. Keep that account secure. You can stop using Mochi at any time and ask for your data to be deleted (see the Privacy Policy).</p>
      <h2>Your code and content</h2>
      <p>The code and notes you write in Mochi are yours. You give Mochi only the permission it needs to store them for you and send them to the AI teacher when you ask for help.</p>
      <h2>Mochi's code and content</h2>
      <p>Mochi's source code is open source under the MIT licence, on GitHub at b14ckPanther/mochi. The practice problems, lessons and the Mochi character are original. Company names and logos shown on the site belong to their owners and are used only to name those companies.</p>
      <h2>Paid plans</h2>
      <p>Mochi is free today. If paid plans are offered later, their price and terms will be shown clearly before you pay anything.</p>
      <h2>No warranty</h2>
      <p>Mochi is provided as it is, without warranties of any kind. It may have bugs, be unavailable, or change. To the fullest extent the law allows, its maker is not liable for any loss that comes from using it, or from not being able to use it.</p>
      <h2>Changes</h2>
      <p>These terms may change as Mochi grows. The date at the top shows the latest version. If a change is significant, it will be noted on the site.</p>
      <h2>Contact</h2>
      <p>Questions about these terms: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
    </LegalPage>
  );
}
