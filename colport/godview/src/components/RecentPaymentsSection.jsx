export default function RecentPaymentsSection({ payments }) {
  return (
    <section className="card table-card">
      <div className="card-head">
        <h2>Recent payments</h2>
        <span>Real-time ledger</span>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Reference</th>
              <th>Student</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((payment) => (
              <tr key={payment.id}>
                <td>{payment.id}</td>
                <td>{payment.student}</td>
                <td>{payment.amount}</td>
                <td>
                  <span className={`pill ${payment.status.toLowerCase()}`}>{payment.status}</span>
                </td>
                <td>{payment.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
