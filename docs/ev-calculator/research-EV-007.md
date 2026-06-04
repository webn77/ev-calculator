# EV-007 연구 보고서: TCO 비교 산출 공식, 손익분기점 계산 및 대시보드 시각화 방안

본 문서는 내연기관차(ICE)와 전기차(EV)의 **총 소유 비용(TCO, Total Cost of Ownership)** 및 **손익분기점(BEP, Break-Even Point)**을 정확하게 연산하고, 이를 클라이언트 대시보드에 **Chart.js** 및 **SVG**로 시각화하기 위해 연구된 수식과 설계 가이드라인을 제공합니다.

---

## 1. 개요 및 비즈니스 요구사항

**이슈 EV-007**은 사용자가 입력한 현재 차량 정보와 희망 전기차 사양을 기반으로 다음을 산출하고 제시하는 것을 목표로 합니다.
1. **월 총비용 비교**: 현재 내연기관차의 월간 고정/변동 비용과 전기차의 예상 월간 고정/변동 비용 비교.
2. **손익분기점(BEP) 도달 시점**: 내연기관차 처분 금액을 감안한 전기차 실구매 프리미엄(전환 순비용)을 월간 유지비 절감액으로 회수하는 데 걸리는 시간(N년 M개월).
3. **누적 비용 시각화**: 시간이 흐름에 따라 역전되는 두 차종의 누적 지출 금액 그래프화 및 교차점 강조.

---

## 2. TCO (총 소유 비용) 비교 산출 공식

정밀한 TCO 계산을 위해 고정 비용(구매비, 세금, 보험 등)과 변동 비용(연료비, 충전비, 연식별 정비비 등)을 월 단위로 표준화하여 합산합니다.

### 2.1 내연기관 차량 (ICE) 월 총비용 공식

$$ICE\ \text{월 총비용} = \text{월 연료비} + \text{월 정비/소모품비} + \text{월 보험료} + \frac{\text{연간 자동차세}}{12}$$

1. **월 연료비 (Fuel Cost)**
   $$\text{월 연료비 (원)} = \left( \frac{\text{월 주행거리 (km)}}{\text{복합연비 (km/L)}} \right) \times \text{연료 단가 (원/L)}$$
   * *연료 단가*: 오피넷(Opinet) 전국 평균가 또는 사용자 직접 입력값 적용.

2. **연간 자동차세 (Vehicle Tax)**
   자동차세법 기준 배기량(cc)당 세율에 교육세(30%)를 가산합니다.
   * 영업용이 아닌 승용차 기준 cc당 세율:
     * 1,000cc 이하: cc당 80원
     * 1,600cc 이하: cc당 140원
     * 1,600cc 초과: cc당 200원
   $$\text{연간 자동차세 (원)} = (\text{배기량 (cc)} \times \text{cc당 세율}) \times 1.3$$
   * 예) 1,998cc 중형 세단: $(1,998 \times 200) \times 1.3 = 519,480$원 (월 약 43,290원)

---

### 2.2 전기 차량 (EV) 월 총비용 공식

$$EV\ \text{월 총비용} = \text{월 충전비} + \text{월 정비비} + \text{월 보험료} + \frac{\text{연간 자동차세}}{12}$$

1. **월 충전비 (Charging Cost)**
   충전 환경(완속/급속) 비율을 반영한 가중평균 단가를 사용합니다.
   $$\text{적용 kWh 단가 (원/kWh)} = (\text{완속 비율} \times \text{완속 단가}) + (\text{급속 비율} \times \text{급속 단가})$$
   $$\text{월 충전비 (원)} = \left( \frac{\text{월 주행거리 (km)}}{\text{복합전비 (km/kWh)}} \right) \times \text{적용 kWh 단가 (원/kWh)}$$
   * *전비*: 환경부 인증 복합전비 사용. (wh/km 단위로 저장된 경우 $1000 \div \text{wh/km}$로 변환)
   * *충전 단가*: 한국전력공사 및 충전사업자 고시 단가 기준 (예: 완속 평균 200~240원, 급속 평균 320~380원).

