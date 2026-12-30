// Keys identify the topic where the prerequisite is useful.
export const prerequisites = {
  'math-01/vectors': [['base-01', 'features', 'AI가 사용하는 특징']],
  'math-02/calculus': [['base-01', 'experiment', '가중치 업데이트 맛보기']],
  'math-03/probability': [['math-01', 'vectors', '숫자 묶음과 벡터']],
  'ml-01/principle': [['base-01', 'pipeline', '학습과 평가의 흐름']],
  'ml-02/patterns': [['ml-01', 'principle', '예측 직선과 평균제곱오차']],
  'ml-02/training': [['math-02', 'calculus', '미분과 기울기']],
  'dl-01/network': [['math-01', 'tensors', '행렬과 텐서의 모양']],
  'dl-02/forward': [['dl-01', 'activation', '활성화 함수의 역할']],
  'dl-02/loss': [['ml-01', 'principle', '선형회귀의 제곱오차']],
  'dl-03/gradient-descent': [['math-02', 'calculus', '미분과 경사하강법']],
  'dl-03/backprop': [['math-02', 'calculus', '미분과 기울기 복습'], ['dl-02', 'forward', '순전파의 중간값']],
  'dl-04/training': [['dl-03', 'backprop', '한 번의 역전파']],
  'dl-04/stability': [['dl-01', 'activation', '활성화 함수의 기울기']],
  'dl-05/generalization': [['dl-02', 'loss', '손실과 정확도'], ['base-01', 'pipeline', '학습과 평가 데이터']],
  'models-01/convolution': [['math-01', 'vectors', '벡터의 내적'], ['dl-01', 'network', '완전연결층과 파라미터 수']],
  'models-01/pooling': [['dl-01', 'activation', 'ReLU의 역할']],
};
