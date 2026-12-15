/** Where Mochi will stand, shown while the 3D teacher loads, so the space is never an empty box. */
export default function MochiGlow({ gone = false }: { gone?: boolean }) {
  return <div aria-hidden className="mochi-glow" data-gone={gone} />;
}
