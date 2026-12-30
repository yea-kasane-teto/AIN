// GitHub avatars are local snapshots so the page also works without GitHub access.
const developers = [
  {
    login: 'helloboy7917', name: '나상효', image: 'helloboy7917.jpg',
    description: '학습 로드맵을 설계하고 필수 수학과 머신러닝 실험을 만들었어요.',
  },
  {
    login: 'tetowasreal', name: '김세현', image: 'tetowasreal.jpg',
    description: 'AI 기초 수업을 기획하고 개념을 직접 익히는 실습을 개발했어요.',
  },
];

const organizations = [
  {
    login: 'team-Aing', name: 'Aing', image: 'team-Aing.png',
    description: '인공지능 전공 동아리예요. 각자의 프로젝트에 의견을 보태고 함께 서비스를 개발해요.',
  },
  {
    login: 'yea-kasane-teto', name: 'AIN 개발팀', image: 'yea-kasane-teto.jpg',
    description: 'AI 기초부터 딥러닝까지, 각 수업에 실험을 곁들인 학습 사이트 AIN을 만들어요.',
  },
];

function profiles(title, entries) {
  return `
    <div class="team-group">
      <h3>${title}</h3>
      <ul>
        ${entries.map(({ login, name, image, description }) => `
          <li>
            <a href="https://github.com/${login}">
              <img src="./assets/team/${image}" alt="" width="400" height="400" loading="lazy" decoding="async">
              <strong>${name}</strong>
              <span>@${login}</span>
            </a>
            <p>${description}</p>
          </li>`).join('')}
      </ul>
    </div>`;
}

// A fixed sunflower spiral echoes the points on the home screen without
// running a second animation while the visitor reads.
function teamBackdrop() {
  const colors = ['blue', 'aqua', 'mint', 'gold', 'coral', 'rose', 'iris'];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const circles = Array.from({ length: 260 }, (_, i) => {
    const angle = i * goldenAngle;
    const radius = 15 * Math.sqrt(i);
    const x = Math.round(250 + radius * Math.cos(angle));
    const y = Math.round(250 + radius * Math.sin(angle));
    const size = 4 + Math.round(7 * Math.cos(i * 8) ** 2);
    return `<circle cx="${x}" cy="${y}" r="${size}" fill="var(--orbit-${colors[i % colors.length]})"/>`;
  });
  return `<svg class="team-backdrop" aria-hidden="true" viewBox="0 0 500 500">${circles.join('')}</svg>`;
}

export function teamSection() {
  return `
    <section id="team" class="home-team" aria-labelledby="team-title">
      <div class="team-inner">
        ${teamBackdrop()}
        <h2 id="team-title">AIN을 만든 사람들</h2>
        <p class="team-intro">나상효와 김세현은 AI를 처음 배우는 학생들이 수식에 숫자를 넣어 보고 그래프가 어떻게 달라지는지 바로 확인할 수 있도록 AIN을 함께 만들었어요.</p>
        <div class="team-groups">
          ${profiles('개발자', developers)}
          ${profiles('GitHub 조직', organizations)}
        </div>
      </div>
    </section>`;
}
