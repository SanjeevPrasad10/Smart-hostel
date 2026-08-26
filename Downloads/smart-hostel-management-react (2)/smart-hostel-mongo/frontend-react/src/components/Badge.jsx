export default function Badge({ children, variant }) {
  return <span className={`badge ${variant || children}`}>{String(children).replace(/_/g, ' ')}</span>;
}
