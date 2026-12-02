/**
 * Keeps the supplied HTML prototype intact so the initial React project
 * renders the exact reference UI and interactions. As you migrate screens,
 * replace this iframe with React pages/components one section at a time.
 */
export default function PrototypeFrame() {
  return (
    <iframe
      className="prototype-frame"
      src="/prototype/GoTogether.html"
      title="GoTogether UI prototype"
    />
  );
}