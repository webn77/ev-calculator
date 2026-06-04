#!/usr/bin/env node
import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';

async function buildSeed() {
  const root = process.cwd();
  const rawDataDir = path.join(root, 'docs', 'ev-calculator', 'raw-data');
  const targetSqlPath = path.join(root, 'supabase', 'migrations', '0002_seed.sql');

  console.log('🚀 POKit 시드 빌더 실행...');

  // 1. 차종 마스터 읽기
  const masterPath = path.join(rawDataDir, '_ev-models.json');
  let masterData;
  try {
    const raw = await readFile(masterPath, 'utf8');
    masterData = JSON.parse(raw);
  } catch (err) {
    console.error(`❌ 차종 마스터 파일 읽기 실패: ${masterPath}`, err);
    process.exit(1);
  }

  const { ev_models = [], ice_models = [] } = masterData;

  // 2. 차종 마스터 검증 (ID 고유성)
  const evModelIds = new Set();
  const evModelMap = new Map();
  for (const model of ev_models) {
    if (evModelIds.has(model.id)) {
      console.error(`❌ 에러: ev_models 내 중복된 ID 발견 -> id: ${model.id}`);
      process.exit(1);
    }
    evModelIds.add(model.id);
    evModelMap.set(model.id, model);
  }

  const iceModelIds = new Set();
  for (const model of ice_models) {
    if (iceModelIds.has(model.id)) {
      console.error(`❌ 에러: ice_models 내 중복된 ID 발견 -> id: ${model.id}`);
      process.exit(1);
    }
    iceModelIds.add(model.id);
  }

  console.log(`✅ 차종 마스터 검증 완료: EV 차종 ${ev_models.length}개, 내연기관 차종 ${ice_models.length}개`);

  // 3. 지역별 보조금 파일 스캔
  let files;
  try {
    files = await readdir(rawDataDir);
  } catch (err) {
    console.error(`❌ raw-data 디렉토리 스캔 실패: ${rawDataDir}`, err);
    process.exit(1);
  }

  const regionFiles = files.filter(
    (file) => file.endsWith('.json') && file !== '_ev-models.json'
  );

  console.log(`📂 지역별 보조금 파일 스캔 성공: ${regionFiles.length}개 파일 발견`);

  const regions = [];
  let subsidyIdSeq = 1;

  for (const file of regionFiles) {
    const filePath = path.join(rawDataDir, file);
    try {
      const raw = await readFile(filePath, 'utf8');
      const regionData = JSON.parse(raw);

      // 검증: 필수 필드
      if (!regionData.province || regionData.passenger_local_ratio === undefined) {
        console.error(`❌ 에러: ${file} 파일 필수 필드 누락 (province, passenger_local_ratio)`);
        process.exit(1);
      }

      const regionId = subsidyIdSeq++;
      const regionEntry = {
        id: regionId,
        fileName: file,
        province: regionData.province,
        city: regionData.city || null,
        passenger_local_ratio: regionData.passenger_local_ratio,
        passenger: regionData.passenger || [],
        freight: regionData.freight || [],
        bus: regionData.bus || [],
      };

      // 검증: ID 일관성
      for (const item of [...(regionEntry.passenger || []), ...regionEntry.freight, ...regionEntry.bus]) {
        if (!evModelIds.has(item.ev_model_id)) {
          console.error(
            `❌ 에러: ${file} 파일에 정의된 ev_model_id(${item.ev_model_id})가 _ev-models.json 마스터에 존재하지 않습니다.`
          );
          process.exit(1);
        }
        
        // 차종 종류 매칭 검사 (승용/화물/승합 구분)
        const matchedModel = evModelMap.get(item.ev_model_id);
        const isFreightItem = regionEntry.freight.includes(item);
        const isBusItem = regionEntry.bus.includes(item);
        
        if (isFreightItem && matchedModel.vehicle_category !== 'freight') {
          console.error(
            `❌ 에러: ${file} 의 ev_model_id ${item.ev_model_id} 는 freight로 매핑되어 있으나 마스터상 카테고리는 ${matchedModel.vehicle_category} 입니다.`
          );
          process.exit(1);
        }
        if (isBusItem && matchedModel.vehicle_category !== 'bus') {
          console.error(
            `❌ 에러: ${file} 의 ev_model_id ${item.ev_model_id} 는 bus로 매핑되어 있으나 마스터상 카테고리는 ${matchedModel.vehicle_category} 입니다.`
          );
          process.exit(1);
        }
        if (!isFreightItem && !isBusItem && matchedModel.vehicle_category !== 'passenger') {
          console.error(
            `❌ 에러: ${file} 의 ev_model_id ${item.ev_model_id} 는 passenger로 매핑되어 있으나 마스터상 카테고리는 ${matchedModel.vehicle_category} 입니다.`
          );
          process.exit(1);
        }
      }

      regions.push(regionEntry);
    } catch (err) {
      console.error(`❌ 지역 파일 파싱 에러: ${file}`, err);
      process.exit(1);
    }
  }

  console.log(`✅ 지역 데이터 검증 완료 (${regions.length}개 지역)`);

  // 4. SQL 조립
  const sqlLines = [
    '-- =========================================================================',
    '-- POKit 자동 생성 시드 마이그레이션 (0002_seed.sql)',
    `-- 생성일: ${new Date().toISOString()}`,
    '-- =========================================================================',
    '',
    'BEGIN;',
    '',
    '-- 기존 데이터 초기화',
    'TRUNCATE public.ev_compatible_chargers CASCADE;',
    'TRUNCATE public.local_vehicle_subsidies CASCADE;',
    'TRUNCATE public.local_subsidies CASCADE;',
    'TRUNCATE public.ev_models CASCADE;',
    'TRUNCATE public.ice_models CASCADE;',
    '',
  ];

  // 4-1. ice_models 적재
  sqlLines.push('-- 1. 내연기관 차량 스펙 적재');
  sqlLines.push('INSERT INTO public.ice_models (id, brand, model_name, fuel_type, fuel_efficiency_km_l, displacement_cc, base_price) VALUES');
  const iceValues = ice_models.map((m) => {
    const basePriceWon = m.base_price_manwon * 10000;
    return `(${m.id}, '${m.brand}', '${m.model_name}', '${m.fuel_type}', ${m.fuel_efficiency_km_l.toFixed(2)}, ${m.displacement_cc}, ${basePriceWon})`;
  });
  sqlLines.push(iceValues.join(',\n') + ';');
  sqlLines.push('');

  // 4-2. ev_models 적재
  sqlLines.push('-- 2. 전기차 차량 스펙 및 국고보조금 적재');
  sqlLines.push('INSERT INTO public.ev_models (id, brand, model_name, vehicle_category, battery_kwh, range_km, efficiency_wh_per_km, base_price, national_subsidy) VALUES');
  const evValues = ev_models.map((m) => {
    const battery = m.battery_kwh !== null ? m.battery_kwh.toFixed(2) : 'NULL';
    const range = m.range_km !== null ? m.range_km : 'NULL';
    const efficiency = m.efficiency_wh_per_km !== null ? m.efficiency_wh_per_km.toFixed(1) : 'NULL';
    const basePriceWon = m.base_price_manwon !== null ? m.base_price_manwon * 10000 : 'NULL';
    const nationalSubsidyWon = m.national_subsidy_manwon * 10000;

    return `(${m.id}, '${m.brand}', '${m.model_name}', '${m.vehicle_category}', ${battery}, ${range}, ${efficiency}, ${basePriceWon}, ${nationalSubsidyWon})`;
  });
  sqlLines.push(evValues.join(',\n') + ';');
  sqlLines.push('');

  // 4-3. local_subsidies 적재
  sqlLines.push('-- 3. 지자체별 승용 지방비 비례계수 적재');
  sqlLines.push('INSERT INTO public.local_subsidies (id, province, city, passenger_local_ratio) VALUES');
  const localValues = regions.map((r) => {
    const cityVal = r.city !== null ? `'${r.city}'` : 'NULL';
    return `(${r.id}, '${r.province}', ${cityVal}, ${r.passenger_local_ratio.toFixed(3)})`;
  });
  sqlLines.push(localValues.join(',\n') + ';');
  sqlLines.push('');

  // 4-4. local_vehicle_subsidies 적재
  sqlLines.push('-- 4. 화물·승합 및 예외 승용 개별 지방비 매핑 적재');
  const localVehicleSubsidies = [];
  for (const r of regions) {
    const allSpecifics = [...(r.passenger || []), ...r.freight, ...r.bus];
    for (const item of allSpecifics) {
      const amountWon = item.local_manwon * 10000;
      localVehicleSubsidies.push(`(${r.id}, ${item.ev_model_id}, ${amountWon})`);
    }
  }

  if (localVehicleSubsidies.length > 0) {
    sqlLines.push('INSERT INTO public.local_vehicle_subsidies (local_subsidy_id, ev_model_id, local_amount) VALUES');
    sqlLines.push(localVehicleSubsidies.join(',\n') + ';');
  } else {
    sqlLines.push('-- 개별 지방비 데이터 없음');
  }
  sqlLines.push('');

  sqlLines.push('COMMIT;');

  // SQL 파일 작성
  try {
    await writeFile(targetSqlPath, sqlLines.join('\n'), 'utf8');
    console.log(`✅ SQL 생성 성공! 저장 경로: ${targetSqlPath}`);
  } catch (err) {
    console.error('❌ SQL 파일 쓰기 실패', err);
    process.exit(1);
  }
}

buildSeed();
