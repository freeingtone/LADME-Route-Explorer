'use strict';
// Same equilibrium receptor model as the independent explorer, in invented units.
function classroomReceptorState(a, b, type) {
  const denominator = 1 + a / 50 + b / 50;
  return {agonist: (a / 50) / denominator, antagonist: (b / 50) / denominator,
    free: 1 / denominator, response: 100 * (type === 'partial' ? .4 : 1) * (a / 50) / denominator};
}
const CLASSROOM_THAI = {
  classroom:'ห้องเรียนสด',eyebrow:'เรียนรู้ร่วมกัน · ตัวรับ',hook:'จับได้กับออกฤทธิ์ได้ ต่างกันหรือไม่?',
  intro:'คาดการณ์บนโทรศัพท์ คุยกับเพื่อนข้าง ๆ ครูแสดงผล แล้วช่วยกันอธิบายเหตุผล',
  joinTitle:'เข้าร่วมชั้นเรียน',roomCode:'รหัสห้อง',codeHelp:'ใส่รหัสหกตัวจากหน้าจอครู ไม่ต้องใช้ชื่อหรือบัญชี',join:'เข้าร่วม',
  teacherTitle:'คุณเป็นผู้สอนใช่ไหม?',teacherIntro:'เปิดห้อง แชร์รหัส แล้วนำเรียนทีละคำถาม',teacherOpen:'ส่วนควบคุมสำหรับครู',teacherKey:'กุญแจสร้างห้องของครู',
  keyHelp:'ใช้กุญแจส่วนตัวที่แสดงเมื่อเริ่มเซิร์ฟเวอร์ห้องเรียน แชร์ให้นักเรียนเฉพาะรหัสห้อง',create:'สร้างห้อง',
  setupTitle:'ตั้งค่าสำหรับครู · Wi-Fi ในห้องเรียน',setupText:'เปิดเซิร์ฟเวอร์ที่ให้มาบนคอมพิวเตอร์ที่ต่อ Wi-Fi ห้องเรียน แล้วเปิดหน้านี้ผ่านที่อยู่ของคอมพิวเตอร์นั้น ทุกอุปกรณ์ต้องเชื่อมถึงเซิร์ฟเวอร์เดียวกัน',
  staticNote:'GitHub Pages ใช้เปิดตัวสำรวจแบบอิสระ ห้องเรียนสดต้องใช้เซิร์ฟเวอร์ที่ให้มา หน้านี้จะแจ้งเมื่อเชื่อมต่อไม่ได้',
  leave:'ออกจากอุปกรณ์นี้',shareLabel:'ลิงก์สำหรับนักเรียน · แชร์หรือฉายพร้อมรหัส',copy:'คัดลอกลิงก์',beforeTerms:'เริ่มจากความหมายก่อนคำศัพท์',
  lobbyHook:'โมเลกุลสองชนิดจับตัวรับเดียวกัน ต้องให้ผลเหมือนกันหรือไม่?',
  lobbyText:'คุยกับเพื่อนข้าง ๆ ตัวรับคือโปรตีนที่รับสัญญาณ ลองนึกถึงกุญแจที่เข้ากับแม่กุญแจ ใส่ได้เป็นเพียงจุดเริ่มต้น มันหมุนได้หรือไม่?',
  analogyLimit:'ตัวรับจริงไม่ใช่แม่กุญแจแข็ง ๆ ตัวรับเปลี่ยนรูปร่างได้ ยาทุกชนิดไม่ได้ออกฤทธิ์ผ่านตัวรับ',waiting:'รอครูเริ่มคำถามแรก',
  predict:'คาดว่าจะเกิดอะไรขึ้น?',reason:'ทำไมจึงคิดเช่นนั้น? (ไม่บังคับ)',reasonHelp:'ใช้คำของคุณเอง ไม่ใส่ชื่อหรือข้อมูลส่วนตัว ไม่เกิน 500 ตัวอักษร',save:'เก็บคำคาดการณ์',
  notice:'สังเกตสิ่งที่เกิดขึ้น',discuss:'คุย แล้วอธิบาย',bindingTitle:'การจับ ≠ การกระตุ้น',invented:'หน่วยสมมติเพื่อการเรียนรู้ เป็นแบบจำลองสมดุล ไม่ใช่คำแนะนำขนาดยา',
  iconKey:'A = agonist จับ · B = antagonist จับ · ○ ว่าง ภาพปัดจำนวนเป็นเต็ม ร้อยละด้านล่างคำนวณจริง',ceiling:'เพดานผล partial agonist: 40%',
  sharedControls:'การสาธิตร่วมกัน · ครูเป็นผู้ควบคุม',type:'ชนิด agonist',full:'Agonist เต็มที่',partial:'Agonist บางส่วน',agonist:'ความเข้มข้น agonist',antagonist:'ความเข้มข้น antagonist',
  liveSliders:'ค่าที่เปลี่ยนจะแสดงในโทรศัพท์นักเรียนเมื่ออัปเดตครั้งถัดไป ความเข้มข้นคือปริมาณสารในปริมาตรหนึ่ง',
  guide:'นำชั้นเรียน',guideText:'ชวนคุยก่อนคาดการณ์ แสดงผลเมื่อชั้นเรียนพร้อม แล้วให้นักเรียนอธิบายเหตุผล',start:'เริ่มคำคาดการณ์แรก',reveal:'ปิดรับคำตอบและแสดงผล',next:'คำคาดการณ์ถัดไป',
  end:'จบชั้นเรียน',export:'ดาวน์โหลดสรุปชั้นเรียน',manage:'จัดการห้อง',delete:'ลบห้องและคำตอบ',expiry:'ห้องหมดอายุใน 12 ชั่วโมง เปิดแท็บครูนี้ไว้ การโหลดแท็บเดิมใหม่จะคืนสิทธิ์ควบคุม',
  classThinking:'คำคาดการณ์ของชั้นเรียน',reasons:'ดูคำอธิบายของชั้นเรียน (เฉพาะครู)',projector:'อ่านก่อนฉายขึ้นจอ: ข้อความนักเรียนยังไม่ผ่านการกลั่นกรอง',
  ended:'จบชั้นเรียนแล้ว',endedText:'ลองอธิบายให้เพื่อนข้าง ๆ ฟังว่าการจับกับการกระตุ้นต่างกันอย่างไร ครูดาวน์โหลดสรุปชั้นเรียนได้',
  teacherNotes:'บันทึกครู · บทเรียน 30 นาที',outline:'0–3 นาที: คำถามเปิดเรื่อง 3–8: full agonist 8–13: partial agonist 13–17: antagonist อย่างเดียว 17–24: แข่งขันและเพิ่ม agonist 24–30: อธิบายและสะท้อนความคิด',
  roles:'ตอบคนเดียวหรือใช้หนึ่งเครื่องต่อคู่ก็ได้ สลับคนคาดการณ์และคนอธิบาย แต่ละเครื่องมีหมายเลขเดียว ไม่มีคะแนน ตัวจับเวลา หรืออันดับ',
  misconceptions:'ฟังหาความเข้าใจผิด: จับได้แปลว่ากระตุ้นได้; antagonist ต้องให้ผลตรงข้าม; เพิ่ม partial agonist แล้วถึงผลสูงสุดแบบเต็มที่ได้; ยามากขึ้นแปลว่ามีประโยชน์มากขึ้นเสมอ',
  limits:'สมมติตำแหน่งจับชนิดเดียว แข่งขันแบบย้อนกลับได้ ไม่มีการทำงานพื้นฐาน และผลแปรตามการจับของ agonist ไม่จำลองการต้านแบบไม่แข่งขัน inverse agonism การลดความไว ตัวรับสำรอง หรือส่วนผสม agonist',
  privacy:'ไม่ใช้ชื่อหรือบัญชีนักเรียน คำตอบพร้อมหมายเลขและคำอธิบายที่เลือกส่งจะไปยังเซิร์ฟเวอร์ห้องเรียนของครู เพื่อนเห็นยอดรวมหลังแสดงผล แต่ไม่เห็นคำอธิบายของคุณ ห้องหมดอายุใน 12 ชั่วโมง ครูดาวน์โหลดสรุปเก็บไว้ได้',
  studentAddress:'ที่อยู่ Wi-Fi ของคอมพิวเตอร์ในห้องเรียน',setAddress:'ใช้ที่อยู่นี้สำหรับนักเรียน',localhostHint:'ลิงก์ localhost จะเปิดโทรศัพท์ของนักเรียนเอง ไม่ใช่คอมพิวเตอร์ครู ใส่ที่อยู่ Wi-Fi ของคอมพิวเตอร์เครื่องนี้ก่อนแชร์ลิงก์ รหัสห้องยังเหมือนเดิม',
  credits:'สัญลักษณ์ตัวรับและแถบตอบสนองต้นฉบับ: CC0 ไม่ใช้ฟอนต์หรือสคริปต์ภายนอก'
};
const CLASSROOM_ERRORS = {
  teacher_key_required:['The teacher creation key does not match. Use the private key from the server console.','กุญแจสร้างห้องไม่ตรง ใช้กุญแจส่วนตัวจากหน้าต่างเซิร์ฟเวอร์'],
  room_missing:['This room is missing or has expired. Ask your teacher for the current code.','ไม่พบห้องหรือห้องหมดอายุ ขอรหัสปัจจุบันจากครู'],
  unauthorized:['This device no longer has access. Rejoin with the room code.','อุปกรณ์นี้ไม่มีสิทธิ์แล้ว เข้าร่วมใหม่ด้วยรหัสห้อง'],
  room_closed:['This session has ended. Ask your teacher for a new room.','ชั้นเรียนนี้จบแล้ว ขอห้องใหม่จากครู'],
  room_full:['This room has reached 120 devices. Share a device or ask for another room.','ห้องครบ 120 เครื่องแล้ว ใช้เครื่องร่วมกันหรือขอห้องใหม่'],
  stale_state:['The room changed in another teacher tab. Review the updated screen and try again.','ห้องเปลี่ยนจากแท็บครูอื่นแล้ว ตรวจหน้าจอใหม่แล้วลองอีกครั้ง'],
  stale_round:['The class moved to another question. Answer the current question.','ชั้นเรียนไปคำถามอื่นแล้ว ตอบคำถามปัจจุบัน'],
  answers_closed:['Answers are closed for this question. Look at the revealed explanation.','ปิดรับคำตอบข้อนี้แล้ว ดูคำอธิบายที่แสดง'],
  wrong_phase:['This action is no longer available. Review the current lesson step.','ทำรายการนี้ไม่ได้ในขั้นตอนปัจจุบัน ตรวจขั้นตอนบทเรียน'],
  try_later:['Too many joins at once. Wait a moment and try again.','มีการเข้าร่วมพร้อมกันมาก รอสักครู่แล้วลองใหม่'],
  room_limit:['The server has 30 active rooms. Close and delete an unused room first.','เซิร์ฟเวอร์มี 30 ห้องแล้ว ปิดและลบห้องที่ไม่ใช้ก่อน'],
  reason_required:['Write a short explanation before saving.','เขียนคำอธิบายสั้น ๆ ก่อนบันทึก'],
  invalid_request:['Check the room code and your answer, then try again.','ตรวจรหัสห้องและคำตอบ แล้วลองใหม่'],
  connection:['Cannot reach the classroom server. Keep this page open; it will retry. For a new room, open this page through the running classroom server.','เชื่อมต่อเซิร์ฟเวอร์ห้องเรียนไม่ได้ เปิดหน้านี้ไว้ ระบบจะลองใหม่ หากสร้างห้อง ให้เปิดหน้านี้ผ่านเซิร์ฟเวอร์ที่กำลังทำงาน']
};

