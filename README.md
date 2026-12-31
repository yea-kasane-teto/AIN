<p align="center">
  <a href="https://yea-kasane-teto.github.io/AIN/">
    <img src="./assets/ain-logo.png" width="176" alt="AIN 홈">
  </a>
</p>

<h1 align="center">AIN · AI에 들어가다</h1>

<p align="center">
  AI를 처음 배우는 학생을 위한 한국어 학습 사이트입니다.<br>
  브라우저에서 데이터를 바꾸며 모델의 예측과 오차가 어떻게 달라지는지 그래프로 확인해 보세요.
</p>

<p align="center">
  <a href="https://yea-kasane-teto.github.io/AIN/"><strong>AIN 바로가기</strong></a> ·
  <a href="https://yea-kasane-teto.github.io/AIN/base.html?lesson=base-01">첫 수업 시작하기</a> ·
  <a href="https://yea-kasane-teto.github.io/AIN/roadmap.html">학습 로드맵</a> ·
  <a href="https://yea-kasane-teto.github.io/AIN/search.html">개념 검색</a>
</p>

## 첫 실험 · 학습률을 높이면 오차가 더 줄어들까요?

[가중치 업데이트 실험](https://yea-kasane-teto.github.io/AIN/base.html?lesson=base-01#experiment)에서 모델은 입력값에 가중치를 곱해 정답을 예측합니다. 입력값이 2, 정답이 6, 가중치가 1이면 첫 예측은 2입니다. 이 실험에서는 예측값과 정답의 차이를 제곱해 손실을 구합니다. 처음 손실은 `(2 − 6)² = 16`입니다.

1. 학습률이 `0.05`인 상태에서 **현재 상태를 기준으로 저장** 버튼을 누릅니다.
2. 다른 값은 그대로 두고 학습률 슬라이더만 `0.30`으로 옮깁니다.
3. **변경 결과 기록** 버튼을 누르고 두 경우의 예측값과 손실을 비교합니다.

<details>
<summary>실험 결과와 이유 보기</summary>

| 학습률 | 갱신 후 가중치 | 예측값 | 손실 변화 |
| ---: | ---: | ---: | ---: |
| 0.05 | 1.80 | 3.60 | 16.00 → 5.76 |
| 0.30 | 5.80 | 11.60 | 16.00 → 31.36 |

이 예시에서 정답 6을 정확히 예측하는 가중치는 3입니다. 학습률이 0.30이면 가중치가 1에서 5.80으로 바뀌어 3을 크게 지나칩니다. 그 결과 예측값이 처음보다 정답에서 더 멀어집니다.

</details>

## 학습 로드맵

현재 **6개 영역, 17개 차시**가 공개되어 있습니다. 처음이라면 AI 기초부터 시작하세요. 관심 있는 영역을 선택하면 차시 목록이 열리고, 실험을 선택하면 해당 실습으로 바로 이동합니다.

| 영역 | 차시 | 주요 개념 | 직접 해 보는 실험 |
| --- | ---: | --- | --- |
| [AI 기초](https://yea-kasane-teto.github.io/AIN/roadmap.html#area-base) | 1 | AI·머신러닝·딥러닝의 관계, 데이터와 학습 | [학습률에 따른 손실 비교](https://yea-kasane-teto.github.io/AIN/base.html?lesson=base-01#experiment) |
| [필수 수학](https://yea-kasane-teto.github.io/AIN/roadmap.html#area-math) | 3 | 벡터와 행렬, 텐서, 미분, 확률과 분산 | [내적과 코사인 유사도 비교](https://yea-kasane-teto.github.io/AIN/math.html?lesson=math-01#vectors) |
| [머신러닝](https://yea-kasane-teto.github.io/AIN/roadmap.html#area-ml) | 2 | 선형회귀, 평균제곱오차, 경사하강법 | [공부 시간과 점수로 예측 직선 만들기](https://yea-kasane-teto.github.io/AIN/machine-learning.html?lesson=ml-02#patterns) |
| [딥러닝](https://yea-kasane-teto.github.io/AIN/roadmap.html#area-dl) | 5 | 신경망, 순전파와 역전파, 최적화, 일반화 | [역전파와 가중치 갱신 살펴보기](https://yea-kasane-teto.github.io/AIN/deep-learning.html?lesson=dl-03#backprop) |
| [대표 모델](https://yea-kasane-teto.github.io/AIN/roadmap.html#area-models) | 5 | CNN의 합성곱과 풀링, RNN의 은닉 상태와 장기 의존성, LSTM의 게이트, 어텐션의 가중치, Transformer의 위치 정보와 마스크 | [필터를 바꾸며 특징 맵 비교하기](https://yea-kasane-teto.github.io/AIN/models.html?lesson=models-01#convolution) |
| [심화 학습](https://yea-kasane-teto.github.io/AIN/roadmap.html#area-advanced) | 1 | 이상탐지의 이상 점수, 재현율과 정밀도, 경보의 기준 | [경보의 기준을 옮기며 놓친 이상 비교하기](https://yea-kasane-teto.github.io/AIN/advanced.html?lesson=advanced-04#alert-threshold) |

차시별 예상 시간은 약 9~19분입니다. **심화 학습**은 이상탐지부터 차례로 공개하고 있습니다.

## 학습 기능

- **검색과 복습** · [역전파](https://yea-kasane-teto.github.io/AIN/search.html?q=역전파)처럼 궁금한 개념을 검색하면 해당 소주제로 이동할 수 있습니다. 필요한 선수 개념을 읽고 원래 위치로 돌아올 수도 있습니다.
- **핵심 정리** · 차시 끝에서 핵심 개념 세 가지를 복습하고 학습 완료를 직접 표시할 수 있습니다.
- **적용 과제** · 실험 조건을 바꾼 뒤 결과를 자신의 말로 설명하고 자기 점검 기준과 비교합니다. 과제 완료 여부는 차시 진도와 별도로 기록됩니다.
- **이어서 학습하기** · 홈에서 마지막으로 읽던 소주제를 다시 열고, 로드맵에서 영역별 완료 차시를 확인할 수 있습니다.

학습 위치, 완료 여부, 과제 기록, 선형회귀 입력 데이터는 브라우저의 `localStorage`에 저장됩니다. 다른 기기나 브라우저로 자동 동기화되지 않으며, 사이트 데이터를 삭제하면 기록도 사라집니다.

## 로컬 실행

AIN은 HTML, CSS, JavaScript로 만든 정적 웹사이트입니다. 별도의 빌드나 패키지 설치 없이 Python 3으로 실행할 수 있습니다.

```sh
git clone https://github.com/yea-kasane-teto/AIN.git
cd AIN
python -m http.server 8000 --bind 127.0.0.1
```

브라우저에서 [http://127.0.0.1:8000/](http://127.0.0.1:8000/)을 엽니다. JavaScript ES 모듈을 불러오려면 HTTP 서버를 통해 접속하세요. Windows에서 `python` 명령을 찾을 수 없다면 마지막 줄의 `python`을 `py`로 바꾸세요.

### 선형회귀 검증

Node.js가 설치된 환경에서 아래 명령으로 예측값 계산, 실험 간 데이터 공유, 손실 수렴, 일시정지와 초기화, 예외 입력 처리를 확인할 수 있습니다.

```sh
node scripts/verify-ml.cjs
```

### 대표 모델 검증

CNN의 합성곱과 풀링, RNN의 은닉 상태와 영향, LSTM의 게이트, 어텐션의 가중치, Transformer의 위치 정보와 마스크 계산, 본문 예시의 숫자, 차시 등록 정보와 본문 섹션 ID의 일치를 확인합니다.

```sh
node scripts/verify-cnn.cjs
node scripts/verify-rnn.cjs
node scripts/verify-lstm.cjs
node scripts/verify-attention.cjs
node scripts/verify-transformer.cjs
```

### 심화 학습 검증

이상탐지의 이상 점수와 경보 기준 계산, 본문과 과제의 숫자, 차시 등록 정보와 본문 섹션 ID의 일치를 확인합니다.

```sh
node scripts/verify-anomaly.cjs
```

### 홈 배경 검증

홈 배경의 신경망 두 개가 실제로 학습하는지, 오차 역전파와 필터 계산이 맞는지, 점이 제목 자리를 비우는지, 세 장면이 끝까지 이어지는지 확인합니다.

```sh
node scripts/verify-home-scenes.cjs
```

## 프로젝트 구조

| 경로 | 역할 |
| --- | --- |
| [index.html](./index.html) · [roadmap.html](./roadmap.html) · [search.html](./search.html) | 홈, 학습 로드맵, 전체 검색 |
| [src/site.js](./src/site.js) | 공통 메뉴를 구성하고 페이지별 기능을 실행하는 진입점 |
| [src/data/](./src/data/) | 차시와 소주제 목록, 선수 개념, 핵심 정리, 적용 과제 |
| [src/learning/](./src/learning/) | 차시 화면, 영역별 실험, 결과 비교, 진도 저장 |
| [src/styles/](./src/styles/) · [assets/](./assets/) | 반응형 스타일, 로고, 글꼴 |
| [deploy-pages.yml](./.github/workflows/deploy-pages.yml) | `main` 브랜치에 변경 사항을 푸시하면 GitHub Pages에 배포 |

로드맵, 검색, 진도 계산은 같은 차시 목록을 사용합니다. 차시를 추가할 때는 [curriculum.js](./src/data/curriculum.js)에 차시와 소주제를 등록하고, 소주제 ID를 본문 섹션의 `id`와 일치시킵니다. 예를 들어 `deep-learning.html?lesson=dl-03#backprop`에서 `dl-03`은 차시, `backprop`은 역전파 설명이 있는 섹션입니다.

<details>
<summary>기존 링크와 학습 기록 호환성</summary>

- 공식 배포 경로는 `/AIN/`입니다. 이전 `/AIN-main/` 경로는 이 저장소의 배포 범위에 포함되지 않습니다. `/AIN/` 아래에서 페이지를 찾지 못하면 [404.html](./404.html)이 홈과 로드맵을 안내합니다.
- 영역 페이지에 차시 ID 없이 기존 소주제 앵커로 접속하면 해당 소주제가 있는 차시가 열립니다.
- 기존 AI 기초 완료 기록은 첫 차시에 이어집니다. 수학·머신러닝·딥러닝의 이전 완료 기록은 영역 단위로 표시되며, 분리된 차시마다 완료 여부를 새로 표시할 수 있습니다.
- 이전 `#quiz` 링크나 저장된 읽기 위치는 같은 차시의 핵심 정리(`#summary`)로 연결됩니다.

</details>

## 제작자

[김세현 · 나상효](https://yea-kasane-teto.github.io/AIN/#team)
