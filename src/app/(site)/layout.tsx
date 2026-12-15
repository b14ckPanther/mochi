import { ViewTransition } from 'react';

/**
 * Plans, sign-in and the small print. Wrapping them in a view transition makes the browser
 * cross-fade between pages instead of cutting: in and out of this group, and to the home page
 * or the app. The look of the fade lives in globals.css.
 */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="site-notch" aria-hidden="true" />
      <ViewTransition>{children}</ViewTransition>
    </>
  );
}
