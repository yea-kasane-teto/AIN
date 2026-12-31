import { assignments } from './assignments.js';
import { summaries } from './summaries.js';

const topic = (id, title, description, keywords = '') => ({ id, title, description, keywords });

export const areas = [
  { id: 'base', title: 'AI 기초', file: 'base.html', description: '인공지능, 머신러닝, 딥러닝의 관계와 데이터로 배우는 과정을 살펴봐요.', prerequisite: '사칙연산으로 시작할 수 있어요.', outcome: 'AI와 머신러닝, 딥러닝을 구분하고 예측·손실·가중치 갱신을 설명할 수 있어요.' },
  { id: 'math', title: '필수 수학', file: 'math.html', description: '벡터, 행렬, 텐서, 미분, 확률로 모델의 계산을 읽어요.', prerequisite: '사칙연산과 좌표의 기본을 알면 도움이 돼요.', outcome: '데이터의 모양을 해석하고 내적, 변화율, 확률을 모델에 연결할 수 있어요.' },
  { id: 'ml', title: '머신러닝', file: 'machine-learning.html', description: '데이터로 선형회귀 모델을 만들고 학습 과정과 예측을 관찰해요.', prerequisite: '일차식과 기울기를 알면 도움이 돼요.', outcome: '예측 직선을 학습하고 새로운 데이터에서 예측이 어긋나는 이유를 설명할 수 있어요.' },
  { id: 'dl', title: '딥러닝', file: 'deep-learning.html', description: '신경망의 구성부터 순전파, 역전파, 최적화, 일반화까지 이어요.', prerequisite: '벡터·미분과 예측·손실 개념을 먼저 읽어 보세요.', outcome: '신경망의 학습 한 번을 설명하고 안정화와 일반화의 차이를 구분할 수 있어요.' },
  { id: 'models', title: '대표 모델', file: 'models.html', description: '문제에 따라 달라지는 신경망 구조를 다뤄요.', prerequisite: '벡터의 내적과 신경망의 층, 활성화 함수를 먼저 읽어 보세요.', outcome: 'CNN이 이미지의 특징을 찾는 과정, RNN·LSTM이 순서 있는 데이터를 기억하는 과정, 어텐션과 Transformer가 필요한 단어를 참고하는 과정을 설명할 수 있어요.' },
  { id: 'advanced', title: '심화 학습', file: 'advanced.html', description: '모델 평가와 학습 방법을 더 깊이 살펴봐요.', prerequisite: '평균과 분산을 먼저 읽어 보세요.', outcome: '이상 점수를 계산하고, 놓친 이상과 잘못 울린 경보를 비교해 경보의 기준을 정할 수 있어요.' },
];