2. **연간 자동차세 (Vehicle Tax)**
   전기차는 크기나 출력에 관계없이 지방세법 제127조에 따라 **일괄 정액 세율**이 적용됩니다.
   $$\text{연간 자동차세 (원)} = 100,000\text{원} \times 1.3 (\text{지방교육세 30\% 포함}) = 130,000\text{원 (월 10,833원 고정)}$$

---

## 3. 손익분기점 (Break-Even Point) 산출 공식

전기차는 초기 구매 비용이 비싸지만 유지비가 저렴하므로, 초기 비용 프리미엄을 월 절감액으로 나누어 BEP를 계산합니다.

### 3.1 변수 정의

* **EV 실구매가 ($P_{ev}$)**:
  $$P_{ev} = \text{출고가} - \text{국고보조금} - \text{지자체보조금} - \text{전환지원금} - \text{취득세 감면액}$$
  * *취득세 감면*: 전기차 취득세는 세액의 최대 140만 원까지 감면됩니다. (취득세 = 차량 가격의 7% 일 때, $\min(\text{취득세}, 1400000)$ 만큼 차감)
  * *전환지원금*: 3년 이상 된 기존 내연기관차 폐차/처분 시 지급되는 추가 보조금 (2026년 기준 최대 국비 100만 원 + 지방비 30만 원 = 130만 원 적용 여부 확인).
* **ICE 처분가 ($S_{ice}$)**: 사용자가 현재 타던 차를 중고차 시장에 매각하여 회수할 수 있는 예상 금액.
* **전환 순비용 ($C_{net}$, Net Conversion Cost)**: 전기차로 바꾸기 위해 실제로 추가 투입되는 순 초기 자금.
  $$C_{net} = P_{ev} - S_{ice}$$
* **월 절감액 ($S_{monthly}$, Monthly Cost Savings)**:
  $$S_{monthly} = \text{ICE 월 총비용} - \text{EV 월 총비용}$$

### 3.2 손익분기점 계산 및 예외 처리

$$\text{손익분기점 (개월)} = \frac{C_{net}}{S_{monthly}} = \frac{P_{ev} - S_{ice}}{\text{ICE 월 총비용} - \text{EV 월 총비용}}$$

#### [예외 처리 로직 (Edge Cases)]
1. **$S_{monthly} \le 0$ (유지비 절감이 없거나 EV가 오히려 유지비가 높은 경우)**:
   * 전기차의 보험료 폭증, 주행거리가 매우 짧음, 혹은 급속 충전 100% 사용 등의 조건으로 인해 월 유지비가 내연기관과 같거나 높다면 **"손익분기점 도달 불가 (도달할 수 없음)"**로 예외 표시합니다.
2. **$C_{net} \le 0$ (기존 차량 처분가로 전기차 실구매가를 완전히 상쇄하는 경우)**:
   * 중고차 매각 가격($S_{ice}$)이 신상 전기차 실구매가($P_{ev}$)보다 크거나 같은 경우, 추가 비용이 발생하지 않으므로 **"즉시 손익분기 달성 (0개월)"**로 표시합니다.

#### [포맷팅 함수 (JavaScript)]
```javascript
function formatBreakEvenPoint(netCost, monthlySavings) {
  if (monthlySavings <= 0) {
    return { success: false, message: "손익분기점 없음 (유지비 절감액 부족)" };
  }
  if (netCost <= 0) {
    return { success: true, message: "즉시 회수 가능", years: 0, months: 0 };
  }
  
  const totalMonths = netCost / monthlySavings;
  const years = Math.floor(totalMonths / 12);
  const months = Math.round(totalMonths % 12);
  
  // 반올림 결과로 12개월이 되는 경우 연도로 이월
  let finalYears = years;
  let finalMonths = months;
  if (finalMonths === 12) {
    finalYears += 1;
    finalMonths = 0;
  }
  
  let resultText = "";
  if (finalYears > 0) resultText += `${finalYears}년 `;
  if (finalMonths > 0 || finalYears === 0) resultText += `${finalMonths}개월`;
  
  return {
    success: true,
    message: resultText,
    years: finalYears,
    months: finalMonths,
    exactMonths: totalMonths
  };
}
```

---

## 4. Chart.js 시각화 및 교차점 강조 구현

차트에 그리는 비용 데이터의 성격에 따라 두 가지 축 설계 모델을 적용할 수 있습니다.

