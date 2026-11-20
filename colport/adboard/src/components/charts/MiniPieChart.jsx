// /src/components/charts/MiniPieChart.jsx
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import "./chart.css";

export default function MiniPieChart({ data }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  
  return (
    <div className="mini-pie-chart">
      <ResponsiveContainer width="100%" height={140}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={35}
            outerRadius={50}
            paddingAngle={2}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      
      <div className="pie-center-label">
        <div className="center-total">{total}%</div>
        <div className="center-text">of students</div>
      </div>
    </div>
  );
}