export const lessons = [
  {
    id: 'base-01', areaId: 'base', title: 'AI의 큰 그림', minutes: 18,
    goal: '인공지능·머신러닝·딥러닝의 관계를 설명하고, 손실을 줄이는 가중치 갱신을 확인해요.',
    prerequisite: '기본적인 곱셈과 뺄셈으로 시작할 수 있어요.',
    topics: [
      topic('concepts', 'AI · ML · DL, 무엇이 다를까요?', '인공지능, 머신러닝, 딥러닝이 이루는 포함 관계', '인공지능 AI 머신러닝 ML 딥러닝 DL 지도학습'),
      topic('features', '특징을 찾는 방법이 달라요', '직접 특징을 설계하는 방법과 신경망의 표현 학습', '특징 공학 표현 학습'),
      topic('pipeline', 'AI는 데이터를 이렇게 배워요', '입력과 정답, 모델의 학습, 새 데이터 평가의 순서', '지도학습 학습 데이터 평가 데이터'),
      topic('experiment', '가중치를 한 번 업데이트해 봐요', '학습률에 따른 예측과 제곱 오차의 변화', '가중치 경사하강법 손실 학습률'),
    ],
  },
  {
    id: 'math-01', areaId: 'math', title: '벡터와 텐서로 표현하기', minutes: 14,
    goal: '벡터의 내적과 방향 유사도를 구분하고, 행렬의 입력과 출력 모양을 읽어요.',
    prerequisite: '곱셈, 덧셈과 좌표의 기본을 알면 도움이 돼요.',
    topics: [
      topic('vectors', '벡터는 방향과 크기를 함께 담아요', '벡터 성분의 곱으로 내적을 구하고 코사인 유사도와 비교해요.', '내적 방향 크기 정규화 코사인 유사도'),
      topic('tensors', '행렬과 텐서는 숫자를 변환하고 정리해요', '행과 열, 텐서의 축, 신경망 층의 가중치 행렬을 읽어요.', '행렬 텐서 차원 모양 matrix tensor'),
    ],
  },
  {
    id: 'math-02', areaId: 'math', title: '미분과 기울기로 이동하기', minutes: 12,
    goal: '현재 위치의 기울기 부호로 경사하강법의 이동 방향을 예상해요.',
    prerequisite: '포물선과 그래프의 축을 읽을 수 있으면 도움이 돼요.',
    topics: [topic('calculus', '미분은 오차를 줄일 방향을 알려줘요', '미분과 경사하강법으로 이차함수의 최솟값을 찾아가요.', '미분 편미분 도함수 기울기 gradient derivative 경사하강법 연쇄법칙')],
  },
  {
    id: 'math-03', areaId: 'math', title: '확률과 분산 읽기', minutes: 9,
    goal: '확률과 분산이 각각 가능성과 데이터의 퍼짐을 표현하는 방법을 설명해요.',
    prerequisite: '분수, 평균과 제곱을 알면 도움이 돼요.',
    topics: [topic('probability', '확률은 예측의 불확실성을 다뤄요', '분포, 평균, 분산으로 결과의 가능성과 데이터의 퍼짐을 읽어요.', '확률 분포 평균 분산 통계 불확실성')],
  },
  {
    id: 'ml-01', areaId: 'ml', title: '예측 직선과 손실 이해하기', minutes: 11,
    goal: '공부 시간으로 점수를 예측하는 일차식과 평균제곱오차를 계산해요.',
    prerequisite: '일차식과 평균을 알면 도움이 돼요.',
    topics: [
      topic('intro', '머신러닝이란?', '데이터에서 패턴을 찾아 새로운 결과를 예측하는 방법', '지도학습 훈련 데이터'),
      topic('principle', '예측하고, 비교하고, 조금씩 수정해요', '선형회귀의 가중치, 편향, 오차와 평균제곱오차', '선형 회귀 선형회귀 손실 MSE'),
    ],
  },
  {
    id: 'ml-02', areaId: 'ml', title: '내 데이터로 선형회귀 학습하기', minutes: 18,
    goal: '공부 시간과 점수로 직선을 학습하고, 데이터가 바뀌면 예측과 손실이 어떻게 달라지는지 실험해요.',
    prerequisite: '예측 직선의 가중치·편향과 평균제곱오차를 살펴보면 좋아요.',
    topics: [
      topic('patterns', '직접 AI 학습시키기: 데이터에서 패턴 찾기', '직접 만든 데이터로 최소제곱 직선을 구하고 새 공부 시간의 점수를 예측해요.', '데이터 입력 이상치 선형회귀 외삽'),
      topic('training', '직선이 배우는 과정을 따라가 보세요', '같은 데이터에서 경사하강법의 반복에 따른 가중치·손실 변화를 읽어요.', '학습 경사하강법 손실 MSE'),
    ],
  },
  {
    id: 'dl-01', areaId: 'dl', title: '신경망의 구성과 활성화', minutes: 17,
    goal: '층이 가중합과 활성화 함수를 이용해 입력을 변환하는 이유를 설명해요.',
    prerequisite: '벡터와 행렬, 일차식의 가중치와 편향을 알면 도움이 돼요.',
    topics: [
      topic('network', '신경망은 무엇을 배우는 걸까요?', '입력층, 은닉층, 출력층과 연결·파라미터 수를 읽어요.', 'ANN 뉴런 아키텍처 가중치 편향'),
      topic('activation', '층 사이에 비선형성이 필요한 이유', '같은 입력에서 ReLU, Sigmoid, Tanh의 출력과 기울기를 비교해요.', '활성화 함수 비선형 렐루 시그모이드 탄젠트'),
    ],
  },
  {
    id: 'dl-02', areaId: 'dl', title: '순전파와 손실 계산', minutes: 16,
    goal: '현재 파라미터로 예측을 만들고, 손실 함수가 예측을 어떻게 평가하는지 설명해요.',
    prerequisite: '가중합과 활성화 함수에 익숙하면 계산을 따라가기 쉬워요.',
    topics: [
      topic('forward', '순전파는 현재 파라미터로 예측하는 과정이에요', '가중합, 활성화, 출력값을 신경망의 순서대로 계산해요.', '순전파 forward pass 추론 예측'),
      topic('loss', '손실 함수는 예측을 어떻게 평가할까요?', '제곱 오차와 교차 엔트로피가 보는 값과 정확도의 차이', '손실 정확도 평균제곱오차 교차 엔트로피'),
    ],
  },
  {
    id: 'dl-03', areaId: 'dl', title: '경사하강법과 역전파', minutes: 19,
    goal: '역전파로 기울기를 구하는 단계와 경사하강법으로 파라미터를 갱신하는 단계를 구분해요.',
    prerequisite: '순전파, 손실, 미분과 기울기를 알면 도움이 돼요.',
    topics: [
      topic('gradient-descent', '경사하강법은 파라미터를 어떻게 바꿀까요?', '학습률에 따른 파라미터 이동과 손실을 비교해요.', '경사하강법 gradient descent 업데이트 갱신 학습률'),
      topic('backprop', '역전파는 각 파라미터의 기울기를 계산해요', '연쇄법칙으로 손실의 기울기를 각 연결에 전달해요.', '역전파 backpropagation 역전파법 미분 연쇄법칙'),
    ],
  },
  {
    id: 'dl-04', areaId: 'dl', title: '반복 학습과 최적화', minutes: 16,
    goal: '미니배치 단위의 반복 학습을 설명하고 깊이에 따라 기울기가 달라지는 이유를 찾아요.',
    prerequisite: '한 번의 순전파·역전파·파라미터 갱신을 이해하면 좋아요.',
    topics: [
      topic('training', '여러 데이터를 반복해서 학습하는 방법', '배치, 에포크, 반복 횟수와 최적화 방법을 구분해요.', 'epoch 배치 에포크 SGD Adam 학습률 옵티마이저 최적화'),
      topic('stability', '깊은 신경망에서 기울기를 안정적으로 전달해요', '기울기 소실·폭발과 초기화·잔차 연결 등 안정화 방법', '기울기 소실 폭발 정규화 초기화 클리핑 잔차 연결'),
    ],
  },
  {
    id: 'dl-05', areaId: 'dl', title: '일반화와 드롭아웃', minutes: 13,
    goal: '학습 데이터 밖의 성능을 평가하고 드롭아웃의 학습 모드와 추론 모드를 구분해요.',
    prerequisite: '학습과 추론, 손실과 정확도의 차이를 알면 도움이 돼요.',
    topics: [topic('generalization', '학습한 데이터 밖에서도 잘 작동해야 해요', '훈련·검증·테스트를 구분하고 드롭아웃의 두 모드를 비교해요.', '일반화 과적합 dropout 드롭아웃 훈련 검증 테스트 추론 정규화')],
  },
  {
    id: 'models-01', areaId: 'models', title: 'CNN으로 이미지 특징 찾기', minutes: 16,
    goal: '필터가 이미지의 작은 영역을 훑어 특징 맵을 만드는 과정을 계산하고, 풀링이 남기는 정보와 버리는 정보를 설명해요.',
    prerequisite: '벡터의 내적과 완전연결층, ReLU를 알면 도움이 돼요.',
    topics: [
      topic('convolution', '필터가 이미지를 훑으며 특징을 찾아요', '3×3 필터와 이미지의 내적으로 특징 맵을 만들고 필터마다 다른 반응을 비교해요.', 'CNN 합성곱 신경망 합성곱 컨볼루션 convolution 필터 커널 kernel 특징 맵 가중치 공유 패딩 스트라이드 이미지'),
      topic('pooling', '풀링은 특징 맵을 작게 요약해요', '최대 풀링과 평균 풀링으로 특징 맵을 줄이고 위치 변화의 영향을 살펴봐요.', 'CNN 풀링 pooling 최대 풀링 평균 풀링 맥스 풀링 max 특징 맵'),
    ],
  },
  {
    id: 'models-02', areaId: 'models', title: 'RNN으로 순서 있는 데이터 읽기', minutes: 15,
    goal: '은닉 상태가 앞의 내용을 다음 단계로 넘기는 과정을 계산하고, 문장이 길어질수록 처음의 영향이 약해지는 이유를 설명해요.',
    prerequisite: 'Tanh의 출력 범위와 기울기 소실을 알면 도움이 돼요.',
    topics: [
      topic('recurrence', '앞에서 읽은 내용을 다음 단계로 넘겨요', '입력과 앞 단계의 은닉 상태로 새 은닉 상태를 만들고 순서에 따른 차이를 비교해요.', 'RNN 순환 신경망 은닉 상태 hidden state 순환 가중치 시퀀스 sequence 시계열 문장 순서 tanh'),
      topic('long-dependency', '문장이 길어지면 처음 내용의 영향이 약해져요', '순환 가중치가 반복해서 곱해질 때 첫 단계의 영향이 얼마나 남는지 살펴봐요.', 'RNN 장기 의존성 기울기 소실 폭발 BPTT 시간에 따른 역전파 기울기 클리핑'),
    ],
  },
  {
    id: 'models-03', areaId: 'models', title: 'LSTM으로 오래 기억하기', minutes: 16,
    goal: '망각·입력·출력 게이트로 새 기억을 계산하고, 망각 게이트가 먼 앞의 내용을 오래 남기는 원리를 설명해요.',
    prerequisite: 'RNN의 은닉 상태와 장기 의존성을 먼저 읽으면 좋아요.',
    topics: [
      topic('gates', '게이트로 지울 것과 더할 것을 정해요', '망각·입력·출력 게이트로 이전 기억과 새 내용을 섞어 새 기억과 은닉 상태를 계산해요.', 'LSTM 장단기 메모리 게이트 gate 망각 게이트 입력 게이트 출력 게이트 셀 상태 cell state 시그모이드'),
      topic('long-memory', '망각 게이트를 1에 가깝게 두면 오래 기억해요', '망각 게이트에 따라 첫 기억이 얼마나 남는지 RNN과 비교해요.', 'LSTM 장기 의존성 기울기 소실 망각 게이트 forget gate GRU 셀 상태'),
    ],
  },
  {
    id: 'models-04', areaId: 'models', title: '어텐션으로 필요한 단어 찾기', minutes: 17,
    goal: 'Query와 Key의 내적으로 가중치를 계산해 Value를 섞고, 먼 단어도 한 번에 참고할 수 있는 이유를 설명해요.',
    prerequisite: '벡터의 내적을 알고, RNN의 장기 의존성을 먼저 읽으면 좋아요.',
    topics: [
      topic('attention-weights', '필요한 단어에 더 큰 가중치를 줘요', 'Query와 Key를 비교한 점수를 Softmax로 가중치로 바꾸고 Value를 섞어요.', '어텐션 attention 주의 메커니즘 Query Key Value 쿼리 키 밸류 Q K V 소프트맥스 softmax 내적 스케일드 닷 프로덕트 scaled dot-product'),
      topic('self-attention', '멀리 있는 단어도 한 번에 참고해요', '중요한 단어의 위치를 옮기며 어텐션 가중치와 RNN에 남은 영향을 비교해요.', '셀프 어텐션 self-attention 자기 주의 장기 의존성 병렬 계산 위치 정보 거리 Transformer 트랜스포머'),
    ],
  },
  {
    id: 'models-05', areaId: 'models', title: 'Transformer로 문장을 한꺼번에 읽기', minutes: 18,
    goal: '위치 벡터가 필요한 이유를 계산으로 확인하고, 블록의 구조와 뒤의 단어를 가리는 마스크의 역할을 설명해요.',
    prerequisite: '어텐션의 가중치 계산과 잔차 연결을 먼저 읽으면 좋아요.',
    topics: [
      topic('position-info', '위치 정보를 더해 순서를 구별해요', '위치 벡터를 더하거나 빼며 바로 앞의 단어를 찾을 수 있는지 비교해요.', 'Transformer 트랜스포머 위치 벡터 위치 인코딩 positional encoding 위치 임베딩 순서 사인 코사인 셀프 어텐션'),
      topic('causal-mask', '블록을 쌓고, 예측할 때는 뒤를 가려요', '아직 읽지 않은 단어를 가리기 전후의 가중치를 비교하고 블록의 구조를 살펴봐요.', 'Transformer 트랜스포머 마스크 mask 멀티헤드 어텐션 multi-head 피드포워드 FFN 잔차 연결 층 정규화 디코더 인코더 GPT BERT 다음 단어 예측'),
    ],
  },
  {
    id: 'advanced-04', areaId: 'advanced', title: '이상탐지로 평소와 다른 값 찾기', minutes: 16,
    goal: '평균과 표준편차로 이상 점수를 계산하고, 재현율과 정밀도를 비교해 경보의 기준을 정해요.',
    prerequisite: '평균과 분산을 먼저 읽으면 좋아요.',
    topics: [
      topic('anomaly-score', '정상에서 얼마나 먼지 점수로 나타내요', '평소 기록의 퍼짐에 따라 같은 온도의 이상 점수가 어떻게 달라지는지 비교해요.', '이상탐지 이상 탐지 anomaly detection 이상치 outlier 이상 점수 z-점수 표준편차 평균 정규분포 오토인코더 autoencoder 고장 불량'),
      topic('alert-threshold', '경보를 울릴 기준을 정해요', '기준을 옮기며 놓친 이상과 잘못 울린 경보, 재현율과 정밀도를 비교해요.', '이상탐지 이상 탐지 임계값 threshold 기준 경보 오경보 재현율 recall 정밀도 precision 정확도 accuracy 혼동 행렬 confusion matrix 불균형 데이터 평가'),
    ],
  },
];

export const areaById = (id) => areas.find((area) => area.id === id);
export const lessonById = (id) => lessons.find((lesson) => lesson.id === id);
export const areaLessons = (id) => lessons.filter((lesson) => lesson.areaId === id);
export const areaLink = (id) => './roadmap.html#area-' + id;

export const lessonAnchor = (anchor) => anchor === 'quiz' ? 'summary' : anchor;

export function lessonLink(lesson, anchor = '', context = new URLSearchParams()) {
  const query = new URLSearchParams({ lesson: lesson.id });
  for (const [key, value] of context) query.append(key, value);
  return './' + areaById(lesson.areaId).file + '?' + query + (anchor ? '#' + encodeURIComponent(lessonAnchor(anchor)) : '');
}

export function hasAnchor(lesson, anchor) {
  return ['', 'lesson-start', 'completion'].includes(anchor) ||
    (lessonAnchor(anchor) === 'summary' && Boolean(summaries[lesson.id]?.length)) ||
    (anchor === 'assignment' && Boolean(assignments[lesson.id])) ||
    lesson.topics.some((item) => item.id === anchor);
}