### 4.1 누적 비용 시각화 모델 선택

* **기법 A: 상대적 비용 비교 (기회 비용 모델) - 추천**
  * **ICE 시작점 ($t=0$)**: 기존 차량의 `처분가 ($S_{ice}$)`를 초기 기회비용으로 설정하고 그래프를 시작합니다.
  * **EV 시작점 ($t=0$)**: `EV 실구매가 ($P_{ev}$)`를 초기 비용으로 설정합니다.
  * *이유*: 이 방식은 사용자가 전기차를 사지 않고 기존 차를 계속 탔을 때 기회비용으로 잃어버리는 차량 가치($S_{ice}$)와 전기차 취득 비용을 온전히 동일 선상에서 보여주므로, 누적비용 역전 현상이 직관적으로 관찰됩니다.
  
* **기법 B: 순수 증분 비교 (순 비용 모델)**
  * **ICE 시작점 ($t=0$)**: `0`원
  * **EV 시작점 ($t=0$)**: `전환 순비용 ($P_{ev} - S_{ice}$)`
  * *이유*: ICE의 초기 비용을 강제로 0으로 잡고, EV의 스타트 라인을 두 차량의 차액만큼 들어 올리는 모델입니다. 계산과 교차점은 동일하게 구현되지만 Y축 금액이 0원부터 시작해 더 깔끔해 보일 수 있습니다.

---

### 4.2 Chart.js 구현 코드 (v4 기준)

Chart.js에서 교차점(BEP)을 확실하게 렌더링하기 위해 다음 3가지 방법의 구현 예제를 제시합니다.

#### 방법 1: 추가 Scatter 데이터셋 등록 (외부 플러그인 없음, 고성능)
별도의 플러그인을 임포트하지 않고, 교차점의 $(x, y)$ 값을 별도의 데이터셋 포인트(1개)로 정의하여 차트 위에 큰 점으로 올려주는 기법입니다.

```javascript
import Chart from 'chart.js/auto';

function renderTcoChart(ctx, iceMonthly, evMonthly, netCost, resaleValue, evPurchasePrice) {
  // 10개년(120개월) 누적 비용 데이터 생성
  const years = 10;
  const labels = Array.from({ length: years * 12 + 1 }, (_, i) => `${Math.floor(i / 12)}년 ${i % 12}개월`);
  
  // 기법 A 모델 기준 누적 데이터 생성
  const iceData = [];
  const evData = [];
  
  for (let m = 0; m <= years * 12; m++) {
    iceData.push(resaleValue + (iceMonthly * m)); // 처분가에서 시작
    evData.push(evPurchasePrice + (evMonthly * m)); // 실구매가에서 시작
  }

  // 정확한 교차점 계산
  const monthlySavings = iceMonthly - evMonthly;
  const bPoint = formatBreakEvenPoint(netCost, monthlySavings);
  
  let intersectionDataset = [];
  if (bPoint.success && bPoint.exactMonths <= years * 12) {
    const intersectMonths = bPoint.exactMonths;
    const intersectY = resaleValue + (iceMonthly * intersectMonths);
    intersectionDataset = [{
      x: intersectMonths,
      y: intersectY
    }];
  }

  // X축 레이블 인덱스를 숫자로 매핑하기 위한 X축 단위 설정
  const chartData = {
    labels: Array.from({ length: years * 12 + 1 }, (_, i) => i), // 0 ~ 120 숫자로 매핑
    datasets: [
      {
        label: '내연기관차(기존유지)',
        data: iceData,
        borderColor: '#94a3b8',
        backgroundColor: 'rgba(148, 163, 184, 0.1)',
        borderWidth: 2,
        pointRadius: 0,
        fill: false,
        tension: 0.1
      },
      {
        label: '전기차(전환)',
        data: evData,
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderWidth: 3,
        pointRadius: 0,
        fill: false,
        tension: 0.1
      }
    ]
  };

  // 교차점이 존재하고 유효한 경우 데이터셋에 단독 포인트 추가
  if (intersectionDataset.length > 0) {
    chartData.datasets.push({
      label: '손익분기점',
      data: intersectionDataset,
      type: 'scatter',
      showLine: false,
      pointBackgroundColor: '#ef4444',
      pointBorderColor: '#ffffff',
      pointBorderWidth: 2,
      pointRadius: 8,
      pointHoverRadius: 10,
      zIndex: 10
    });
  }

  return new Chart(ctx, {
    type: 'line',
    data: chartData,
    options: {
      responsive: true,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      scales: {
        x: {
          type: 'linear', // 선형 축으로 설정하여 정확한 소수점 위치 플로팅 가능
          min: 0,
          max: years * 12,
          ticks: {
            stepSize: 12, // 1년(12개월) 단위로 틱 표시
            callback: function(value) {
              return `${value / 12}년`;
            }
          },
          grid: {
            drawOnChartArea: true
          }
        },
        y: {
          ticks: {
            callback: function(value) {
              return `${(value / 10000).toLocaleString()}만원`;
            }
          }
        }
      },
      plugins: {
        tooltip: {
          callbacks: {
            title: function(context) {
              const months = Math.round(context[0].raw.x || context[0].parsed.x);
              return `${Math.floor(months / 12)}년 ${months % 12}개월 차`;
            },
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) label += ': ';
              const yVal = context.raw.y || context.parsed.y;
              label += `${Math.round(yVal / 10000).toLocaleString()}만원`;
              return label;
            }
          }
        }
      }
    }
  });
}
```

