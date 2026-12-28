const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { setTimeout: pause } = require('node:timers/promises');

const root = __dirname;
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const suffix = decodeURIComponent(url.pathname).replace(/^\/AIN\//, '');
  const local = path.resolve(root, suffix || 'index.html');
  if (!local.startsWith(root + path.sep) || !fs.existsSync(local) || !fs.statSync(local).isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(local)] || 'text/plain' });
  fs.createReadStream(local).pipe(res);
});

async function until(call) {
  for (let round = 0; round < 100; round++) {
    const result = await call();
    if (result) return result;
    await pause(50);
  }
  throw new Error('Timeout waiting for ' + call.toString());
}

async function run() {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/AIN/';
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ain-design-edge-'));
  const browser = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
    '--headless=new', '--disable-gpu', '--disable-background-networking', '--no-first-run',
    '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank',
  ], { windowsHide: true });
  browser.stderr.resume();
  let socket;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    const port = await until(() => fs.existsSync(portFile) && fs.readFileSync(portFile, 'utf8').split('\n')[0]);
    const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    socket = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
    await once(socket, 'open');
    const pending = new Map();
    const errors = [];
    const missing = [];
    let serial = 0;
    socket.addEventListener('message', ({ data }) => {
      const message = JSON.parse(data);
      if (message.method === 'Runtime.exceptionThrown') {
        errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
      }
      if (message.method === 'Network.responseReceived' && message.params.response.status >= 400) missing.push(message.params.response.url);
      if (!message.id) return;
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++serial;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
    const js = async (expression) => {
      const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      return result.result.value;
    };
    const wait = (expression) => until(() => js(expression).catch(() => false)).catch((error) => {
      throw new Error(expression + ' ' + errors.join('\n'), { cause: error });
    });
    const navigate = async (relative, selector, destination = relative) => {
      const url = new URL(relative, base).href;
      const expected = new URL(destination, base).href;
      await send('Page.navigate', { url });
      await wait('location.href === ' + JSON.stringify(expected) + ' && document.readyState === "complete" && !!document.querySelector(' + JSON.stringify(selector) + ')');
    };
    const click = (selector) => js('document.querySelector(' + JSON.stringify(selector) + ').click()');
    const capture = async (name) => {
      if (!process.argv.includes('--screenshots')) return;
      await js('document.fonts.ready.then(() => true)');
      const screenshot = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync('.ain-design-' + name + '.png', Buffer.from(screenshot.data, 'base64'));
    };
    const key = async (key, code, number) => {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: number });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: number });
    };
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Network.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });

    await navigate('', '.hero-slides .hero-slide');
    await capture('home');
    assert.equal(await js('document.querySelector(".sidebar a[aria-current=page]").getAttribute("href")'), './');
    assert.equal(await js('document.querySelectorAll(".hero-slide[aria-hidden=false]").length'), 1);
    await click('.hero-next');
    assert.equal(await js('document.querySelector(".hero-slide[aria-hidden=false] h2").textContent'), '필수 수학');
    await click('.hero-slide[aria-hidden=false] .primary-button');
    await wait('location.hash === "#area-math" && document.querySelector("#area-math")?.open');
    assert.equal(await js('document.querySelector("#area-math").querySelectorAll(".area-lessons li").length'), 3);
    assert.equal(await js('document.querySelectorAll(".roadmap-area[open]").length'), 1);
    assert.ok(await js('document.querySelector("#area-math summary").getBoundingClientRect().top >= document.querySelector(".site-header").getBoundingClientRect().bottom'));
    await capture('roadmap');
    await click('#area-math .area-lessons li:nth-child(2) a');
    await wait('!!document.querySelector(".course-banner") && location.pathname === "/AIN/math-02.html"');
    assert.equal(await js('document.querySelector(".course-banner h1").textContent'), '미분과 기울기로 이동하기');
    assert.match(await js('document.querySelector(".sidebar .side-link.is-active").textContent'), /학습 로드맵/);
    await capture('lesson');
    await click('#quiz input');
    await click('#quiz button');
    await click('[data-explain]');
    await click('#completeLesson');
    await click('.course-start .breadcrumb a[href="./"]');
    await wait('location.pathname === "/AIN/" && document.querySelector("[data-home-action]")?.textContent === "이어서 학습하기"');
    assert.match(await js('document.querySelector("[data-home-summary]").textContent'), /1 \/ 11/);
    await click('.sidebar-toggle-button');
    assert.equal(await js('document.body.classList.contains("sidebar-collapsed")'), true);
    await click('.sidebar-toggle-button');
    assert.equal(await js('document.body.classList.contains("sidebar-collapsed")'), false);
    await navigate('index.html', '.hero-slides .hero-slide');
    assert.equal(await js('document.querySelector(".hero-slide[aria-hidden=false] h2").textContent'), 'AI 기초');
    await navigate('roadmap.html', '.roadmap-area');
    assert.equal(await js('document.querySelectorAll(".roadmap-area[open]").length'), 0);
    await js('document.querySelector("#area-dl summary").focus()');
    await key(' ', 'Space', 32);
    await wait('document.querySelector("#area-dl").open');
    assert.equal(await js('document.querySelector("#area-dl .area-lessons").children.length'), 5);
    assert.equal(await js('document.querySelectorAll(".roadmap-area.pending a").length'), 0);
    await wait('history.state?.roadmapAreas?.includes("dl")');
    await send('Page.reload');
    await wait('document.readyState === "complete" && !!document.querySelector("#area-dl")?.open');
    const pages = await js('[...document.querySelectorAll(".area-lessons a")].map(a => a.getAttribute("href"))');
    assert.equal(pages.length, 11);
    assert.equal(new Set(pages).size, 11);
    for (const page of pages) {
      assert.match(page, /^\.\/(base|math|ml|dl)-\d\d\.html$/);
      const response = await fetch(new URL(page, base));
      assert.equal(response.status, 200, page);
      const html = await response.text();
      assert.ok(html.includes('data-lesson="' + path.basename(page, '.html') + '"'), page);
      assert.match(html, /<section class="lesson-section"/, page);
    }

    await navigate('deep-learning.html#backprop', '.course-banner', 'dl-03.html#backprop');
    await wait('JSON.parse(localStorage.getItem("ain-learning-v1")).last.anchor === "backprop"');
    assert.equal(await js('document.querySelector("#backprop").hidden'), false);
    assert.equal(await js('document.querySelector("#forward")'), null);
    await click('#backprop .prerequisite a');
    await wait('location.pathname === "/AIN/math-02.html" && location.hash === "#calculus" && !!document.querySelector("#calculus .return-row")');
    await click('#calculus .return-row a');
    await wait('location.pathname === "/AIN/dl-03.html" && location.hash === "#backprop" && !!document.querySelector(".course-banner")');
    await navigate('math.html?lesson=math-02&from=dl-03&at=backprop#calculus', '#calculus .return-row',
      'math-02.html?from=dl-03&at=backprop#calculus');
    await navigate('machine-learning.html?lesson=missing', '.storage-message',
      'ml-01.html?unavailable=lesson');
    await navigate('search.html?q=역전파', '.search-results a');
    assert.match(await js('document.querySelector(".search-results a").getAttribute("href")'), /dl-03\.html#backprop$/);
    await navigate('base.html?lesson=base-01#experiment', '.course-banner', 'base-01.html#experiment');
    assert.equal(await js('document.querySelector("#beforeLoss").textContent'), '16.00');
    await js('document.querySelectorAll("#quiz fieldset").forEach((q) => q.querySelector("input").click())');
    await click('#quiz button');
    await click('[data-explain]');
    assert.equal(await js('document.querySelector("#completeLesson").disabled'), false);
    await click('#completion nav a[href="./math-01.html"]');
    await wait('location.pathname === "/AIN/math-01.html" && !!document.querySelector("#vectors")');

    for (const width of [320, 360, 390, 768, 1024, 1280]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 850, deviceScaleFactor: 1, mobile: width < 600 });
      for (const target of ['', 'roadmap.html', 'search.html', ...pages]) {
        await navigate(target, '.top-inner');
        await js('document.querySelectorAll(".dl-supplement, .roadmap-area").forEach(e => { if (e.tagName === "DETAILS") e.open = true; })');
        await js('new Promise(requestAnimationFrame).then(() => true)');
        const result = await js(`({
          width: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
          elements: [...document.querySelectorAll('main, main *')].filter(e => e.scrollWidth > e.clientWidth + 3 && e.clientWidth && getComputedStyle(e).overflowX === 'visible').slice(0, 10).map(e => [e.id || e.className, e.scrollWidth, e.clientWidth])
        })`);
        assert.ok(result.width <= width + 1, width + 'px ' + target + ' ' + JSON.stringify(result));
        if (pages.includes(target)) {
          assert.equal(await js('document.querySelector(".course-banner").getAttribute("aria-labelledby")'), 'lesson-title');
          assert.equal(await js('document.querySelectorAll(".course-tools, .topic-menu, .lesson-search").length'), 0);
          assert.ok(await js('Math.abs(document.querySelector("#lessonContent").getBoundingClientRect().width - document.querySelector(".course-banner").getBoundingClientRect().width) < 1'));
        }
      }
    }
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 850, deviceScaleFactor: 1, mobile: true });
    await navigate('ml-02.html', '.course-banner');
    await capture('mobile');
    assert.equal(await js('getComputedStyle(document.querySelector(".sidebar")).display'), 'none');
    const tap = await js('(() => {const r = document.querySelector(".mobile-menu summary").getBoundingClientRect();return { x: r.x + r.width / 2, y: r.y + r.height / 2 }})()');
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [tap] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await wait('document.querySelector(".mobile-menu").open');
    await click('.mobile-menu nav a[href="./"]');
    await wait('location.pathname === "/AIN/" && !!document.querySelector(".hero-slide")');
    assert.deepEqual(errors, []);
    assert.deepEqual(missing, []);
    console.log('PASS: 11 independent HTML lessons with shared design and full-width content, old links, roadmap navigation, quiz and resume, search and prerequisite links, 320/360/390/768/1024/1280px, keyboard and touch.');
  } finally {
    socket?.close();
    browser.kill();
    server.close();
  }
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
