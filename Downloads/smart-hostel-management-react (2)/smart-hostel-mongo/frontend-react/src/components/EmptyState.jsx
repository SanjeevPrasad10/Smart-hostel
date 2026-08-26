export default function EmptyState({ emoji = '📭', text = 'Nothing here yet.' }) {
  return (
    <div className="empty-state">
      <div className="emoji">{emoji}</div>
      <p className="muted">{text}</p>
    </div>
  );
}
