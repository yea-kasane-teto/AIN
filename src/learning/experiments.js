const missions = {
  'base/experiment': {
    task: '다른 값은 그대로 두고 학습률 0.05에서 시작해요. 학습률을 올리기 전에 손실이 처음보다 커질지 예상한 뒤, 0.30에서 두 결과를 비교해 보세요.',
    why: '큰 이동은 최솟값을 지나칠 수 있어요. 이 실험은 데이터 한 점과 가중치 하나만 계산해요. 실제 모델은 여러 데이터와 파라미터를 함께 다뤄요.',
    outputs: { '변경 전 손실': 'beforeLoss', '변경 후 손실': 'afterLoss', '변경 후 예측': 'afterPrediction' },
  },
  'math/vectors': {
    task: '처음에는 벡터 a만 바꿔요. a = (3, 2)를 (6, 4)로 두 배 늘리면 방향은 그대로예요. 내적과 코사인 유사도 중 어떤 값이 변할지 예상해 보세요.',
    why: '내적은 9에서 18로 두 배가 되고 코사인 유사도는 그대로예요. 추천 모델의 실제 벡터는 차원이 더 많으며, 유사도가 의미 있으려면 표현 자체가 유용해야 해요.',
    outputs: { 내적: 'dotResult', '코사인 유사도': 'directionResult' },
  },
  'math/calculus': {
    task: '기본 시작점에서 한 번 이동한 결과를 기준으로 남겨요. 시작 위치만 0.5로 바꿔 한 번 이동하면 어느 방향으로 움직일지 비교해 보세요.',
    why: '최솟값의 왼쪽과 오른쪽에서는 기울기 부호가 달라요. 이 예시는 최솟값이 하나인 이차함수예요. 실제 모델은 파라미터가 많고 손실 곡면도 복잡해요.',
    outputs: { '현재 위치': 'weightValue', '현재 함수값': 'descentLoss' },
  },
  'ml/patterns': {
    task: '예제 데이터로 학습하고 5시간 예측을 기준으로 저장해요. 예측 시간은 그대로 두고 (6시간, 20점)을 한 점 추가하면 직선과 예측이 어느 쪽으로 바뀔지 예상해 보세요. 다시 학습해 비교해요.',
    why: '평균 제곱오차는 큰 오차에 큰 벌점을 주므로 한 점이 직선에 영향을 줄 수 있어요. 공부 시간과 실제 점수의 인과관계나 범위 밖 점수를 이 직선 하나로 판단하기는 어려워요.',
    outputs: { '학습 데이터': 'count', '예측 직선': 'fitFormula', 예측값: 'prediction' },
    reset: 'example',
  },
  'ml/training': {
    task: '같은 데이터를 유지한 채 반복 횟수만 늘려 보세요. 시작 상태를 기준으로 저장하고 학습을 시작한 뒤 일시정지해 MSE와 직선을 비교해요.',
    why: '두 그래프는 같은 학습 데이터와 현재 파라미터를 사용해요. 훈련 손실 감소만으로 새 데이터에서 성능이 좋아졌는지 판단할 수는 없어요.',
    outputs: { '데이터와 범위': 'stepData', 반복: 'epoch', '가중치 w': 'weight', '편향 b': 'bias', 'MSE (점²)': 'loss' },
    reset: 'reset',
  },
  'dl/network': {
    task: '은닉층 수를 고정하고 층별 뉴런 수만 늘려 보세요. 은닉 뉴런 수와 가중치 연결 수가 같은 비율로 늘어날지 예상해요.',
    why: '완전연결층의 두 끝이 함께 넓어지면 연결이 더 빨리 늘어요. 실제 신경망은 모든 층이 완전연결이 아닐 수 있고, 편향도 파라미터로 포함해요.',
    outputs: { '은닉 뉴런': 'neuronCount', '가중치 연결': 'connectionCount' },
  },
  'dl/activation': {
    task: '입력 z를 −2로 정한 뒤 기준으로 저장해요. 입력은 그대로 두고 함수만 바꿔 출력과 기울기를 비교해 보세요.',
    why: 'ReLU의 음수 구간 기울기는 0이고, Sigmoid와 Tanh도 포화 구간에서 기울기가 작아져요. 실제 모델의 기울기 흐름에는 가중치와 여러 계산 경로도 관여해요.',
    outputs: { 출력: 'activationOutput', '현재 기울기': 'activationSlope' },
  },
  'dl/forward': {
    task: '함수와 특징 B는 고정하고 특징 A만 바꿔요. 각 층의 출력이 같은 비율로 변할지 먼저 예상해 보세요.',
    why: '층마다 가중치와 활성화가 달라 입력이 같게 증가해도 출력 변화가 일정하지 않아요. 이 파라미터들은 예시용이며 실제 데이터로 학습한 값이 아니에요.',
    outputs: { 예측값: 'forwardOutput' },
  },
  'dl/gradient-descent': {
    task: '같은 시작점에서 η = 0.2로 세 번 이동한 값을 기준으로 저장해요. 학습률만 2.2로 바꾼 뒤 다시 세 번 이동해 손실을 비교해요.',
    why: '이 함수에서는 한 번 이동할 때 최솟값까지 거리가 |1−η|배가 돼요. 실제 모델에서는 이런 일정한 비율이 성립하지 않아요.',
    outputs: { '현재 갱신 결과': 'descentReadout' },
    reset: 'descentReset',
  },
  'dl/backprop': {
    task: '입력과 목표를 고정하고 초기 상태를 기준으로 저장해요. 한 번만 업데이트한 뒤 손실과 첫 은닉 가중치의 변화량을 비교하세요.',
    why: '역전파가 기울기를 계산하고 정해 둔 학습률로 갱신해요. 실제 신경망은 배치 자료와 다양한 손실·최적화 방법을 사용해요.',
    outputs: { '갱신 전후 결과': 'backpropReadout', '계산 내역': 'backpropMessage' },
    reset: 'backpropReset',
  },
  'dl/stability': {
    task: 'Sigmoid와 층 수를 그대로 두고 입력 z만 0에서 3으로 바꿔요. 기울기가 몇 퍼센트 남을지 비교해 보세요.',
    why: '단일 경로에서 작은 미분을 여러 번 곱하면 기울기가 작아져요. 실제로는 가중치 행렬과 잔차 연결 등 여러 경로가 곱에 영향을 줘요.',
    outputs: { '남은 기울기 비율': 'gradientPercent' },
  },
  'dl/generalization': {
    task: '학습 모드에서 현재 마스크를 기준으로 저장하고 비율은 그대로 둔 채 추론 모드로 바꿔요. 활동 중인 뉴런 수와 출력 배율을 비교해 보세요.',
    why: '학습에서는 무작위 마스크와 보정 배율을 사용하고 추론에서는 모든 출력을 그대로 전달해요. 이 그림은 가중치 학습이나 검증 성능까지 계산하지 않아요.',
    outputs: { '활동 중인 뉴런': 'dropoutActive', '모드에 따른 출력 처리': 'dropoutExplanation' },
    reset: 'dropoutResample',
  },
  'models/convolution': {
    task: '세로선 그림은 그대로 두고 필터만 가로선 찾기로 바꿔요. 가장 큰 반응이 6보다 커질지 작아질지 먼저 예상해 보세요.',
    why: '가로선 필터에서는 세로선과 겹친 −1, 2, −1이 서로 상쇄되어 모든 칸이 0이 돼요. 이 필터는 사람이 정한 예시예요. 실제 CNN은 많은 필터의 값을 데이터로 학습해요.',
    outputs: { '선택한 칸의 값': 'convCell', '가장 큰 반응': 'convMax', '양수로 반응한 칸': 'convCount' },
  },
  'models/pooling': {
    task: '최대 풀링은 그대로 두고 세로선을 4열에서 5열로, 다시 6열로 옮겨요. 풀링 결과가 언제 달라질지 먼저 예상해 보세요.',
    why: '4열과 5열의 반응은 같은 2×2 구역에 들어가서 결과가 같아요. 6열에서는 다음 구역으로 넘어가 결과도 오른쪽으로 옮겨 가요. 실제 CNN은 여러 특징 맵에 풀링을 각각 적용하고, 풀링을 쓰지 않는 모델도 있어요.',
    outputs: { '특징 맵에서 반응한 열': 'poolColumn', '풀링 결과': 'poolResult' },
  },
  'models/recurrence': {
    task: '순환 가중치와 읽은 단어 수는 그대로 두고 문장만 바꿔요. 입력의 합은 똑같이 0인데 마지막 은닉 상태도 같을지 먼저 예상해 보세요.',
    why: '두 문장은 같은 값을 다른 순서로 읽어요. 앞에서 읽은 값은 0.8이 곱해지며 약해지고 마지막 단어의 영향이 크게 남아서, 은닉 상태의 부호가 반대가 돼요. 단어의 점수와 가중치는 사람이 정한 예시이고, 실제 RNN은 데이터로 학습해요.',
    outputs: { '현재 은닉 상태': 'rnnState', '읽은 입력의 합': 'rnnSum' },
  },
  'models/long-dependency': {
    task: '순환 가중치는 0.8로 두고 문장 길이만 10단계에서 20단계로 늘려요. 마지막 단계에 남은 영향도 절반이 될지 먼저 예상해 보세요.',
    why: '길이가 늘 때마다 0.8이 한 번씩 더 곱해져서 영향이 13.4%에서 1.44%로 줄어요. 순환 가중치가 숫자 하나이고 tanh의 기울기가 1이라고 가정한 계산이에요. 실제 RNN에서는 가중치 행렬과 단계별 은닉 상태에 따라 달라져요.',
    outputs: { '남은 영향': 'memoryInfluence', '단계가 지날수록': 'memoryState' },
  },
  'models/gates': {
    task: '입력 게이트와 출력 게이트는 그대로 두고 망각 게이트만 0.9에서 0으로 내려요. 새 기억이 0이 될지, 다른 값이 될지 먼저 예상해 보세요.',
    why: '이전 기억은 모두 지워지지만 입력 게이트를 지난 −0.30이 더해져서 새 기억은 0이 아니라 −0.30이에요. 앞 내용을 잊고 새 내용만 남긴 상태예요. 실제 LSTM은 게이트를 직접 정하지 않고 데이터로 학습한 가중치로 계산해요.',
    outputs: { '새 기억': 'lstmMemory', '은닉 상태': 'lstmHidden' },
  },
  'models/long-memory': {
    task: '문장 길이는 20단계로 두고 망각 게이트만 0.90에서 0.99로 높여요. 마지막 단계에 남은 첫 기억이 얼마나 늘어날지 먼저 예상해 보세요.',
    why: '같은 비율이 19번 곱해져서 0.09의 차이가 13.5%와 82.6%의 차이로 커져요. 모든 단계의 망각 게이트가 같다고 가정한 계산이에요. 실제 LSTM에서는 게이트가 단계마다 달라요.',
    outputs: { 'LSTM에 남은 첫 기억': 'keepMemory', 'RNN에 남은 첫 영향': 'keepRnn' },
  },
  'models/attention-weights': {
    task: '점수는 √4로 나눈 채로 두고 Query만 ‘무엇을 두었지?’에서 ‘어디에 두었지?’로 바꿔요. 가장 큰 가중치가 61%보다 커질지 작아질지 먼저 예상해 보세요.',
    why: '장소 성분이 있는 Key는 ‘식탁에’ 하나뿐이라 가중치가 71.1%로 더 몰려요. ‘무엇을’을 찾을 때는 ‘식탁에’에도 물건 성분이 1 있어서 ‘사과를’과 가중치를 나눠 가졌어요. 벡터는 사람이 정한 예시이고, 실제 모델은 Query, Key, Value를 만드는 가중치를 데이터로 학습해요.',
    outputs: { '가장 많이 참고한 단어': 'attentionTop', '그 단어의 가중치': 'attentionTopWeight' },
  },
  'models/self-attention': {
    task: '점수는 4로 두고 중요한 단어의 위치만 1번째에서 20번째로 옮겨요. 빈칸 바로 앞으로 가까워지면 어텐션 가중치도 커질지 먼저 예상해 보세요.',
    why: 'RNN에 남은 영향은 1.44%에서 100%로 커지지만 어텐션 가중치는 74.2%로 그대로예요. 점수에 거리가 들어가지 않기 때문이에요. 한 단어만 점수가 높다고 가정한 계산이고, 실제 모델에서는 단어마다 점수가 달라요. 위치 정보를 더하면 거리도 점수에 영향을 줄 수 있어요.',
    outputs: { '어텐션 가중치': 'distanceWeight', 'RNN에 남은 영향': 'distanceRnn' },
  },
  'models/position-info': {
    task: '표현과 색을 찾는 단어는 그대로 두고 위치 정보만 ‘더하지 않기’로 바꿔요. ‘사과와’가 빨강을 참고한 비율이 94.8%에서 얼마나 달라질지 먼저 예상해 보세요.',
    why: '빨강과 노랑의 비율이 44%로 같아져요. ‘빨간’과 ‘노란’은 둘 다 색이라서 자리를 모르면 점수가 같기 때문이에요. 표현을 바꿔도 결과가 똑같아서 어느 쪽이 사과의 색인지 알 수 없어요. 벡터는 사람이 정한 예시이고, 실제 모델은 무엇을 찾을지 데이터로 학습해요.',
    outputs: { '빨강을 참고한 비율': 'positionRed', '노랑을 참고한 비율': 'positionYellow' },
  },
  'models/causal-mask': {
    task: '읽은 단어는 3번째로 두고 뒤의 단어만 ‘가리기’로 바꿔요. 읽은 단어의 가중치 합이 39%로 남을지, 다른 값이 될지 먼저 예상해 보세요.',
    why: '‘먹었다’의 61%가 사라지고 남은 세 단어의 합이 100%가 돼요. 가중치를 구한 뒤에 지우는 것이 아니라 Softmax 전에 점수를 −∞로 바꾸기 때문이에요. 남은 단어끼리의 비율은 그대로예요. 점수는 사람이 정한 예시이고, 실제 모델은 여러 헤드와 층에서 각각 계산해요.',
    outputs: { '뒤의 단어를 참고한 비율': 'maskLater', '읽은 단어의 가중치 합': 'maskRead' },
  },
  'advanced/anomaly-score': {
    task: '새로 잰 온도 68도는 그대로 두고 평소 기록만 기계 B로 바꿔요. 이상 점수가 4에서 얼마나 달라질지 먼저 예상해 보세요.',
    why: '평균에서 떨어진 거리는 똑같이 8도인데 점수는 4에서 2로 줄어요. 기계 B의 온도는 평소에도 두 배로 크게 변하기 때문이에요. 기록은 사람이 만든 예시이고, 실제로는 훨씬 많은 기록에서 여러 값을 함께 살펴봐요.',
    outputs: { 표준편차: 'scoreDeviation', '이상 점수': 'scoreResult' },
  },
  'advanced/alert-threshold': {
    task: '경보 기준을 3에서 2로 낮춰요. 이상을 더 많이 찾으면 정확도도 함께 오를지 먼저 예상해 보세요.',
    why: '이상을 3개 더 찾아서 재현율은 60%에서 90%로 올라요. 하지만 정상 4개에도 경보가 울려서 정확도는 96%에서 95%로 조금 내려가요. 이상이 드물면 정확도는 대부분 정상 기록이 정하므로 재현율과 정밀도를 함께 봐야 해요. 기록은 사람이 만든 예시예요.',
    outputs: { 재현율: 'alertRecall', 정밀도: 'alertPrecision', 정확도: 'alertAccuracy' },
  },
};

