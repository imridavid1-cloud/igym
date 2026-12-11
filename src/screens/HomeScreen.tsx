const dateFormat = new Intl.DateTimeFormat('he-IL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

export function HomeScreen() {
  return (
    <>
      <header className="screen-header">
        <p className="screen-header__eyebrow">{dateFormat.format(new Date())}</p>
        <h1 className="screen-header__title">האימון של היום</h1>
      </header>
      <section className="card">
        <p className="label">הבא בתור</p>
        <p className="muted">תוכניות האימון יתווספו בשלב הבא.</p>
      </section>
    </>
  );
}