if (typeof document !== 'undefined') (() => {
  const el = id => document.getElementById(id);
  let language = 'en', session = null, state = null, pollTimer = null, requestBusy = false;
  let renderKey = '', reasonSignature = '', lastExperiment = '', demoTimer = null, demoDesired = null, demoSending = false;
  let networkOkay = true, stopped = false, lastStatus = null, generation = 0;
  const english = new Map(Array.from(document.querySelectorAll('[data-cl]'), node => [node, node.textContent]));
  const say = (en, th) => language === 'th' ? th : en;
  const local = value => value?.[language] || value?.en || '';
  const storeKey = 'ladme-live-room-v1';
  function remember(value) {
    try { if (value) sessionStorage.setItem(storeKey, JSON.stringify(value)); else sessionStorage.removeItem(storeKey); } catch (_) { /* Session still works without storage. */ }
  }
  function status(en, th, error = false) {
    lastStatus = [en, th, error]; el('clStatus').textContent = say(en, th);
    el('clStatus').classList.toggle('error', error);
  }
  function errorStatus(error) {
    const text = CLASSROOM_ERRORS[error.code] || CLASSROOM_ERRORS.connection;
    status(text[0], text[1], true);
  }
  async function api(action, body) {
    const abort = new AbortController(), timeout = setTimeout(() => abort.abort(), 8000);
    try {
      const response = await fetch('api/classroom/' + action, {
        method: 'POST', cache: 'no-store', credentials: 'omit',
        headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body), signal: abort.signal
      });
      const result = await response.json();
      if (!response.ok) { const error = new Error(result.error); error.code = result.error; throw error; }
      return result;
    } finally { clearTimeout(timeout); }
  }
  function credentials(extra = {}) { return {code: session.code, token: session.token, ...extra}; }
  function buttonDisabled(busy) {
    for (const id of ['clStart', 'clRevealButton', 'clNext', 'clClose', 'clDelete']) el(id).disabled = busy;
  }
  function accept(next) {
    if (!session || next.code !== session.code || (state && next.revision < state.revision)) return;
    if (next.phase !== 'revealed') { demoDesired = null; clearTimeout(demoTimer); }
    state = next; render();
  }
  function schedulePoll() {
    clearTimeout(pollTimer);
    if (session && !stopped) pollTimer = setTimeout(poll, document.hidden ? 5000 : 1500);
  }
  async function poll() {
    if (!session || stopped) return;
    const currentGeneration = generation;
    try {
      const result = await api('state', credentials());
      if (currentGeneration !== generation) return;
      accept(result);
      if (!networkOkay) status('Connected again. Your saved response is still here.', 'เชื่อมต่ออีกครั้งแล้ว คำตอบที่บันทึกยังอยู่');
      networkOkay = true;
    } catch (error) {
      if (currentGeneration !== generation) return;
      networkOkay = false; errorStatus(error);
      if (['room_missing', 'unauthorized'].includes(error.code)) { stopped = true; remember(null); }
    } finally { if (currentGeneration === generation) schedulePoll(); }
  }
  function startSession(result, label) {
    generation++; session = {code: result.code, token: result.token, role: result.role, label: label || result.label};
    state = null; renderKey = ''; stopped = false; networkOkay = true; remember(session);
    el('clKey').value = '';
    accept(result); schedulePoll();
    status('Connected. Follow the question on this screen.', 'เชื่อมต่อแล้ว ติดตามคำถามบนหน้าจอนี้');
    el('clRoomHeading').tabIndex = -1; el('clRoomHeading').focus();
  }
  function participantText() {
    return state.role === 'teacher' ? say('TEACHER · PROJECT THIS ROOM CODE', 'ครู · ฉายรหัสห้องนี้') : say('LEARNER ', 'ผู้เรียน ') + (session.label || '');
  }
  function renderQuestion(force) {
    const q = state.question, open = state.phase === 'question', teacher = state.role === 'teacher';
    el('clLobby').hidden = state.step >= 0;
    el('clQuestionCard').hidden = !q;
    if (!q) return;
    el('clProgress').textContent = say('Round ', 'รอบ ') + (state.step + 1) + ' / ' + state.totalSteps;
    el('clQuestionTitle').textContent = local(q.title); el('clPrompt').textContent = local(q.prompt);
    if (force) {
      const fragment = document.createDocumentFragment();
      q.choices.forEach((choice, i) => {
        const label = document.createElement('label'); label.className = 'choice';
        const input = document.createElement('input'); input.type = 'radio'; input.name = 'class-prediction'; input.value = String(i);
        input.checked = state.mine?.choice === i;
        const text = document.createElement('span'); text.textContent = local(choice);
        label.append(input, text); fragment.append(label);
      });
      el('clChoices').replaceChildren(fragment);
      el('clReason').value = state.mine?.reason || '';
    } else {
      Array.from(el('clChoices').querySelectorAll('span')).forEach((span, i) => span.textContent = local(q.choices[i]));
    }
    el('clChoiceGroup').hidden = q.choices.length === 0;
    el('clReason').required = q.choices.length === 0;
    el('clReasonLabel').textContent = q.choices.length ? say('Why do you think so? (optional)', 'ทำไมจึงคิดเช่นนั้น? (ไม่บังคับ)') : say('Explain in your own words', 'อธิบายด้วยคำของคุณเอง');
    el('clSubmit').textContent = q.choices.length ? say('Save my prediction', 'เก็บคำคาดการณ์') : say('Save my explanation', 'เก็บคำอธิบาย');
    el('clAnswerForm').hidden = teacher || !open;
    el('clReveal').hidden = !q.reveal;
    el('clRevealText').textContent = local(q.reveal); el('clDiscussion').textContent = local(q.discussion);
    const feedback = local(state.mine?.feedback);
    if (el('clPersonalFeedback').textContent !== feedback) el('clPersonalFeedback').textContent = feedback;
    el('clPersonalFeedback').hidden = !state.mine?.feedback;
    const acknowledgement = state.mine ? say('Saved. You can revise it until your teacher reveals the result.', 'บันทึกแล้ว แก้ไขได้จนกว่าครูจะแสดงผล') : '';
    if (el('clAnswerStatus').textContent !== acknowledgement) el('clAnswerStatus').textContent = acknowledgement;
  }
  function renderResults() {
    const q = state.question, visible = q && Array.isArray(state.counts);
    el('clResults').hidden = !visible;
    if (!visible) return;
    const received = say('Responses: ', 'คำตอบ: ') + state.received + ' / ' + state.joined;
    if (el('clReceived').textContent !== received) el('clReceived').textContent = received;
    const signature = language + ':' + JSON.stringify([state.counts, q.id, state.received]);
    if (el('clBars').dataset.signature !== signature) {
      el('clBars').dataset.signature = signature;
      el('clBars').replaceChildren(...q.choices.map((choice, i) => {
        const row = document.createElement('div'); row.className = 'bar-row';
        const label = document.createElement('p'); label.textContent = local(choice) + ' — ' + state.counts[i];
        const bar = document.createElement('progress'); bar.max = Math.max(1, state.received); bar.value = state.counts[i];
        bar.setAttribute('aria-label', label.textContent); row.append(label, bar); return row;
      }));
    }
    el('clReasons').hidden = state.role !== 'teacher';
    const reasons = state.explanations || [], nextSignature = language + JSON.stringify(reasons);
    if (reasonSignature !== nextSignature) {
      reasonSignature = nextSignature;
      el('clReasonList').replaceChildren(...reasons.map(item => {
        const row = document.createElement('div'); row.className = 'reason-item';
        const label = document.createElement('small'); label.textContent = say('Learner ', 'ผู้เรียน ') + item.label;
        const text = document.createElement('p'); text.textContent = item.reason;
        row.append(label, text); return row;
      }));
    }
  }
  function renderDemo(experiment, force = false) {
    el('clDemo').hidden = !experiment;
    if (!experiment) return;
    const signature = language + JSON.stringify(experiment);
    if (!force && lastExperiment === signature) return;
    lastExperiment = signature;
    el('clDemoType').textContent = experiment.type === 'partial' ? say('Current agonist: partial agonist', 'Agonist ปัจจุบัน: กระตุ้นบางส่วน') : say('Current agonist: full agonist', 'Agonist ปัจจุบัน: กระตุ้นเต็มที่');
    el('clConcentrations').textContent = say('Agonist ', 'Agonist ') + experiment.a + say(' units · antagonist ', ' หน่วย · antagonist ') + experiment.b + say(' units', ' หน่วย');
    const s = classroomReceptorState(experiment.a, experiment.b, experiment.type);
    const nA = Math.round(s.agonist * 20), nB = Math.min(20 - nA, Math.round(s.antagonist * 20));
    el('clIcons').replaceChildren(...Array.from({length: 20}, (_, i) => {
      const item = document.createElement('span'); const type = i < nA ? 'a' : i < nA + nB ? 'b' : '';
      item.className = 'receptor ' + type; item.textContent = type ? type.toUpperCase() : '○'; return item;
    }));
    el('clOccupancy').textContent = say('Agonist-bound ', 'Agonist จับ ') + (s.agonist * 100).toFixed(1) + '% · ' + say('antagonist-bound ', 'antagonist จับ ') + (s.antagonist * 100).toFixed(1) + '% · ' + say('free ', 'ว่าง ') + (s.free * 100).toFixed(1) + '%';
    el('clResponse').textContent = say('Response: ', 'การตอบสนอง: ') + s.response.toFixed(1) + say('% of the full system maximum', '% ของผลสูงสุดของระบบ');
    el('clResponseFill').style.width = s.response + '%';
    el('clCeilingText').hidden = el('clCeilingMarker').hidden = experiment.type !== 'partial';
    el('clDemoControls').hidden = state.role !== 'teacher' || state.phase !== 'revealed';
    el('clType').value = experiment.type; el('clA').value = experiment.a; el('clB').value = experiment.b;
    el('clAOut').textContent = experiment.a; el('clBOut').textContent = experiment.b;
  }
  function render(force = false) {
    if (!state) return;
    el('clEntry').hidden = true; el('clRoom').hidden = false;
    const teacher = state.role === 'teacher';
    el('clRoomCode').textContent = state.code; el('clRole').textContent = participantText();
    el('clJoined').textContent = say('Devices joined: ', 'อุปกรณ์ที่เข้าร่วม: ') + state.joined + say(' · includes devices that have left', ' · รวมเครื่องที่ออกไปแล้ว');
    el('clShare').hidden = !teacher;
    const loopback = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
    el('clLanSetup').hidden = !teacher || !loopback;
    const link = new URL('/classroom.html', session.studentOrigin || location.origin); link.searchParams.set('room', state.code);
    el('clJoinUrl').value = loopback && !session.studentOrigin ? '' : link.href;
    el('clCopy').disabled = !el('clJoinUrl').value;
    el('clWait').hidden = teacher || state.phase !== 'lobby';
    const nextKey = [state.code, state.round, state.phase, state.role].join(':');
    renderQuestion(force || nextKey !== renderKey);
    if (nextKey !== renderKey && renderKey && state.question) el('clQuestionTitle').focus();
    renderKey = nextKey;
    el('clTeacherActions').hidden = !teacher;
    el('clStart').hidden = state.phase !== 'lobby';
    el('clRevealButton').hidden = state.phase !== 'question';
    el('clNext').hidden = state.phase !== 'revealed' || state.step >= state.totalSteps - 1;
    el('clClose').hidden = state.phase === 'closed';
    el('clClosed').hidden = state.phase !== 'closed';
    renderResults(); renderDemo(demoDesired || state.experiment);
  }
  async function control(command, extra = {}) {
    if (!session || requestBusy) return;
    requestBusy = true; buttonDisabled(true);
    const currentGeneration = generation;
    try {
      const result = await api('control', credentials({command, revision: state.revision, ...extra}));
      if (currentGeneration !== generation) return;
      if (command === 'delete') { leave(); status('Room and answers deleted.', 'ลบห้องและคำตอบแล้ว'); }
      else { accept(result); status('Room updated.', 'อัปเดตห้องแล้ว'); }
    } catch (error) { errorStatus(error); if (error.code === 'stale_state') await poll(); }
    finally { requestBusy = false; buttonDisabled(false); }
  }
  async function sendExperiment() {
    if (demoSending || !demoDesired || !session || state.phase !== 'revealed') return;
    const desired = {...demoDesired}, currentGeneration = generation;
    demoSending = true; buttonDisabled(true);
    try {
      const result = await api('control', credentials({command:'experiment', revision:state.revision, experiment:desired}));
      if (currentGeneration !== generation) return;
      if (JSON.stringify(desired) === JSON.stringify(demoDesired)) demoDesired = null;
      accept(result);
    } catch (error) {
      if (currentGeneration !== generation) return;
      demoDesired = null; errorStatus(error); await poll();
    } finally {
      demoSending = false; buttonDisabled(false);
      if (demoDesired) demoTimer = setTimeout(sendExperiment, 250);
    }
  }
  function changeDemo() {
    if (!state || state.role !== 'teacher' || state.phase !== 'revealed') return;
    demoDesired = {a: +el('clA').value, b: +el('clB').value, type: el('clType').value};
    renderDemo(demoDesired); clearTimeout(demoTimer); demoTimer = setTimeout(sendExperiment, 300);
  }
  function leave() {
    generation++; clearTimeout(pollTimer); clearTimeout(demoTimer); session = state = null; demoDesired = null;
    stopped = true; remember(null); renderKey = ''; el('clRoom').hidden = true; el('clEntry').hidden = false;
    el('clCode').focus(); status('Left this device. The room stays open until the teacher ends it.', 'ออกจากอุปกรณ์นี้แล้ว ห้องยังเปิดจนกว่าครูจะจบชั้นเรียน');
  }
  function setLanguage(value) {
    if (!['en','th'].includes(value)) return;
    language = value; document.documentElement.lang = value;
    document.title = say('LADME · Live classroom · v3.2.0', 'LADME · ห้องเรียนสด · v3.2.0');
    for (const [node, text] of english) node.textContent = value === 'th' ? CLASSROOM_THAI[node.dataset.cl] || text : text;
    el('clEnglish').setAttribute('aria-pressed', String(value === 'en')); el('clThai').setAttribute('aria-pressed', String(value === 'th'));
    if (lastStatus) status(...lastStatus);
    render(false);
  }
  el('clEnglish').onclick = () => setLanguage('en'); el('clThai').onclick = () => setLanguage('th');
  el('clJoinForm').onsubmit = async event => {
    event.preventDefault(); if (requestBusy) return;
    requestBusy = true;
    try { startSession(await api('join', {code:el('clCode').value.trim().toUpperCase()})); }
    catch (error) { errorStatus(error); } finally { requestBusy = false; }
  };
  el('clCreateForm').onsubmit = async event => {
    event.preventDefault(); if (requestBusy) return;
    requestBusy = true;
    try { startSession(await api('create', {teacherKey:el('clKey').value})); }
    catch (error) { errorStatus(error); } finally { requestBusy = false; el('clKey').value = ''; }
  };
  el('clAnswerForm').onsubmit = async event => {
    event.preventDefault(); if (!session || state.phase !== 'question') return;
    const selected = el('clChoices').querySelector('input:checked');
    if (state.question.choices.length && !selected) { status('Choose a prediction first.', 'เลือกคำคาดการณ์ก่อน', true); return; }
    const currentGeneration = generation;
    el('clSubmit').disabled = true;
    try {
      const result = await api('answer', credentials({round:state.round, choice:selected ? +selected.value : null, reason:el('clReason').value}));
      if (currentGeneration !== generation) return;
      accept(result); status('Your response is saved.', 'บันทึกคำตอบแล้ว');
    } catch (error) { errorStatus(error); if (['answers_closed','stale_round'].includes(error.code)) await poll(); }
    finally { el('clSubmit').disabled = false; }
  };
  for (const [id, action] of [['clStart','start'],['clRevealButton','reveal'],['clNext','next'],['clClose','close']]) el(id).onclick = () => control(action);
  el('clDelete').onclick = () => { if (confirm(say('Delete this room and all its saved answers? This cannot be undone.', 'ลบห้องนี้พร้อมคำตอบทั้งหมด? ย้อนกลับไม่ได้'))) control('delete'); };
  el('clLeave').onclick = leave;
  el('clSetAddress').onclick = () => {
    try {
      const url = new URL(el('clStudentAddress').value);
      if (!['http:','https:'].includes(url.protocol) || ['localhost','127.0.0.1','[::1]','0.0.0.0'].includes(url.hostname) || url.username || url.password) throw new Error('address');
      session.studentOrigin = url.origin; remember(session); render();
      status('Student link updated. Test it on a phone connected to the classroom Wi-Fi.', 'อัปเดตลิงก์แล้ว ทดสอบด้วยโทรศัพท์ที่ต่อ Wi-Fi ห้องเรียน');
    } catch (_) { status('Enter this computer’s Wi-Fi address, including http:// and the port.', 'ใส่ที่อยู่ Wi-Fi ของคอมพิวเตอร์นี้ พร้อม http:// และหมายเลขพอร์ต', true); }
  };
  el('clCopy').onclick = async () => {
    try { await navigator.clipboard.writeText(el('clJoinUrl').value); status('Student link copied. It contains only the room code.', 'คัดลอกลิงก์นักเรียนแล้ว มีเฉพาะรหัสห้อง'); }
    catch (_) { el('clJoinUrl').focus(); el('clJoinUrl').select(); status('Copy the selected link.', 'คัดลอกลิงก์ที่เลือกไว้'); }
  };
  el('clExport').onclick = async () => {
    if (!session) return;
    try {
      const result = await api('export', credentials());
      const url = URL.createObjectURL(new Blob([JSON.stringify(result,null,2)], {type:'application/json'}));
      const link = document.createElement('a'); link.href = url; link.download = 'LADME-class-' + session.code + '.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) { errorStatus(error); }
  };
  ['clA','clB','clType'].forEach(id => el(id).addEventListener('input', changeDemo));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && session) { clearTimeout(pollTimer); poll(); } });
  const requested = new URL(location.href).searchParams.get('room')?.toUpperCase();
  if (requested && /^[A-HJ-NP-Z2-9]{6}$/.test(requested)) el('clCode').value = requested;
  try {
    const saved = JSON.parse(sessionStorage.getItem(storeKey));
    if (saved && (!requested || saved.code === requested) && /^[A-HJ-NP-Z2-9]{6}$/.test(saved.code) && typeof saved.token === 'string' && ['teacher','student'].includes(saved.role)) {
      session = saved; poll();
    }
  } catch (_) { /* No session to restore. */ }
  if (location.protocol === 'file:') status('Open this classroom through the running server to join a live session.', 'เปิดห้องเรียนนี้ผ่านเซิร์ฟเวอร์ที่กำลังทำงานเพื่อเข้าร่วมชั้นเรียนสด', true);
})();