export function mountExperiments(lesson) {
  for (const topic of lesson.topics) {
    const section = document.getElementById(topic.id);
    const mission = missions[lesson.areaId + '/' + topic.id];
    if (!section || !mission) continue;
    const details = section.querySelector('.dl-supplement');
    const lab = details?.querySelector('.dl-supplement-body') || section;
    const control = lab.querySelector('.experiment-card, .ml-lab, .ml-toolbar, .dl-lab, .dl-control-panel');
    const inputs = [...lab.querySelectorAll('input[type="number"], input[type="range"], select')];
    const defaults = inputs.map((input) => input.tagName === 'SELECT' ?
      ([...input.options].find((option) => option.defaultSelected) || input.options[0]).value : input.defaultValue);

    const read = () => {
      const conditions = inputs.map((input) => {
        const label = input.getAttribute('aria-label') || input.labels[0]?.textContent.trim() || '입력';
        const value = input.tagName === 'SELECT' ? input.selectedOptions[0]?.textContent : input.value;
        return [label, value];
      });
      const outputs = Object.entries(mission.outputs).map(([label, id]) => {
        const node = document.getElementById(id);
        return [label, node?.innerText?.trim() || node?.textContent.trim() || '—'];
      });
      return [...conditions, ...outputs];
    };

    const instruction = Object.assign(document.createElement('p'), {
      className: 'mission', textContent: mission.task,
    });
    if (control.matches('.experiment-card')) {
      const heading = control.querySelector('.card-heading');
      if (heading) heading.after(instruction);
      else control.prepend(instruction);
    } else {
      control.before(instruction);
    }
    lab.insertAdjacentHTML('beforeend', `
      <div class="experiment-comparison">
        <h3>조건과 결과 비교</h3>
        <div class="action-row">
          <button type="button" class="ain-button secondary" data-baseline>현재 상태를 기준으로 저장</button>
          <button type="button" class="ain-button secondary" data-compare>변경 결과 기록</button>
          <button type="button" class="ain-button secondary" data-reset>기본값으로 초기화</button>
        </div>
        <div class="comparison-values"><div><h4>기준</h4><dl data-before></dl></div><div><h4>변경 후</h4><dl data-after></dl></div></div>
        <p class="muted">${mission.why}</p>
        <p role="status" data-compare-status></p>
      </div>`);
    const panel = lab.querySelector('.experiment-comparison');
    const render = (list, values) => {
      list.replaceChildren(...values.map(([label, value]) => {
        const row = document.createElement('div');
        row.append(Object.assign(document.createElement('dt'), { textContent: label }),
          Object.assign(document.createElement('dd'), { textContent: value }));
        return row;
      }));
    };
    const status = panel.querySelector('[data-compare-status]');
    const baseline = panel.querySelector('[data-before]');
    const after = panel.querySelector('[data-after]');
    render(baseline, read());
    panel.querySelector('[data-baseline]').addEventListener('click', () => {
      render(baseline, read());
      after.replaceChildren();
      status.textContent = '현재 입력과 결과를 기준으로 기록했어요.';
    });
    panel.querySelector('[data-compare]').addEventListener('click', () => {
      render(after, read());
      status.textContent = '변경한 조건과 결과를 기준과 함께 표시했어요.';
    });
    panel.querySelector('[data-reset]').addEventListener('click', () => {
      inputs.forEach((input, index) => { input.value = defaults[index]; });
      inputs.forEach((input) => {
        input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
      });
      if (mission.reset) document.getElementById(mission.reset).click();
      render(baseline, read());
      after.replaceChildren();
      status.textContent = '기본 조건으로 돌아왔어요.';
    });
  }
}
