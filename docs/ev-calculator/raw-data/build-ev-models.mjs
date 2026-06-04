#!/usr/bin/env node
// subsidy-data.md의 승용 표를 기준으로 _ev-models.json의 승용 차종을 확장한다.
// 기존 7종은 유지하고, 보조금 정책 표의 승용 차종을 추가한다.
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.dirname(new URL(import.meta.url).pathname);
const modelsPath = path.join(DIR, '_ev-models.json');
const subsidyPath = path.join(DIR, '..', 'subsidy-data.md');

const current = JSON.parse(fs.readFileSync(modelsPath, 'utf8'));
const existingPassenger = new Set(
  current.ev_models
    .filter((m) => m.vehicle_category === 'passenger')
    .map((m) => normalize(m.model_name))
);

const subsidyLines = fs.readFileSync(subsidyPath, 'utf8').split(/\r?\n/);
const passengerRanges = [
  [28, 103], // 2026 승용 표 본문만 사용
];

const parsed = [];
for (const [start, end] of passengerRanges) {
  const passengerLines = subsidyLines.slice(start, end);
  for (const line of passengerLines) {
    if (!line.startsWith('|')) continue;
    if (line.includes(':---')) continue;

    const cols = line.split('|').slice(1, -1).map((s) => s.trim());
    if (cols.length !== 4) continue;

    const [brandRaw, model_name, base_price_raw, subsidy_raw] = cols;
    if (model_name === '차종' || model_name.startsWith('###')) continue;
    if (!/^[\d,]+$/.test(base_price_raw.replace(/\*/g, ''))) continue;
    if (!/^[\d,]+$/.test(subsidy_raw.replace(/\*/g, ''))) continue;

    const brand = normalizeBrand(brandRaw);
    const modelKey = normalize(model_name);
    if (existingPassenger.has(modelKey)) continue;

    parsed.push({
      brand,
      model_name,
      base_price_manwon: Number(base_price_raw.replace(/,/g, '')),
      national_subsidy_manwon: Number(subsidy_raw.replace(/[^0-9]/g, '')),
    });
    existingPassenger.add(modelKey);
  }
}

let nextId = 8;
const newPassenger = parsed.map((row) => ({
  id: nextId++,
  brand: row.brand,
  model_name: row.model_name,
  vehicle_category: 'passenger',
  battery_kwh: null,
  range_km: null,
  efficiency_wh_per_km: null,
  base_price_manwon: row.base_price_manwon,
  national_subsidy_manwon: row.national_subsidy_manwon,
}));

const merged = {
  ...current,
  ev_models: [
    ...current.ev_models.filter((m) => m.vehicle_category !== 'passenger'),
    ...current.ev_models.filter((m) => m.vehicle_category === 'passenger'),
    ...newPassenger,
  ],
};

fs.writeFileSync(modelsPath, JSON.stringify(merged, null, 2) + '\n', 'utf8');
console.log(`✅ 승용 차종 ${newPassenger.length}건 추가`);
console.log(`   총 ev_models: ${merged.ev_models.length}`);

function normalize(value) {
  return String(value)
    .replace(/\*\*/g, '')
    .replace(/\s+/g, '')
    .replace(/[()]/g, '')
    .replace(/\./g, '')
    .toLowerCase();
}

function normalizeBrand(value) {
  return String(value)
    .replace(/\*\*/g, '')
    .replace(/\(경·소형\)/g, '')
    .trim();
}
