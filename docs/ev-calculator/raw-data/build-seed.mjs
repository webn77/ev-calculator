#!/usr/bin/env node
// raw-data JSON → 0002_seed.sql 변환 + 무결성 검증
// 금액(_manwon) → 원(×10000). 차종은 id 명시 insert.
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.dirname(new URL(import.meta.url).pathname);
const q = (s) => s === null || s === undefined ? 'NULL' : `'${String(s).replace(/'/g, "''")}'`;
const won = (manwon) => manwon === null || manwon === undefined ? 'NULL' : manwon * 10000;

const errors = [];
const models = JSON.parse(fs.readFileSync(path.join(DIR, '_ev-models.json'), 'utf8'));

// --- 검증 1: ev_models id 고유 ---
const evIds = new Set();
for (const m of models.ev_models) {
  if (evIds.has(m.id)) errors.push(`ev_models id 중복: ${m.id}`);
  evIds.add(m.id);
  if (!['passenger', 'freight', 'bus'].includes(m.vehicle_category))
    errors.push(`ev_models id ${m.id}: 잘못된 category '${m.vehicle_category}'`);
}

// --- 지역 파일 로드 + 검증 2: ev_model_id 참조 무결성 ---
const regionFiles = fs.readdirSync(DIR).filter(f => f.endsWith('.json') && f !== '_ev-models.json');
const regions = [];
for (const f of regionFiles) {
  const r = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  for (const seg of ['passenger', 'freight', 'bus']) {
    for (const row of (r[seg] || [])) {
      if (!evIds.has(row.ev_model_id))
        errors.push(`${f} ${seg}: ev_model_id ${row.ev_model_id} 가 마스터에 없음`);
    }
  }
  regions.push({ file: f, ...r });
}

if (errors.length) {
  console.error('❌ 검증 실패:\n' + errors.map(e => '  - ' + e).join('\n'));
  process.exit(1);
}

// --- SQL 생성 ---
const out = [];
out.push('-- EV-001 시드 (raw-data JSON 자동변환, build-seed.mjs). 금액=원.');
out.push('');
out.push('BEGIN;');
out.push('');
out.push('TRUNCATE public.ev_compatible_chargers CASCADE;');
out.push('TRUNCATE public.local_vehicle_subsidies CASCADE;');
out.push('TRUNCATE public.local_subsidies CASCADE;');
out.push('TRUNCATE public.ev_models CASCADE;');
out.push('TRUNCATE public.ice_models CASCADE;');
out.push('');

// ice_models
out.push('INSERT INTO public.ice_models (id, brand, model_name, fuel_type, fuel_efficiency_km_l, displacement_cc, base_price) OVERRIDING SYSTEM VALUE VALUES');
out.push(models.ice_models.map(m =>
  `(${m.id}, ${q(m.brand)}, ${q(m.model_name)}, ${q(m.fuel_type)}, ${m.fuel_efficiency_km_l}, ${m.displacement_cc}, ${won(m.base_price_manwon)})`
).join(',\n') + ';');
out.push('');

// ev_models
out.push('INSERT INTO public.ev_models (id, brand, model_name, vehicle_category, battery_kwh, range_km, efficiency_wh_per_km, base_price, national_subsidy) OVERRIDING SYSTEM VALUE VALUES');
out.push(models.ev_models.map(m =>
  `(${m.id}, ${q(m.brand)}, ${q(m.model_name)}, ${q(m.vehicle_category)}, ${m.battery_kwh ?? 'NULL'}, ${m.range_km ?? 'NULL'}, ${m.efficiency_wh_per_km ?? 'NULL'}, ${won(m.base_price_manwon)}, ${won(m.national_subsidy_manwon)})`
).join(',\n') + ';');
out.push('');

// local_subsidies + local_vehicle_subsidies (지역별)
let lsId = 1;
for (const r of regions) {
  out.push(`-- ${r.file}`);
  out.push(`INSERT INTO public.local_subsidies (id, province, city, passenger_local_ratio) OVERRIDING SYSTEM VALUE VALUES (${lsId}, ${q(r.province)}, ${q(r.city)}, ${r.passenger_local_ratio});`);
  const rows = [...(r.passenger || []), ...(r.freight || []), ...(r.bus || [])];
  if (rows.length) {
    out.push('INSERT INTO public.local_vehicle_subsidies (local_subsidy_id, ev_model_id, local_amount) VALUES');
    out.push(rows.map(row => `(${lsId}, ${row.ev_model_id}, ${won(row.local_manwon)})`).join(',\n') + ';');
  }
  out.push('');
  lsId++;
}

out.push('COMMIT;');

const sql = out.join('\n');
fs.writeFileSync(path.join(DIR, '..', '..', '..', 'supabase', 'migrations', '0002_seed.sql'), sql);
console.log(`✅ 검증 통과 + 0002_seed.sql 생성`);
console.log(`   ev_models: ${models.ev_models.length}, ice_models: ${models.ice_models.length}, regions: ${regions.length}`);
console.log(`   지역: ${regions.map(r => r.file.replace('.json','')).join(', ')}`);
