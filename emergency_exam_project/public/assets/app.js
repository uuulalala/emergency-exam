const $ = id => document.getElementById(id);
let examId = null, questions = [], answers = {}, current = 0, submitting = false;
function toast(message) { const el = $('toast'); el.textContent = message; el.classList.add('show'); clearTimeout(window.__toastTimer); window.__toastTimer = setTimeout(() => el.classList.remove('show'), 2600); }
async function api(url, data) { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || '请求失败'); return j; }
$('registerForm').addEventListener('submit', async e => {
  e.preventDefault(); const name = $('name').value.trim(), phone = $('phone').value.trim();
  if (name.length < 2) return toast('姓名至少填写2个字符'); if (!/^1\d{10}$/.test(phone)) return toast('请输入正确的11位手机号码');
  const btn = e.submitter; btn.disabled = true; btn.textContent = '正在生成试卷…';
  try { const data = await api('/api/exam/start', { name, phone }); examId = data.examId; questions = data.questions; answers = {}; current = 0; $('candidateTitle').textContent = `${name}，请认真作答`; $('register').classList.add('hidden'); $('exam').classList.remove('hidden'); renderQuestion(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  catch (err) { toast(err.message); } finally { btn.disabled = false; btn.innerHTML = '开始考试 <span>→</span>'; }
});
function renderQuestion() {
  const q = questions[current]; $('currentText').textContent = `第${current + 1}题 / 共${questions.length}题`;
  $('progressText').textContent = `已答 ${Object.keys(answers).length} / ${questions.length}`;
  $('progressFill').style.width = `${Object.keys(answers).length / questions.length * 100}%`;
  const area = $('questionArea'); area.innerHTML = '';
  const card = document.createElement('div'); card.className = 'question-card';
  const label = document.createElement('div'); label.className = 'question-label'; label.textContent = `第 ${current + 1} 题 · 单选题 · 1分`;
  const title = document.createElement('div'); title.className = 'question-title'; title.textContent = q.question;
  card.append(label, title);
  for (const letter of ['A','B','C','D']) {
    const option = document.createElement('label'); option.className = `option${answers[q.id] === letter ? ' selected' : ''}`;
    const radio = document.createElement('input'); radio.type = 'radio'; radio.name = `q_${q.id}`; radio.value = letter; radio.checked = answers[q.id] === letter;
    radio.addEventListener('change', () => { answers[q.id] = letter; renderQuestion(); });
    const badge = document.createElement('span'); badge.className = 'option-letter'; badge.textContent = `${letter}.`;
    const text = document.createElement('span'); text.textContent = q.options[letter]; option.append(radio, badge, text); card.append(option);
  }
  area.append(card); $('prevBtn').disabled = current === 0; $('nextBtn').textContent = current === questions.length - 1 ? '回到第一题 ↺' : '下一题 →';
  const grid = $('numberGrid'); grid.innerHTML = '';
  questions.forEach((item, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = i + 1; if (answers[item.id]) b.classList.add('done'); if (i === current) b.classList.add('active'); b.addEventListener('click', () => { current = i; renderQuestion(); }); grid.append(b); });
}
$('prevBtn').addEventListener('click', () => { if (current > 0) { current--; renderQuestion(); } });
$('nextBtn').addEventListener('click', () => { current = current === questions.length - 1 ? 0 : current + 1; renderQuestion(); });
$('submitBtn').addEventListener('click', async () => {
  if (submitting) return; const blank = questions.length - Object.keys(answers).length;
  if (blank && !confirm(`还有${blank}题未作答，确定提交吗？未答题按0分计算。`)) return;
  if (!blank && !confirm('确认提交试卷？提交后不能修改答案。')) return;
  submitting = true; $('submitBtn').disabled = true; $('submitBtn').textContent = '正在提交并评分…';
  try { const data = await api('/api/exam/submit', { examId, answers }); showResult(data.result); }
  catch (err) { toast(err.message); submitting = false; $('submitBtn').disabled = false; $('submitBtn').textContent = '提交试卷并查看成绩'; }
});
function showResult(r) {
  $('exam').classList.add('hidden'); $('result').classList.remove('hidden'); $('resultName').textContent = `${r.name} · ${new Date(r.submittedAt).toLocaleString('zh-CN')}`; $('score').innerHTML = `${r.score}<span>分</span>`; $('scoreDesc').textContent = `正确率 ${Math.round(r.correct / r.total * 100)}% · 满分 ${r.total} 分`;
  $('correctCount').textContent = r.correct; $('wrongCount').textContent = r.wrong; $('blankCount').textContent = r.blank; window.scrollTo({ top: 0, behavior: 'smooth' });
}
