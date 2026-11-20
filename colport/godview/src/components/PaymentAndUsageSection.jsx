import { donutStyle, toTitle } from '../lib/format';

export default function PaymentAndUsageSection({ range, paymentSplit, productUsage, decisionInsights }) {
  return (
    <section className="grid-2">
      <div className="card">
        <div className="card-head">
          <h2>Payment health</h2>
          <span>{range}</span>
        </div>
        <div className="donut-wrap">
          <div className="donut" style={{ background: donutStyle(paymentSplit) }}>
            <div className="donut-center">
              <p>Success</p>
              <h3>{paymentSplit[0].value}%</h3>
            </div>
          </div>
          <div className="legend">
            {paymentSplit.map((item) => (
              <div key={item.label} className="legend-row">
                <span style={{ background: item.color }} />
                <p>{item.label}</p>
                <strong>{item.value}%</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>System usage split</h2>
          <span>Howfar vs Adboard</span>
        </div>
        <div className="bar-list">
          {productUsage.map((module) => (
            <div key={module.key} className="bar-row">
              <div>
                <p>{toTitle(module.label)}</p>
                <span>{module.count} events</span>
              </div>
              <div className={`bar product-${module.key}`}>
                <span style={{ width: `${module.share}%` }} />
              </div>
              <strong className="bar-value">{module.share}%</strong>
            </div>
          ))}
        </div>
        <div className="insight-compact">
          {decisionInsights.map((insight) => (
            <p key={insight}>{insight}</p>
          ))}
        </div>
      </div>
    </section>
  );
}
