export default function Illustration({
  html,
  className = ''
}) {
  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