---

#### 방법 2: Custom Plugin 드로잉 (`afterDraw` 활용)
HTML5 Canvas Context에 직접 선과 텍스트를 그리는 기법으로, 플러그인 종속성 없이 정교한 라벨과 점선 그리드를 추가할 수 있습니다.

```javascript
const breakEvenGuidePlugin = (intersectMonths, intersectY) => ({
  id: 'breakEvenGuide',
  afterDraw: (chart) => {
    if (intersectMonths === undefined || intersectMonths === null) return;
    
    const { ctx, scales: { x, y } } = chart;
    const xPixel = x.getPixelForValue(intersectMonths);
    const yPixel = y.getPixelForValue(intersectY);
    
    if (isNaN(xPixel) || isNaN(yPixel)) return;
    
    ctx.save();
    
    // 1. 가로/세로 점선 가이드라인 드로잉
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    
    // 세로선 (BEP -> X축)
    ctx.beginPath();
    ctx.moveTo(xPixel, yPixel);
    ctx.lineTo(xPixel, y.bottom);
    ctx.stroke();
    
    // 가로선 (BEP -> Y축)
    ctx.beginPath();
    ctx.moveTo(xPixel, yPixel);
    ctx.lineTo(x.left, yPixel);
    ctx.stroke();
    
    // 2. 텍스트 라벨 출력
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    
    const years = Math.floor(intersectMonths / 12);
    const remainingMonths = Math.round(intersectMonths % 12);
    const timeText = `${years > 0 ? `${years}년 ` : ''}${remainingMonths}개월`;
    
    ctx.fillText(` 손익분기점 (${timeText})`, xPixel + 8, yPixel - 8);
    
    // 3. 교차점 하이라이트 서클
    ctx.beginPath();
    ctx.arc(xPixel, yPixel, 6, 0, 2 * Math.PI);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    
    ctx.restore();
  }
});
```

---

#### 방법 3: `chartjs-plugin-annotation` 선언 방식
가장 깔끔하고 모던한 구성주의 방식입니다. 해당 플러그인이 사전에 프로젝트에 설치 및 등록되어 있어야 작동합니다.

```javascript
// Chart.js 컴포넌트 옵션 설정 내
const chartOptions = {
  plugins: {
    annotation: {
      annotations: {
        bepPoint: {
          type: 'point',
          xValue: intersectMonths,
          yValue: intersectY,
          backgroundColor: '#ef4444',
          borderColor: '#ffffff',
          borderWidth: 2,
          radius: 8,
          label: {
            content: '손익분기점',
            enabled: true,
            position: 'top'
          }
        },
        bepLineX: {
          type: 'line',
          scaleID: 'x',
          value: intersectMonths,
          borderColor: 'rgba(239, 68, 68, 0.5)',
          borderWidth: 1,
          borderDash: [4, 4]
        }
      }
    }
  }
};
```

---

## 5. SVG 기반 대시보드 그래픽 렌더링

