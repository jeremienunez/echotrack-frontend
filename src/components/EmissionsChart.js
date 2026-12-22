import React from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatNumber } from '../utils/journeys';

const AXIS_TEXT = { fill: '#6b7280', fontSize: 13 };

const ChartTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const { month, emissions } = payload[0].payload;
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm shadow-md">
      <p className="font-semibold">{formatNumber(emissions)} kg CO₂</p>
      <p className="text-gray-500">{month}</p>
    </div>
  );
};

// data : [{ month, emissions }], du mois le plus ancien au plus récent.
const EmissionsChart = ({ data }) => (
  <>
    <div className="min-h-64 flex-1" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" minHeight={256}>
        <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="month" tick={AXIS_TEXT} tickLine={false} axisLine={{ stroke: '#d1d5db' }} />
          <YAxis tick={AXIS_TEXT} tickLine={false} axisLine={false} width={44} tickFormatter={formatNumber} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f3f4f6' }} />
          <Bar dataKey="emissions" fill="#249b5b" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
    <table className="sr-only">
      <caption>Émissions de CO₂ par mois, en kg</caption>
      <tbody>
        {data.map(({ month, emissions }) => (
          <tr key={month}>
            <th scope="row">{month}</th>
            <td>{formatNumber(emissions)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </>
);

export default EmissionsChart;
