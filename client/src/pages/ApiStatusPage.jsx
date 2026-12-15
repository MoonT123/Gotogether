
export default function ApiStatusPage() {
  return (
    <div className="wrap page">

      <h1>API Status</h1>

      <section className="card panel">

        <h2>Demo mode</h2>

        <p>
          This version uses local sample data
          and browser localStorage.
          No remote API is connected.
        </p>

        <span className="tag">
          Local data available
        </span>

      </section>

    </div>
  );
}