번들 크기 최적화 및 완벽한 CSS 제어를 위해 Chart.js 라이브러리 없이 순수 HTML/SVG 조합으로 작성하는 대시보드 차트 모델입니다. 리액티브 데이터 변경에 고속 대응이 가능합니다.

### 5.1 SVG 차트 컴포넌트 설계 (Svelte 프로토타입)

Svelte 또는 React의 템플릿 문법을 사용해 ViewBox 내부의 선과 텍스트를 실시간 바인딩 처리합니다.

```html
<!-- Svelte Component: EvTcoSvgChart.svelte -->
<script>
  export let iceMonthly = 150000;      // ICE 월 총비용 (원)
  export let evMonthly = 50000;        // EV 월 총비용 (원)
  export let resaleValue = 15000000;   // 기존 차량 처분 가격 (원)
  export let evPurchasePrice = 45000000; // EV 실구매가 (원)
  export let years = 10;               // 표기 연도

  const totalMonths = years * 12;
  
  // 1. 좌표 변환 상수를 위한 크기 설정
  const width = 600;
  const height = 300;
  const padding = { top: 30, right: 30, bottom: 40, left: 70 };

  // 2. 값 계산식
  $: monthlySavings = iceMonthly - evMonthly;
  $: netCost = evPurchasePrice - resaleValue;
  $: bep = formatBreakEvenPoint(netCost, monthlySavings);
  
  $: maxVal = Math.max(
    resaleValue + iceMonthly * totalMonths,
    evPurchasePrice + evMonthly * totalMonths
  ) * 1.1; // 상단 10% 여유공간
  
  $: minVal = Math.min(resaleValue, evPurchasePrice) * 0.9;

  // 3. 좌표 변환 Helper 함수
  function getX(month) {
    const scale = (width - padding.left - padding.right) / totalMonths;
    return padding.left + month * scale;
  }
  
  function getY(value) {
    const scale = (height - padding.top - padding.bottom) / (maxVal - minVal);
    return height - padding.bottom - (value - minVal) * scale;
  }

  // 4. 경로 데이터 생성
  $: icePath = Array.from({ length: totalMonths + 1 }, (_, m) => {
    const x = getX(m);
    const y = getY(resaleValue + iceMonthly * m);
    return `${m === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');

  $: evPath = Array.from({ length: totalMonths + 1 }, (_, m) => {
    const x = getX(m);
    const y = getY(evPurchasePrice + evMonthly * m);
    return `${m === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');

  // 5. 손익분기점 포맷팅
  function formatBreakEvenPoint(netCost, monthlySavings) {
    if (monthlySavings <= 0) return { show: false };
    if (netCost <= 0) return { show: true, months: 0, text: "즉시 이득" };
    const exactMonths = netCost / monthlySavings;
    const y = Math.floor(exactMonths / 12);
    const m = Math.round(exactMonths % 12);
    return {
      show: exactMonths <= totalMonths,
      months: exactMonths,
      text: `${y > 0 ? `${y}년 ` : ''}${m}개월`
    };
  }
</script>

<div class="chart-container">
  <svg viewBox="0 0 {width} {height}" class="tco-svg-chart">
    <!-- 그리드 격자 및 축 축선 -->
    <g class="grid">
      <!-- X축 메인 라인 -->
      <line x1={padding.left} y1={height - padding.bottom} x2={width - padding.right} y2={height - padding.bottom} stroke="#e2e8f0" stroke-width="1.5" />
      <!-- Y축 메인 라인 -->
      <line x1={padding.left} y1={padding.top} x2={padding.left} y2={height - padding.bottom} stroke="#e2e8f0" stroke-width="1.5" />
      
      <!-- 2년 주기 수직 그리드선 -->
      {#each Array.from({ length: years / 2 + 1 }) as _, idx}
        {@const yr = idx * 2}
        {@const xVal = getX(yr * 12)}
        <line x1={xVal} y1={padding.top} x2={xVal} y2={height - padding.bottom} stroke="#f1f5f9" stroke-width="1" />
        <text x={xVal} y={height - padding.bottom + 20} class="axis-text x-tick">{yr}년</text>
      {/each}

      <!-- Y축 눈금선 (4분할) -->
      {#each Array.from({ length: 5 }) as _, idx}
        {@const targetVal = minVal + ((maxVal - minVal) / 4) * idx}
        {@const yVal = getY(targetVal)}
        <line x1={padding.left} y1={yVal} x2={width - padding.right} y2={yVal} stroke="#f1f5f9" stroke-width="1" />
        <text x={padding.left - 10} y={yVal + 4} class="axis-text y-tick">
          {Math.round(targetVal / 10000).toLocaleString()}만
        </text>
      {/each}
    </g>

    <!-- 차트 데이터 곡선 -->
    <!-- ICE (내연기관차) 누적 곡선 -->
    <path d={icePath} fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" />
    
    <!-- EV (전기차) 누적 곡선 -->
    <path d={evPath} fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" />

    <!-- 손익분기점 교차선 및 포인트 -->
    {#if bep.show}
      {@const intersectX = getX(bep.months)}
      {@const intersectY = getY(resaleValue + iceMonthly * bep.months)}
      
      <!-- 점선 가이드라인 -->
      <line x1={intersectX} y1={intersectY} x2={intersectX} y2={height - padding.bottom} stroke="#ef4444" stroke-width="1" stroke-dasharray="3,3" />
      <line x1={padding.left} y1={intersectY} x2={intersectX} y2={intersectY} stroke="#ef4444" stroke-width="1" stroke-dasharray="3,3" />

      <!-- 강조 포인트 서클 -->
      <circle cx={intersectX} cy={intersectY} r="6" class="bep-dot" />
      
      <!-- 라벨 툴팁 배경 및 텍스트 -->
      <g class="bep-tooltip" transform="translate({intersectX}, {intersectY - 15})">
        <rect x="-45" y="-22" width="90" height="22" rx="4" fill="#ef4444" />
        <text x="0" y="-7" class="bep-tooltip-text">분기: {bep.text}</text>
      </g>
    {/if}
  </svg>
</div>

<style>
  .chart-container {
    width: 100%;
    max-width: 700px;
    background: #ffffff;
    padding: 16px;
    border-radius: 12px;
    box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05), 0 2px 4px -2px rgb(0 0 0 / 0.05);
  }
  .tco-svg-chart {
    font-family: system-ui, -apple-system, sans-serif;
  }
  .axis-text {
    font-size: 10px;
    fill: #64748b;
  }
  .x-tick {
    text-anchor: middle;
  }
  .y-tick {
    text-anchor: end;
  }
  .bep-dot {
    fill: #ef4444;
    stroke: #ffffff;
    stroke-width: 2px;
    cursor: pointer;
    transition: r 0.2s ease;
  }
  .bep-dot:hover {
    r: 8px;
  }
  .bep-tooltip-text {
    font-size: 10px;
    fill: #ffffff;
    font-weight: bold;
    text-anchor: middle;
  }
</style>
```

---

## 6. 프론트엔드 연동 및 최적화 고려사항

1. **지연 로딩(Lazy Loading) 및 코드 스플리팅**:
   * Chart.js는 번들 용량이 다소 무거운 편이므로, 대시보드 컴포넌트가 마운트될 때 `import('chart.js')` 동적 임포트 방식을 활용해 초기 로딩 속도(FCP) 저하를 방지합니다.
2. **반응형 캔버스 크기 제어**:
   * Chart.js 옵션 내 `responsive: true`와 `maintainAspectRatio: false`를 활성화하고, 차트가 그려질 컨테이너의 CSS 높이를 미디어 쿼리(`@media`)를 이용해 스마트폰(예: `h-64`)과 데스크톱(예: `h-96`) 단위로 명시해 주어야 레이아웃 깨짐 현상이 발생하지 않습니다.
3. **고해상도 디스플레이 처리**:
   * Canvas에 직접 그림을 그릴 경우 Retina 디스플레이 등 픽셀 밀도(DPR)가 높은 기기에서 글씨와 격자가 흐려질 수 있습니다. Chart.js는 자동으로 DPR을 제어하나, 커스텀 플러그인에서 드로잉할 때는 `ctx.scale(window.devicePixelRatio, window.devicePixelRatio)` 처리가 내부 엔진과 조화되는지 사전에 검토해야 합니다.
