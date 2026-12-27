export default {
  title: "세계 대학 순위는 왜 발표하는 곳마다 다를까",
  desc: "같은 해 서울대가 38위, 56위, 87위. QS·THE·상하이 순위가 무엇에 몇 점을 주는지 비교하고, 세 순위를 평균 내면 어떤 대학이 앞서는지 계산해 봤어요.",
  date: "2026-12-27",
  order: 1,
  rel: ["univ", "student-city", "nobel"],
  og: [["서울대 QS", "38", 1, 1], ["서울대 THE", "56", 2, 1], ["서울대 상하이", "87", 3, 1]],
  body: `
<p>38위, 56위, 87위. 모두 2026년에 발표된 서울대 순위예요. 서울대가 몇 달 사이에 흔들린 게 아니라 재는 자가 달라서 그래요. QS는 평판을, 상하이 순위는 노벨상과 논문을 크게 보고, THE는 그 중간쯤에 있어요. 그러니 '세계 몇 위 대학'이라는 말을 들으면 어디서 매긴 순위인지부터 물어봐야 해요.</p>

<h2>세 곳의 채점표를 펼쳐 보면</h2>
<p>세계 대학 순위로 가장 자주 나오는 이름이 QS, THE, 그리고 상하이 순위(ARWU)예요. 채점표에서 성격이 제일 잘 드러나는 부분만 뽑아 봤어요.</p>
<table><caption>100점 가운데 몇 점을 줄까</caption><thead><tr><th>기관</th><th>설문으로 묻는 평판</th><th>노벨상·필즈상</th></tr></thead><tbody>
<tr><td>QS</td><td>45점</td><td>0점</td></tr><tr><td>THE</td><td>33점</td><td>0점</td></tr><tr><td>상하이</td><td>0점</td><td>30점</td></tr></tbody></table>
<p>QS는 전 세계 교수들에게 묻는 학계 평판이 30점, 기업에 묻는 평판이 15점이에요. 둘을 더하면 거의 절반이죠. THE도 교육 평판 15점과 연구 평판 18점을 설문으로 채워요.</p>
<p>상하이 순위에는 설문이 아예 없어요. 졸업생이 받은 노벨상·필즈상에 10점, 교수가 받은 상에 20점을 주고, 나머지도 많이 인용된 연구자 수나 &lt;네이처&gt;·&lt;사이언스&gt;에 실린 논문 수처럼 셀 수 있는 것으로 채워요. 수업이 좋은지, 졸업하고 취업이 잘되는지는 거의 보지 않고요.</p>

<h2>QS 10위 안 대학을 다른 자로 다시 재 봤어요</h2>
<p>우리 사이트의 <a href="/univ/">세계 대학 순위</a>는 QS 기준이에요. 여기 10위 안에 든 대학이 다른 두 곳에서는 몇 위인지 찾아서 옆에 붙여 봤어요.</p>
<table><caption>같은 대학, 세 가지 순위 (2026년 발표)</caption><thead><tr><th>대학</th><th>QS</th><th>THE</th><th>상하이</th><th>평균</th></tr></thead><tbody>
<tr><td>MIT</td><td>1</td><td>2</td><td>3</td><td>2.0</td></tr>
<tr><td>스탠퍼드</td><td>2</td><td>3</td><td>2</td><td>2.3</td></tr>
<tr><td>옥스퍼드</td><td>4</td><td>1</td><td>7</td><td>4.0</td></tr>
<tr><td>하버드</td><td>5</td><td>6</td><td>1</td><td>4.0</td></tr>
<tr><td>케임브리지</td><td>6</td><td>5</td><td>4</td><td>5.0</td></tr>
<tr><td>칼텍</td><td>7</td><td>7</td><td>10</td><td>8.0</td></tr>
<tr><td>임페리얼</td><td>2</td><td>8</td><td>29</td><td>13.0</td></tr>
<tr><td>싱가포르국립대</td><td>10</td><td>15</td><td>53</td><td>26.0</td></tr>
<tr class="kr"><td>서울대</td><td>38</td><td>56</td><td>87</td><td>60.3</td></tr></tbody></table>
<p>세 곳이 뽑은 1위가 다 달라요. QS는 MIT, THE는 옥스퍼드, 상하이는 하버드죠. 그래도 평균을 내면 MIT와 스탠퍼드는 어느 자로 재도 맨 앞줄이에요. 스탠퍼드는 세 순위가 딱 한 계단 안에 모여 있고요.</p>
<p>반대로 싱가포르국립대는 가장 높은 순위와 낮은 순위가 43계단이나 벌어져요. 임페리얼도 27계단이에요. 평판이 좋고 외국인 교수와 학생이 많은 대학은 QS에서 유리해요. 오래전에 받은 노벨상까지 세는 상하이에서는 역사가 긴 미국 대학이 유리하고요.</p>

<h2>한국 대학은 QS에서 제일 높아요</h2>
<p>서울대만 그런 게 아니에요. 연세대는 QS 42위, THE 80위, 상하이 151~200위예요. 고려대는 QS 52위, THE 128위, 상하이 201~300위고요. 세 대학 모두 QS, THE, 상하이 순서로 내려가요. 상하이 순위는 100위 밖부터 이렇게 구간으로만 알려 줘요.</p>
<p>그래서 학교 홍보물에 QS 순위가 큼직하게 적혀 있다면 거짓말은 아니지만, 세 숫자 중 가장 좋은 것을 고른 셈이에요. "순위가 올랐다"는 말도 같은 기관의 작년 순위와 견준 것인지 봐야 하고요. 작년 THE와 올해 QS를 나란히 놓으면 아무 의미가 없어요.</p>

<h2>오르고 내리는 방향까지 달라요</h2>
<p>순위만 다른 게 아니라 움직이는 방향도 따로 놀아요. 서울대는 QS에서 작년과 똑같은 38위를 지켰는데, 상하이에서는 81위에서 87위로 내려갔어요. KAIST는 더 재미있어요. QS에서는 53위에서 65위로 12계단 밀렸는데, THE에서는 70위에서 64위로 올라 역대 가장 높은 순위를 받았거든요. 같은 해, 같은 학교인데 한쪽 기사는 '추락', 다른 쪽 기사는 '최고 기록'이 되는 거예요. 학교가 1년 만에 확 달라졌다기보다, 어떤 항목이 점수에 들어가느냐에 따라 같은 변화가 다르게 보인다고 읽는 편이 맞아요.</p>

<h2>그럼 뭘 보면 될까</h2>
<p>쓸 데에 맞춰 고르면 돼요. 유학 뒤에 이름값이나 취업이 궁금하면 기업 평판이 들어간 QS가 가까워요. 연구실을 찾는 대학원생이라면 상하이나 전공별 순위가 더 도움이 되고요. 수업과 연구를 두루 보고 싶으면 THE를 같이 펼쳐 보세요. 한 군데 순위로 열 계단쯤 차이 나는 두 학교라면, 다른 표에서는 뒤집혀 있을 수도 있어요. 하버드와 옥스퍼드가 바로 그런 사이예요.</p>`,
  src: [
    ["QS 채점 기준", "https://www.topuniversities.com/qs-world-university-rankings/methodology"],
    ["THE 2027 채점 기준", "https://www.timeshighereducation.com/world-university-rankings/world-university-rankings-2027-methodology"],
    ["상하이 순위 2026 채점 기준", "https://www.shanghairanking.com/methodology/arwu/2026"],
    ["QS 2027 결과", "https://www.qs.com/en-us/insights/qs-world-university-rankings"],
    ["THE 2027 결과", "https://www.timeshighereducation.com/news/world-university-rankings-2027-results-announced"],
    ["상하이 순위 2026", "https://www.shanghairanking.com/rankings/arwu/2026"],
    ["Clarivate 상하이 100위 표", "https://clarivate.com/news/shanghairankings-academic-ranking-of-world-universities-2026-press-release/"],
    ["중앙일보 영문판 (THE 한국 대학)", "https://www.koreajoongangdaily.com/korea/snu-leads-korean-universities-in-2027-the-rankings-and-kaist-sungkyunkwan-hit-record-highs/12897789"],
    ["한국대학신문 (상하이 순위 서울대)", "https://news.unn.net/news/articleView.html?idxno=596001"],
    ["다음뉴스 (QS 한국 대학)", "https://v.daum.net/v/20260618141405479"],
  ],
};
