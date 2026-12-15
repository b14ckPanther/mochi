'use client';
import { watchSleep } from '@/lib/teacher';
import { useEffect, useState } from 'react';
import Rail from '@/components/Rail';
import TeacherPanel from '@/components/TeacherPanel';
import Home from '@/components/views/Home';
import Lesson from '@/components/views/Lesson';
import Mock from '@/components/views/Mock';
import Free from '@/components/views/Free';
import { Drill, DrillList } from '@/components/views/Drills';
import { Kit, LeetList, Sheet } from '@/components/views/Lists';
import { LESSONS } from '@/lib/content';
import { useAppState } from '@/lib/store';
import { bootPython } from '@/lib/python';
import { unlockAudio } from '@/lib/sfx';
import Progress from '@/components/views/Progress';
import Footer from '@/components/Footer';
import Entrance from '@/components/Entrance';
import { ConfirmHost } from '@/components/Confirm';
import GameLayer from '@/components/hud/GameLayer';
import Cards from '@/components/views/Cards';
import { nextDue } from '@/lib/cards';
import { afterProgress } from '@/lib/progress';
import { item, passed, setState } from '@/lib/store';
import { play } from '@/lib/sfx';
import Pwa from '@/components/Pwa';
import { OwnKey } from '@/components/views/OwnKey';
import { ProgressSync } from '@/components/Account';
import { course } from '@/lib/course';
import MobileNav from '@/components/MobileNav';
import { afterFirstFrame } from '@/lib/firstFrame';

// start fetching the 3D teacher while the page is still starting up, not after
if (typeof window !== 'undefined') void import('@/components/teacher/TeacherScene');

export default function Page() {
  const s = useAppState();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // app shortcuts: /learn?go=next|cards|mock|progress|key
    const go = new URLSearchParams(window.location.search).get('go');
    if (go) {
      setState((x) => { x.view = go === 'next' ? course(x).next.view : go === 'cards' || go === 'mock' || go === 'progress' || go === 'key' ? go : x.view; });
      window.history.replaceState(null, '', '/learn');
    }
  }, []);
  useEffect(() => {
    // Python's engine is about 5 MB. Opening a problem starts it at once (the workbench asks for it);
    // otherwise it waits until Mochi is on screen, and on Data Saver it waits for a problem.
    setMounted(true); afterProgress();
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!saveData) afterFirstFrame(bootPython);
    const seen = () => setState((x) => { x.lastSeen = Date.now(); }); const t = setInterval(seen, 60000); window.addEventListener('beforeunload', seen);
    const stopSleep = watchSleep();
    const u = () => unlockAudio();
    window.addEventListener('pointerdown', u, { once: true }); window.addEventListener('keydown', u, { once: true });
    return () => { stopSleep(); clearInterval(t); window.removeEventListener('beforeunload', seen); window.removeEventListener('pointerdown', u); window.removeEventListener('keydown', u); };
  }, []);
  if (!mounted) return <div className="h-screen bg-ink" />;
  const v = s.view;
  let body: React.ReactNode;
  if (v === 'drills') body = <DrillList />;
  else if (v.startsWith('drill:')) body = <Drill id={v.slice(6)} />;
  else if (LESSONS.some((l: { id: string }) => l.id === v)) body = <Lesson id={v} />;
  else if (v === 'mock') body = <Mock />;
  else if (v === 'free') body = <Free />;
  else if (v === 'lc') body = <LeetList />;
  else if (v === 'progress') body = <Progress />;
  else if (v === 'kit') body = <Kit />;
  else if (v === 'sheet') body = <Sheet />;
  else if (v === 'key') body = <OwnKey />;
  else if (v === 'cards') body = <Cards unlocked={LESSONS.filter((l: { id: string }) => passed(item(s, l.id))).map((l: { id: string }) => l.id)} review={s.review}
    onReview={(id, knew) => { play(knew ? 'pass' : 'card'); setState((x) => { const b = knew ? Math.min(5, (x.review[id]?.box || 1) + 1) : 1; x.review[id] = { box: b, due: nextDue(b, Date.now()) }; }); }} />;
  else body = <Home />;
  return (
    <div className="app">
      <ProgressSync />
      <Rail />
      <MobileNav />
      <main key={v} className="view-in app-main"><div className="app-col">{body}
          <Footer /></div></main>
      <TeacherPanel />
      <ConfirmHost />
      <Entrance />
      <Pwa />
      <GameLayer />
      <div className="app-grain" aria-hidden="true" />
    </div>
  );
}
