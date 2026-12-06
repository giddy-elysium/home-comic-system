type HeaderStatsProps = {
  seriesCount: number;
  issueCount: number;
  ownedCount: number;
  wantedCount: number;
};

export function HeaderStats({ seriesCount, issueCount, ownedCount, wantedCount }: HeaderStatsProps) {
  const stats = [
    { label: "Series", value: seriesCount },
    { label: "Total issues", value: issueCount },
    { label: "Owned", value: ownedCount },
    { label: "Wanted", value: wantedCount }
  ];

  return (
    <header className="topBar">
      <div>
        <p className="topLabel">Collection</p>
        <h1>Comic Collection Portal</h1>
        <p className="topCopy">Track the issues you own, spot the gaps in each run, and keep a want list.</p>
      </div>
      <div className="topStats">
        {stats.map((stat) => (
          <article className="statCard" key={stat.label}>
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </article>
        ))}
      </div>
    </header>
  );
}
