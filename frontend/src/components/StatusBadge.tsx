type Props = {
  online: boolean
  version?: string
}

export default function StatusBadge({ online, version }: Props) {
  return (
    <div className="status-badge" title={online ? 'Backend online' : 'Backend offline'}>
      <span className={`status-dot ${online ? 'status-on' : 'status-off'}`} />
      <span>{online ? 'Backend: Online' : 'Backend: Offline'}</span>
      {version ? <span style={{ marginLeft: 8, opacity: 0.8 }}>v{version}</span> : null}
    </div>
  )
}
