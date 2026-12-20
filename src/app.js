const { SoundEngine } = require('./audio');
const { FXEngine } = require('./fx');
const { annotateZhuyin, renderVerticalZhuyin, renderCharWithZhuyin, escapeHtml } = require('./zhuyin_helper');
const {
  iconBrandCrest,
  iconGoldCoin,
  iconStarGem,
  renderStarsSvg,
  iconSpeaker,
  iconMusicNote,
  iconGachaGlobe,
  iconReportChart,
  iconBackArrow,
  iconPlayTriangle,
  iconBookCards,
  iconMilestoneChest,
  iconBossCrest,
  iconCompassQuest,
  iconMistakeShield,
  iconDiceRandom,
  iconTrophyBadge,
  iconHintBulb,
  iconLightningChallenge,
  getDinoTreatSvg,
  getMagicPotionSvg,
  getSpaceCrystalSvg,
  getMagicCardBackSvg,
  getTrainCarBadgeSvg,
  getPinnedArrowSvg,
  getJudgeRuneSvg,
  getMysteryEggSvg,
  getK2WordIllustrationSvg,
  getVisualQuestionCue,
  stripDisplayEmojis,
  getQuestionSkillMeta,
} = require('./ui_icons');
const { World3DEngine } = require('./webgl3d');
const {
  HERO_STAGE_META,
  getHeroRigByMode,
  getSwimmingFishSvg,
  getGachaCapsuleSvg,
  getJeweledKeySvg,
} = require('./arcade_rigs');
const { K2_LESSONS, K2_BOSS_EXTRAS } = require('./curriculum_k2');
const { GRADE1_LESSONS, GRADE1_BOSS_EXTRAS } = require('./curriculum_g1');
const { GRADE2_LESSONS, GRADE2_BOSS_EXTRAS, PET_CATALOG } = require('./curriculum_g2');

const STORAGE_KEY = 'chinese_3d_final_exam_v2';
const PUNCT_RE = /^[，。！？、：；「」『』（）…—]$/;

const ACHIEVEMENTS = [
  { id: 'first_clear', name: '初試啼聲', desc: '完成第一個國語冒險關卡', reward: 20 },
  { id: 'combo_5', name: '五連擊火球', desc: '單局連續答對 5 題不中斷', reward: 25 },
  { id: 'perfect_run', name: '滿分小狀元', desc: '單局 100% 全對通關獲得三星', reward: 35 },
  { id: 'replay_explorer', name: '隨機探索王', desc: '同一單元重玩並挑戰不同隨機題', reward: 25 },
  { id: 'fill_master', name: '魔杖填空師', desc: '累積完成 3 題星光魔杖填空', reward: 25 },
  { id: 'sort_master', name: '分類雙箱王', desc: '累積完成 3 題魔法雙寶箱分類', reward: 25 },
  { id: 'link_master', name: '星光連線王', desc: '累積完成 3 題星辰魔法連線', reward: 25 },
  { id: 'morph_master', name: '造字魔術師', desc: '累積完成 3 題國字／拼音變身魔方', reward: 30 },
  { id: 'boss_slayer', name: '魔王大剋星', desc: '成功通過總複習大魔王挑戰', reward: 40 },
  { id: 'pet_collector', name: '神獸馴獸師', desc: '收集 4 隻以上守護神獸夥伴', reward: 30 },
  { id: 'pet_master_12', name: '神獸大收藏家', desc: '收集 12 隻以上守護神獸夥伴', reward: 60 },
  { id: 'pet_legend_24', name: '星河神獸盟主', desc: '收集 24 隻以上守護神獸夥伴', reward: 80 },
  { id: 'nano_explorer', name: '奇幻舞台大師', desc: '體驗彩虹橋、魔鏡或小劇場互動關卡', reward: 30 },
  { id: 'v15_stage_master', name: '奇幻四藝宗師', desc: '完成龍舟、天燈、星盤或怪獸料理新關卡', reward: 35 },
  { id: 'ult_unleashed', name: '神獸必殺覺醒', desc: '在關卡中發動守護神獸超必殺技', reward: 30 },
];

const PRAISE_BADGES = [
  '神準滿分！',
  '太厲害了！',
  '百發百中！',
  '閃電學霸！',
  '表現超棒！',
  '火力全開！',
];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanExplain(text) {
  if (!text) return '';
  return stripDisplayEmojis(String(text)).replace(
    /^(答對[^！!]*|太[^！!]*|超[^！!]*|完全[^！!]*|神[^！!]*|百發百中|一百分|滿分|叮咚[^！!]*|轟隆[^！!]*|金光[^！!]*|閃耀[^！!]*|合成[^！!]*|破案[^！!]*|抓到[^！!]*|抓得好|沒錯|沒被騙[^！!]*|嘟嘟[^！!]*|月考[^！!]*|魔王題[^！!]*|學霸[^！!]*|理解力[^！!]*|三胞胎[^！!]*|射中[^！!]*|射得好|成語[^！!]*|觀念[^！!]*|邏輯[^！!]*|想像力[^！!]*|暖心[^！!]*|精準[^！!]*|訂正[^！!]*|火眼金睛|眼力[^！!]*|素養[^！!]*|閱讀[^！!]*|哈哈[^！!]*|破解[^！!]*|好棒[^！!]*|好厲害[^！!]*)[！!]\s*/,
    ''
  );
}

const LESSON_FX_CONFIG = {
  k2_L1: { action: '點亮溫馨小屋', cheer: '爸爸媽媽抱抱！', colors: ['#f472b6', '#fb7185', '#fde047'], focus: '聲母 ㄅㄆㄇㄈ・生活識字 4 字', floatUp: true },
  k2_L2: { action: '召喚快樂動物', cheer: '動物朋友嗨！', colors: ['#34d399', '#fb923c', '#fde047'], focus: '聲母 ㄉㄊㄋㄌ・動物與動作詞', floatUp: true },
  k2_L3: { action: '開啟汪喵派對', cheer: '汪汪喵喵！', colors: ['#38bdf8', '#fb7185', '#fde047'], focus: '聲母 ㄍㄎㄏ・日常核心字彙', floatUp: true },
  k2_L4: { action: '點亮小雞果園', cheer: '啾啾開心唱！', colors: ['#facc15', '#fb7185', '#4ade80'], focus: '聲母 ㄐㄑㄒ・數量與食物字', floatUp: true },
  k2_L5: { action: '點亮太陽山水', cheer: '陽光亮晶晶！', colors: ['#fde047', '#38bdf8', '#4ade80'], focus: '翹舌音 ㄓㄔㄕㄖ・自然象形字', floatUp: true },
  k2_L6: { action: '點亮森林數數', cheer: '一二三四五！', colors: ['#10b981', '#fde047', '#38bdf8'], focus: '平舌音 ㄗㄘㄙ・數字與時間字', floatUp: true },
  k2_L7: { action: '點亮星夜月光', cheer: '晚安小綿羊！', colors: ['#818cf8', '#f472b6', '#fde047'], focus: '介音 ㄧㄨㄩ・動物與情感字', floatUp: true },
  k2_L8: { action: '點亮識字神樹', cheer: '識字小狀元！', colors: ['#fb7185', '#fde047', '#4ade80'], focus: '韻母總合拼讀・幼小銜接核心字', floatUp: true },
  k2_L9: { action: '啟動彩虹蔬果車', cheer: '蔬果交通嘟嘟！', colors: ['#fb7185', '#facc15', '#4ade80'], focus: '生活繪本識字・蔬果交通大發現', floatUp: true },
  k2_L10: { action: '敲響彩虹音樂橋', cheer: '聲調真好聽！', colors: ['#f472b6', '#38bdf8', '#fde047'], focus: '四聲與輕聲專精・聲調辨音派對', floatUp: true },
  k2_L11: { action: '開動雙拼火車', cheer: '雙拼火車出發！', colors: ['#38bdf8', '#fde047', '#f472b6'], focus: '結合韻 ㄧㄚ・ㄨㄚ・ㄩㄝ 與生活字', floatUp: true },
  k2_L12: { action: '點亮四季彩虹', cheer: '天氣兒歌真好聽！', colors: ['#60a5fa', '#fde047', '#4ade80'], focus: '天氣自然字 風・雨・雲・電 與兒歌', floatUp: true },
  g1_L1: { action: '小船乘風破浪', cheer: '乘風破浪！', colors: ['#38bdf8', '#0ea5e9', '#fde047'], focus: '字音字形・彎彎的月兒與小船比喻', floatUp: false },
  g1_L2: { action: '綻放彩虹手印', cheer: '五彩手印！', colors: ['#fb7185', '#facc15', '#c084fc'], focus: '部首辨析・手印變花朵創意造句', floatUp: true },
  g1_L3: { action: '吹出七彩泡泡', cheer: '泡泡飛高高！', colors: ['#38bdf8', '#c084fc', '#f472b6'], focus: '前後鼻音・量詞與動態語詞運用', floatUp: true },
  g1_L4: { action: '呼喚山谷回音', cheer: '你好～你好～！', colors: ['#4ade80', '#38bdf8', '#fde047'], focus: '禮貌對話・山谷回音課文理解', floatUp: true },
  g1_L5: { action: '啟動星際飛碟', cheer: '星際好朋友！', colors: ['#a855f7', '#38bdf8', '#fde047'], focus: '形近字訂正・想像力閱讀推論', floatUp: true },
  g1_L6: { action: '小金魚吐泡泡', cheer: '游來游去真開心！', colors: ['#fb923c', '#38bdf8', '#fde047'], focus: '動作疊詞・池塘生態情境理解', floatUp: true },
  g1_L7: { action: '施放迎春煙火', cheer: '新年快樂！', colors: ['#ef4444', '#fde047', '#fb923c'], focus: '節慶吉祥話・過年習俗閱讀統整', floatUp: true },
  g1_L8: { action: '點亮天空摩天輪', cheer: '嘉年華開演！', colors: ['#f472b6', '#38bdf8', '#fde047'], focus: '統整活動・注音變調與量詞王國', floatUp: true },
  g1_L9: { action: '翻開櫻花童詩書', cheer: '童詩魔法書！', colors: ['#fb7185', '#c084fc', '#4ade80'], focus: '閱讀樂園・童詩想像與疊字魔法', floatUp: true },
  g1_L10: { action: '召喚標點精靈', cheer: '標點完整句滿分！', colors: ['#818cf8', '#f472b6', '#fde047'], focus: '標點符號 ，。！？ 與完整句造句', floatUp: true },
  g1_L11: { action: '點亮部首森林', cheer: '自然部首大發現！', colors: ['#34d399', '#fde047', '#38bdf8'], focus: '核心部首 木・氵・扌・口・艸 辨義', floatUp: true },
  g2_L7: { action: '小兔森林跳躍', cheer: '活力滿滿！', colors: ['#4ade80', '#fb923c', '#fde047'], focus: '寓言成語・守株待兔寓意推論', floatUp: false },
  g2_L8: { action: '閃耀森林金角', cheer: '金角閃閃發光！', colors: ['#fde047', '#38bdf8', '#4ade80'], focus: '多音字辨析・角色心情轉折理解', floatUp: true },
  g2_L9: { action: '點亮國王皇冠', cheer: '智慧金皇冠！', colors: ['#facc15', '#ef4444', '#38bdf8'], focus: '部首組字・故事因果邏輯判斷', floatUp: false },
  g2_L10: { action: '微風吹拂牧場', cheer: '春暖花開真舒服！', colors: ['#4ade80', '#fde047', '#38bdf8'], focus: '四字語詞・季節景物描寫修辭', floatUp: true },
  g2_L11: { action: '品嚐幸福湯圓', cheer: '團圓甜在心！', colors: ['#f472b6', '#fde047', '#fb7185'], focus: '記事寫作重點・家庭溫暖情感理解', floatUp: true },
  g2_L12: { action: '點亮彩虹瀑布', cheer: '大自然真奇妙！', colors: ['#ef4444', '#fde047', '#38bdf8', '#4ade80'], focus: '譬喻與擬人修辭・自然觀察素養', floatUp: true },
  g2_L13: { action: '啟動鐘樓魔法陣', cheer: '多音標點全過關！', colors: ['#38bdf8', '#facc15', '#a855f7'], focus: '語文天地・多音字與標點魔法城', floatUp: true },
  g2_L14: { action: '拉開寓言紅布幕', cheer: '成語劇場開演！', colors: ['#ef4444', '#facc15', '#4ade80'], focus: '閱讀素養・成語寓言與配音劇場', floatUp: true },
  g2_L15: { action: '綻放修辭水晶花', cheer: '譬喻擬人超生動！', colors: ['#f472b6', '#c084fc', '#38bdf8'], focus: '寫作修辭・譬喻擬人與排比工坊', floatUp: true },
  g2_L16: { action: '點亮偵探放大鏡', cheer: '真相只有一個！', colors: ['#6366f1', '#fde047', '#38bdf8'], focus: '邏輯關聯詞・小小偵探閱讀破案', floatUp: true },
};

const K2_TYPE_TO_MODE = {
  k2_dart: 'dart',
  k2_bubble: 'bubble_pop',
  k2_spell: 'alchemy',
  k2_claw: 'claw',
  k2_fish: 'fish',
  k2_feed: 'feed',
  k2_match: 'memory',
  k2_mole: 'mole',
  k2_chest: 'chest_lock',
};

function assignArcadeModes(questions) {
  const used = new Set();
  const deferred = [];

  // Pass 1: Assign signature primary modes
  questions.forEach((q, idx) => {
    let mode = null;
    if (
      q.type === 'fill_blank' || q.type === 'sort_bucket' || q.type === 'link_pair' || q.type === 'char_morph' ||
      q.type === 'word_bridge' || q.type === 'magic_mirror' || q.type === 'story_theater' ||
      q.type === 'dragon_boat' || q.type === 'sky_lantern' || q.type === 'treasure_compass' || q.type === 'monster_chef'
    ) {
      mode = q.type;
    } else if (K2_TYPE_TO_MODE[q.type]) {
      mode = K2_TYPE_TO_MODE[q.type];
    } else if (q.type === 'k2_sound') {
      mode = !used.has('dart') ? 'dart' : 'bubble_pop';
    } else if (q.type === 'k2_bridge') {
      mode = !used.has('fish') ? 'fish' : 'feed';
    } else if (q.type === 'memory') {
      mode = 'memory';
    } else if (q.type === 'train') {
      mode = 'train';
    } else if (q.type === 'judge') {
      mode = 'judge';
    } else if (q.type === 'typo') {
      const typoOrder = Math.random() < 0.5 ? ['mole', 'typo_laser'] : ['typo_laser', 'mole'];
      if (!used.has(typoOrder[0])) mode = typoOrder[0];
      else if (!used.has(typoOrder[1])) mode = typoOrder[1];
      else mode = typoOrder[idx % 2];
    } else if (q.type === 'alchemy') {
      if (!used.has('alchemy')) mode = 'alchemy';
      else deferred.push(q);
    } else if (q.type === 'bubble') {
      const bOrder = Math.random() < 0.5 ? ['dart', 'bubble_pop'] : ['bubble_pop', 'dart'];
      if (!used.has(bOrder[0])) mode = bOrder[0];
      else if (!used.has(bOrder[1])) mode = bOrder[1];
      else deferred.push(q);
    } else {
      deferred.push(q);
    }

    if (mode) {
      q._arcadeMode = mode;
      used.add(mode);
    }
  });

  // Pass 2: Assign deferred questions with randomized cabinet variety
  const sortedDeferred = [...deferred].sort((a, b) => {
    const maxA = Math.max(0, ...(a.options || []).map((o) => stripDisplayEmojis(o).length));
    const maxB = Math.max(0, ...(b.options || []).map((o) => stripDisplayEmojis(o).length));
    return maxB - maxA;
  });

  sortedDeferred.forEach((q, dIdx) => {
    const maxLen = Math.max(0, ...(q.options || []).map((o) => stripDisplayEmojis(o).length));
    let pool;
    if (q.type === 'bubble') {
      pool = shuffle(['dart', 'bubble_pop', 'claw', 'fish', 'chest_lock', 'feed']);
    } else if (maxLen > 5) {
      pool = shuffle(['claw', 'fish', 'feed', 'chest_lock']);
    } else {
      pool = shuffle(['claw', 'fish', 'feed', 'chest_lock', 'mole', 'bubble_pop', 'dart']);
    }
    let picked = pool.find((m) => !used.has(m));
    if (!picked) {
      picked = pool[dIdx % pool.length];
    }
    q._arcadeMode = picked;
    used.add(picked);
  });

  // Prevent adjacent identical modes in any session
  for (let i = 1; i < questions.length; i++) {
    const q = questions[i];
    if (q._arcadeMode === questions[i - 1]._arcadeMode) {
      const swapIdx = questions.findIndex(
        (other, j) => j > i && other._arcadeMode !== q._arcadeMode && other._arcadeMode !== questions[i - 1]._arcadeMode
      );
      if (swapIdx !== -1) {
        [questions[i], questions[swapIdx]] = [questions[swapIdx], questions[i]];
      }
    }
  }

  questions.forEach((q) => {
    const m = q._arcadeMode || 'claw';
    const meta = HERO_STAGE_META[m] || HERO_STAGE_META.claw;
    if (q.type === 'typo' && m === 'mole') {
      q._arcadeBadge = '抓錯字打地鼠';
    } else {
      q._arcadeBadge = meta.badge;
    }
  });

  return questions;
}

class ChineseAdventureApp {
  constructor() {
    this.sound = new SoundEngine();
    this.fx = new FXEngine('fx-canvas');
    this.state = this.loadState();
    this.sound.autoRead = this.state.autoRead;
    this.sound.gradeMode = this.state.grade || 'g1';
    this.sound.slowSpeechOverride = this.state.slowVoice;

    this.view = 'hub'; // hub | study | custom_picker | play | victory | gacha | report
    this.activeLesson = null;
    this.hoverLesson = null;
    this.session = null;
    this.customSelectedIds = new Set();
    this.gachaFilter = 'all';
    this._ultCutInData = null;
    this._ultCutInTimer = null;
    this._fxTimer = null;
    this._flowSeq = 0;
    this._autoAdvanceTimer = null;
    this._bufferReadyTimer = null;
    this._lastHoverSfxAt = 0;

    // Live UI indicator whenever voice starts/finishes speaking
    this.sound.onSpeakStateChange = (speaking) => {
      document.body.classList.toggle('is-voice-speaking', speaking);
      const spkBtn = document.getElementById('btn-speak-now');
      if (spkBtn) spkBtn.classList.toggle('speaking-pulse', speaking);
      const pill = document.getElementById('voice-sync-status');
      if (pill && !speaking && this.session && this.session.answered && !this.session.feedbackPaused) {
        pill.classList.add('done-speaking');
        pill.innerHTML = `<span class="voice-dot done"></span><span>講解完成・即將前往下一關</span>`;
      }
    };

    this.canvas = document.getElementById('world3d');
    this.world = new World3DEngine(this.canvas);
    this.world.setPet(this.state.equippedPet);

    this.mountStaticHudIcons();
    this.bindGlobalKeys();
    this.bindStageInteractive();
    this.syncSky(this.getHubSky());
    this.world.setScene(this.state.grade === 'g2' ? 'hub_g2' : 'hub_g1');
    this.render();
  }

  mountStaticHudIcons() {
    const crestEl = document.getElementById('hud-brand-crest');
    if (crestEl) crestEl.innerHTML = iconBrandCrest();
    const coinEl = document.getElementById('hud-coin-icon');
    if (coinEl) coinEl.innerHTML = iconGoldCoin(22);
    const gemEl = document.getElementById('hud-gem-icon');
    if (gemEl) gemEl.innerHTML = iconStarGem(22);
  }

  getCurrentLessonId() {
    if (this.view === 'hub' && this.hoverLesson) return this.hoverLesson.id;
    if (this.view === 'study' && this.activeLesson) return this.activeLesson.id;
    if ((this.view === 'play' || this.view === 'victory') && this.session) {
      if (LESSON_FX_CONFIG[this.session.id]) return this.session.id;
      const q = this.session.questions && this.session.questions[this.session.index];
      const m = q && q.id && q.id.match(/^((?:k2|g[12])_L\d+)/);
      if (m && LESSON_FX_CONFIG[m[1]]) return m[1];
    }
    return null;
  }

  triggerLessonFX(lessonId, x, y, intensity = 1) {
    try {
      const cfg = LESSON_FX_CONFIG[lessonId] || {
        cheer: '奇幻星光！',
        colors: ['#fde047', '#38bdf8', '#fb7185'],
        floatUp: true,
      };
      const safeX = Number.isFinite(x) ? x : window.innerWidth * 0.5;
      const safeY = Number.isFinite(y) ? y : window.innerHeight * 0.4;
      this.sound.playLessonSFX(lessonId);
      this.fx.multiRipple(safeX, safeY, cfg.colors);
      this.fx.emojiBurst(safeX, safeY, cfg.colors, Math.round(14 * intensity), cfg.floatUp);
      this.fx.confettiBurst(safeX, safeY, Math.round(20 * intensity));
      this.fx.floatText(safeX, safeY - 18, cfg.cheer, cfg.colors[0]);
      if (this.view !== 'play') {
        this.world.spawnBurst([0, 0.25, 0.55], Math.round(22 * intensity), cfg.colors);
      }

      const stageWrap = document.getElementById('stage-3d-wrap');
      if (stageWrap && this.view !== 'play') {
        stageWrap.classList.remove('stage-light-flash');
        void stageWrap.offsetWidth;
        stageWrap.classList.add('stage-light-flash');
      }
    } catch (_) {}
  }

  bindStageInteractive() {
    const stageWrap = document.getElementById('stage-3d-wrap');
    const bgArt = document.getElementById('stage-bg-art');
    if (!stageWrap) return;

    stageWrap.addEventListener('pointermove', (e) => {
      if (!bgArt) return;
      const r = stageWrap.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      const ny = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
      bgArt.style.setProperty('--stage-tx', `${(-nx * 10).toFixed(1)}px`);
      bgArt.style.setProperty('--stage-ty', `${(-ny * 7).toFixed(1)}px`);
    });

    stageWrap.addEventListener('pointerleave', () => {
      if (!bgArt) return;
      bgArt.style.setProperty('--stage-tx', '0px');
      bgArt.style.setProperty('--stage-ty', '0px');
    });

    stageWrap.addEventListener('click', (e) => {
      if (this.view === 'gacha' || this.view === 'play') return;
      if (e.target.closest('#btn-stage-pet') || e.target.closest('#btn-pixar-actor') || e.target.closest('#btn-stage-fx')) return;
      const lid = this.getCurrentLessonId();
      if (lid) {
        this.triggerLessonFX(lid, e.clientX, e.clientY, 1);
      } else {
        this.sound.playSparkleBurst();
        this.fx.multiRipple(e.clientX, e.clientY, ['#fde047', '#38bdf8', '#fb7185']);
        this.fx.confettiBurst(e.clientX, e.clientY, 26);
      }
    });
  }

  getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  ensureDailyProgress() {
    const today = this.getTodayKey();
    if (!this.state.dailyProgress || this.state.dailyProgress.date !== today) {
      this.state.dailyProgress = { date: today, cleared: 0, claimed: false };
    }
    return this.state.dailyProgress;
  }

  setChallengeMode(enabled) {
    this.sound.playTap();
    this.state.challengeMode = Boolean(enabled);
    this.saveState();
    this.render();
  }

  claimDailyReward() {
    const dp = this.ensureDailyProgress();
    if (dp.claimed || dp.cleared < 3) return;
    dp.claimed = true;
    this.state.coins += 60;
    this.state.gems += 3;
    this.sound.playVictory();
    this.fx.confettiBurst(window.innerWidth * 0.5, window.innerHeight * 0.35, 65);
    this.fx.floatText(window.innerWidth * 0.5, window.innerHeight * 0.3, '每日大寶箱 +60 金幣 +3 寶石！', '#f59e0b');
    this.saveState();
    this.render();
  }

  unlockAchievement(id, newlyList = null) {
    if (!this.state.achievements) this.state.achievements = [];
    if (this.state.achievements.includes(id)) return false;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return false;
    this.state.achievements.push(id);
    this.state.coins += def.reward;
    if (Array.isArray(newlyList)) newlyList.push(def);
    return true;
  }

  loadState() {
    const fallback = {
      grade: 'g1',
      coins: 60,
      gems: 3,
      stars: {},
      unlockedPets: ['shiba'],
      equippedPet: 'shiba',
      petStars: { shiba: 1 },
      gachaPity: 0,
      mistakes: {},
      bestCombo: 0,
      totalAnswered: 0,
      totalCorrect: 0,
      skillStats: {},
      recentQuestionIds: {},
      seenQuestionIds: {},
      lessonPlays: {},
      achievements: [],
      modeClears: {},
      dailyProgress: null,
      challengeMode: false,
      autoRead: true,
      slowVoice: null, // null = auto slow for K2 (0.78x) & clear G1 (0.86x), true = force slow, false = normal
      showZhuyin: true,
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('chinese_3d_final_exam_v1');
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      const merged = { ...fallback, ...parsed };
      if (!['k2', 'g1', 'g2'].includes(merged.grade)) merged.grade = 'g1';
      if (!merged.petStars || typeof merged.petStars !== 'object') merged.petStars = { shiba: 1 };
      (merged.unlockedPets || []).forEach((pid) => {
        if (!merged.petStars[pid]) merged.petStars[pid] = 1;
      });
      if (typeof merged.gachaPity !== 'number' || merged.gachaPity < 0) merged.gachaPity = 0;
      if (merged.slowVoice !== true && merged.slowVoice !== false) merged.slowVoice = null;
      if (!merged.skillStats || typeof merged.skillStats !== 'object') merged.skillStats = {};
      if (!merged.recentQuestionIds || typeof merged.recentQuestionIds !== 'object') merged.recentQuestionIds = {};
      if (!merged.seenQuestionIds || typeof merged.seenQuestionIds !== 'object') merged.seenQuestionIds = {};
      if (!merged.lessonPlays || typeof merged.lessonPlays !== 'object') merged.lessonPlays = {};
      if (!Array.isArray(merged.achievements)) merged.achievements = [];
      if (!merged.modeClears || typeof merged.modeClears !== 'object') merged.modeClears = {};
      if (merged.mistakes && typeof merged.mistakes === 'object') {
        const canonical = {};
        [
          ...K2_LESSONS.flatMap((l) => l.questions),
          ...K2_BOSS_EXTRAS,
          ...GRADE1_LESSONS.flatMap((l) => l.questions),
          ...GRADE1_BOSS_EXTRAS,
          ...GRADE2_LESSONS.flatMap((l) => l.questions),
          ...GRADE2_BOSS_EXTRAS,
        ].forEach((q) => { canonical[q.id] = q; });
        Object.keys(merged.mistakes).forEach((qid) => {
          if (canonical[qid]) merged.mistakes[qid] = { ...canonical[qid] };
        });
      }
      return merged;
    } catch (_) {
      return fallback;
    }
  }

  getQuestionGrade(q = null) {
    const qid = (q && q.id) || '';
    if (qid.startsWith('k2_')) return 'k2';
    if (qid.startsWith('g1_')) return 'g1';
    if (qid.startsWith('g2_')) return 'g2';
    return this.state.grade || 'g1';
  }

  syncVoiceProfile(q = null) {
    const effGrade = this.getQuestionGrade(q);
    this.sound.gradeMode = effGrade;
    this.sound.slowSpeechOverride = this.state.slowVoice;
    return effGrade;
  }

  toggleSlowVoice() {
    this.syncVoiceProfile(this.session && this.session.questions ? this.session.questions[this.session.index] : null);
    const activeNow = this.sound.isSlowSpeechActive();
    this.state.slowVoice = !activeNow;
    this.sound.slowSpeechOverride = this.state.slowVoice;
    this.sound.playPop();
    this.saveState();
    this.render();
    this.sound.speak(this.state.slowVoice ? '已開啟慢速清楚導讀！' : '已切換為一般語速導讀！');
  }

  getPetStarRank(petId) {
    if (!this.state.petStars) this.state.petStars = {};
    return Math.max(1, Math.min(5, this.state.petStars[petId] || 1));
  }

  saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (_) {}
  }

  fmtText(text, q = null) {
    if (!text) return '';
    const cleaned = stripDisplayEmojis(text);
    let exclude = (q && q.excludeChars) || '';
    if (q && q.type === 'bubble') {
      exclude += (q.targetHighlight || '') + ((q.prompt || '').match(/[「『]([^」』]+)[」』]/g) || []).join('');
    }
    return annotateZhuyin(cleaned, this.state.showZhuyin, exclude);
  }

  getLessons(grade = this.state.grade) {
    if (grade === 'k2') return K2_LESSONS;
    return grade === 'g1' ? GRADE1_LESSONS : GRADE2_LESSONS;
  }

  getBossExtras(grade = this.state.grade) {
    if (grade === 'k2') return K2_BOSS_EXTRAS;
    return grade === 'g1' ? GRADE1_BOSS_EXTRAS : GRADE2_BOSS_EXTRAS;
  }

  getHubSky() {
    if (this.state.grade === 'k2') return ['#fdf2f8', '#fce7f3', '#fffbeb'];
    return this.state.grade === 'g1'
      ? ['#e0f2fe', '#bae6fd', '#fefce8']
      : ['#ecfdf5', '#d1fae5', '#fffbeb'];
  }

  syncSky([top, mid, bot]) {
    const r = document.documentElement.style;
    r.setProperty('--sky-top', top);
    r.setProperty('--sky-mid', mid);
    r.setProperty('--sky-bot', bot);
  }

  bumpCoinChip() {
    const el = document.getElementById('hud-coins-chip') || document.getElementById('play-coins-chip');
    if (!el) return;
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
    setTimeout(() => el.classList.remove('bump'), 260);
  }

  showDopaminePopup({ coinGain, isFever, chestStep, praise }) {
    const layer = document.getElementById('play-toast-layer') || document.getElementById('dopamine-fx-layer');
    if (!layer) return;
    if (this._fxTimer) clearTimeout(this._fxTimer);
    layer.innerHTML = `
      <div class="coin-burst-pop">${iconGoldCoin(22)} <span>${escapeHtml(praise)} +${coinGain} 金幣${isFever ? '（雙倍火力）' : ''}</span></div>
      ${chestStep ? `<div class="chest-toast-banner">${iconMilestoneChest(true, false, 24)} <span>第 ${chestStep} 關寶箱開啟！額外 +15 金幣 ＆ +1 寶石</span></div>` : ''}
    `;
    this._fxTimer = setTimeout(() => {
      if (layer) layer.innerHTML = '';
    }, chestStep ? 2400 : 1650);
  }

  scrollFeedbackIntoView() {
    requestAnimationFrame(() => {
      const target = document.getElementById('feedback-zone') || document.getElementById('train-retry-msg');
      if (target && typeof target.scrollIntoView === 'function') {
        const rect = target.getBoundingClientRect();
        if (rect.bottom > window.innerHeight - 8 || rect.top < 0) {
          target.scrollIntoView({ behavior: 'auto', block: 'nearest' });
        }
      }
    });
  }

  clearAutoTimers() {
    this._flowSeq++;
    if (this._autoAdvanceTimer) {
      clearTimeout(this._autoAdvanceTimer);
      this._autoAdvanceTimer = null;
    }
    if (this._bufferReadyTimer) {
      clearTimeout(this._bufferReadyTimer);
      this._bufferReadyTimer = null;
    }
  }

  // Wait for BOTH a minimum comfortable visual duration AND full completion of speech (never cutting off voice!)
  scheduleVoiceAwareFlow(speechPromise, minVisualMs, afterSpeechGraceMs, onReady) {
    const token = ++this._flowSeq;
    const pSpeech = Promise.resolve(speechPromise).catch(() => ({ completed: true }));
    const pMin = sleepMs(minVisualMs);

    Promise.all([pSpeech, pMin]).then(([res]) => {
      if (token !== this._flowSeq) return;
      if (res && res.completed === false) return;
      const grace = this.state.autoRead ? afterSpeechGraceMs : 120;
      this._autoAdvanceTimer = setTimeout(() => {
        this._autoAdvanceTimer = null;
        if (token !== this._flowSeq) return;
        onReady();
      }, grace);
    });
  }

  bindGlobalKeys() {
    window.addEventListener('keydown', (e) => {
      if (this.view !== 'play' || !this.session) return;
      if (e.key === 'Enter' || e.key === ' ') {
        if (this.session.finaleBuffer) {
          e.preventDefault();
          this.finishSession();
          return;
        }
        if (this.session.stageBuffer) {
          e.preventDefault();
          this.enterActiveStage();
          return;
        }
        if (this.session.answered) {
          e.preventDefault();
          this.nextQuestion();
          return;
        }
      }
      if (!this.session.answered && !this.session.stageBuffer && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const btns = document.querySelectorAll('[data-opt-idx]');
        if (btns[idx]) btns[idx].click();
      }
    });
  }

  switchGrade(g) {
    this.clearAutoTimers();
    this.sound.playTap();
    this.sound.stopSpeak();
    this.state.grade = g;
    this.hoverLesson = null;
    this.saveState();
    this.view = 'hub';
    this.syncSky(this.getHubSky());
    this.world.fever = false;
    document.body.classList.remove('fever-active');
    this.world.setScene(g === 'g2' ? 'hub_g2' : 'hub_g1');
    this.render();
  }

  goHub() {
    this.clearAutoTimers();
    this.fx.clear();
    this.sound.playTap();
    this.sound.stopSpeak();
    this.view = 'hub';
    this.hoverLesson = null;
    this.session = null;
    this.world.fever = false;
    document.body.classList.remove('fever-active');
    this.syncSky(this.getHubSky());
    this.world.setScene(this.state.grade === 'g2' ? 'hub_g2' : 'hub_g1');
    this.world.setPet(this.state.equippedPet);
    this.render();
  }

  scrollToStage() {
    try {
      if (typeof window !== 'undefined' && window.scrollY > 40) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    } catch (_) {}
  }

  findAnyLesson(lessonId) {
    return [...K2_LESSONS, ...GRADE1_LESSONS, ...GRADE2_LESSONS].find((l) => l.id === lessonId) || null;
  }

  openStudy(lessonId) {
    const lesson = this.findAnyLesson(lessonId);
    if (!lesson) return;
    this.clearAutoTimers();
    this.sound.playPop();
    this.activeLesson = lesson;
    this.view = 'study';
    this.syncSky(lesson.sky);
    this.world.setScene(lesson.scene);
    this.render();
    this.scrollToStage();
    if (this.state.autoRead) {
      const msg = lesson.id.startsWith('k2_')
        ? `${lesson.code}，點選大圖卡，聽注音認識國字喔！`
        : `${lesson.code}，${stripDisplayEmojis(lesson.title)}，重點字詞導讀！點選字卡可以聽發音喔！`;
      this.sound.speak(msg);
    }
  }

  selectRandomizedLessonQuestions(lesson, targetCount = 9) {
    const pool = [...(lesson.questions || [])];
    const count = Math.min(targetCount, pool.length);
    const lastIds = (this.state.recentQuestionIds && this.state.recentQuestionIds[lesson.id]) || [];
    const lastSet = new Set(lastIds);
    const seenSet = new Set((this.state.seenQuestionIds && this.state.seenQuestionIds[lesson.id]) || []);
    const isChallenge = Boolean(this.state.challengeMode);
    const NEW_TYPES = new Set(['fill_blank', 'sort_bucket', 'link_pair', 'char_morph', 'word_bridge', 'magic_mirror', 'story_theater']);
    const HARD_TYPES = new Set(['char_morph', 'fill_blank', 'sort_bucket', 'link_pair', 'word_bridge', 'magic_mirror', 'story_theater', 'typo', 'train']);

    // Prioritize unseen -> not-in-last-run -> rest, each independently shuffled!
    const scoreBucket = (q) => {
      let tier = 0;
      if (!seenSet.has(q.id)) tier = 0;
      else if (!lastSet.has(q.id)) tier = 1;
      else tier = 2;
      if (isChallenge && (q.tier === 'challenge' || q.story || HARD_TYPES.has(q.type))) {
        tier -= 0.6;
      }
      return tier;
    };

    const ordered = shuffle(pool).sort((a, b) => scoreBucket(a) - scoreBucket(b));
    const picked = [];
    const pickedIds = new Set();
    const typeCounts = {};

    const addQ = (q) => {
      if (!q || pickedIds.has(q.id) || picked.length >= count) return false;
      picked.push(q);
      pickedIds.add(q.id);
      typeCounts[q.type] = (typeCounts[q.type] || 0) + 1;
      return true;
    };

    // 1. Guarantee 3-4 distinct flexible tactile mechanics (prioritizing brand-new Nano Banana stages when available)
    const nanoTypes = shuffle(['word_bridge', 'magic_mirror', 'story_theater']);
    const tactileTypes = shuffle(['fill_blank', 'sort_bucket', 'link_pair', 'char_morph']);
    const newTypeOrder = [...nanoTypes, ...tactileTypes];
    let newPicked = 0;
    for (const nt of newTypeOrder) {
      if (newPicked >= 4) break;
      const cand = ordered.find((q) => q.type === nt && !pickedIds.has(q.id));
      if (cand && addQ(cand)) newPicked++;
    }

    // 2. Guarantee at least 1 challenge / reading comprehension question
    if (!picked.some((q) => q.tier === 'challenge' || q.story)) {
      const chCand = ordered.find((q) => (q.tier === 'challenge' || q.story) && !pickedIds.has(q.id));
      if (chCand) addQ(chCand);
    }

    // 3. Fill remaining slots prioritizing fresh/unseen & diverse types (max 2 per type on pass 1)
    for (const q of ordered) {
      if (picked.length >= count) break;
      if (pickedIds.has(q.id)) continue;
      if ((typeCounts[q.type] || 0) >= 2) continue;
      if (NEW_TYPES.has(q.type) && newPicked >= 4) continue;
      if (addQ(q) && NEW_TYPES.has(q.type)) newPicked++;
    }

    // 4. Fill any remaining slots if strict diversity cap left room
    for (const q of ordered) {
      if (picked.length >= count) break;
      addQ(q);
    }

    // 5. Randomize order while placing a thrilling finale challenge at the end in standard mode
    let finale = null;
    if (!isChallenge) {
      const challengeCands = shuffle(picked.filter((q) => (q.tier === 'challenge' || q.story) && q.id !== lastIds[lastIds.length - 1]));
      finale = challengeCands[0] || shuffle(picked.filter((q) => q.tier === 'challenge' || q.story))[0] || null;
    }

    let body = finale ? picked.filter((q) => q.id !== finale.id) : [...picked];
    body = shuffle(body);

    // Guarantee first question is NEVER the same as last run's first question
    if (lastIds.length > 0 && body.length > 1 && body[0].id === lastIds[0]) {
      const swapIdx = 1 + Math.floor(Math.random() * (body.length - 1));
      [body[0], body[swapIdx]] = [body[swapIdx], body[0]];
    }

    let finalList = finale ? [...body, finale] : body;

    // Guarantee overall sequence is never identical to last run
    if (lastIds.length === finalList.length && finalList.every((q, i) => q.id === lastIds[i]) && finalList.length > 2) {
      [finalList[0], finalList[1]] = [finalList[1], finalList[0]];
    }

    const prepared = finalList.map((q) => this.prepareQuestion(q));
    if (prepared.length > 0) {
      prepared[prepared.length - 1]._isCrownFinale = true;
    }

    if (!this.state.recentQuestionIds) this.state.recentQuestionIds = {};
    this.state.recentQuestionIds[lesson.id] = prepared.map((q) => q.id);
    this.saveState();

    return prepared;
  }

  startLesson(lessonId) {
    const lesson = this.findAnyLesson(lessonId);
    if (!lesson) return;
    this.sound.playPop();
    this.activeLesson = lesson;
    const questions = this.selectRandomizedLessonQuestions(lesson, 9);
    const prevPlays = (this.state.lessonPlays && this.state.lessonPlays[lesson.id]) || 0;
    this.launchSession({
      id: lesson.id,
      lessonId: lesson.id,
      title: `${lesson.code}・${stripDisplayEmojis(lesson.title)}`,
      scene: lesson.scene,
      sky: lesson.sky,
      isBoss: false,
      isMistakeMode: false,
      isReplay: prevPlays > 0,
      isChallengeMode: Boolean(this.state.challengeMode),
      questions,
    });
  }

  startBossBattle() {
    this.sound.playFever();
    const g = this.state.grade;
    const lessons = this.getLessons(g);
    const perLessonPool = [];
    lessons.forEach((l) => {
      const picked = shuffle(l.questions).slice(0, 1);
      perLessonPool.push(...picked);
    });
    const extraCount = g === 'k2' ? 4 : g === 'g1' ? 5 : 6;
    const extras = shuffle(this.getBossExtras(g)).slice(0, extraCount);
    const combined = shuffle([...perLessonPool, ...extras]).slice(0, 12).map((q) => this.prepareQuestion(q));
    if (combined.length > 0) combined[combined.length - 1]._isCrownFinale = true;
    const bossTitle = g === 'k2'
      ? '幼兒中班總複習・識字小狀元挑戰'
      : g === 'g1'
        ? '一年級總複習・星際魔王決戰'
        : '二年級總複習・奇幻魔王決戰';

    this.launchSession({
      id: `boss_${g}`,
      title: bossTitle,
      scene: 'boss',
      sky: ['#ffe4e6', '#fecdd3', '#fef9c3'],
      isBoss: true,
      isMistakeMode: false,
      isChallengeMode: Boolean(this.state.challengeMode),
      questions: combined,
    });
  }

  openCustomPicker() {
    this.clearAutoTimers();
    this.sound.playTap();
    this.customSelectedIds = new Set(this.getLessons().map((l) => l.id));
    this.view = 'custom_picker';
    this.render();
    this.scrollToStage();
  }

  startCustomSession() {
    const chosen = this.getLessons().filter((l) => this.customSelectedIds.has(l.id));
    if (!chosen.length) return;
    this.sound.playPop();
    const pool = [];
    chosen.forEach((l) => { pool.push(...l.questions); });
    const questions = shuffle(pool).slice(0, Math.min(10, pool.length)).map((q) => this.prepareQuestion(q));
    if (questions.length > 0) questions[questions.length - 1]._isCrownFinale = true;
    this.launchSession({
      id: `custom_${this.state.grade}`,
      title: `自選課次特訓（共 ${chosen.length} 課）`,
      scene: chosen[0].scene,
      sky: chosen[0].sky,
      isBoss: false,
      isMistakeMode: false,
      isChallengeMode: Boolean(this.state.challengeMode),
      questions,
    });
  }

  getGradeMistakes() {
    const prefix = this.state.grade + '_';
    return Object.values(this.state.mistakes).filter((q) => q && q.id && q.id.startsWith(prefix));
  }

  startMistakeReview() {
    const list = this.getGradeMistakes();
    if (!list.length) return;
    this.sound.playPop();
    const questions = shuffle(list).slice(0, 10).map((q) => this.prepareQuestion(q));
    this.launchSession({
      id: `mistake_${this.state.grade}`,
      title: '弱點錯題黃金修練',
      scene: 'boss',
      sky: ['#e0f2fe', '#d1fae5', '#fef9c3'],
      isBoss: false,
      isMistakeMode: true,
      isChallengeMode: false,
      questions,
    });
  }

  prepareQuestion(raw) {
    const q = JSON.parse(JSON.stringify(raw));
    q._hintShown = false;
    q._eliminatedOpts = [];
    if (q.options) {
      q.shuffledOptions = shuffle(q.options);
    }
    if (q.type === 'train' && q.answerOrder) {
      let shuf = shuffle(q.answerOrder);
      if (shuf.join('|') === q.answerOrder.join('|') && shuf.length > 1) {
        [shuf[0], shuf[1]] = [shuf[1], shuf[0]];
      }
      q.poolCarriages = shuf.map((text, idx) => ({ id: idx, text, used: false }));
      q.hooked = [];
      q.trainRetries = 0;
      q.trainRetryMsg = '';
    }
    if (q.type === 'typo') {
      q.caughtBug = false;
      q.wrongTaps = 0;
    }
    if ((q.type === 'memory' || q.type === 'k2_match') && Array.isArray(q.pairs)) {
      const cards = [];
      q.pairs.forEach((pair, pIdx) => {
        const pairHanziObj = pair.find((s) => s && typeof s === 'object' && s.hanzi);
        const pairWord = pairHanziObj ? pairHanziObj.hanzi : '';
        pair.forEach((side, sIdx) => {
          const uid = `${pIdx}_${sIdx}`;
          if (side && typeof side === 'object') {
            if (side.hanzi) {
              cards.push({ uid, pairId: pIdx, kind: 'k2_hanzi', hanzi: side.hanzi, tts: side.tts || side.hanzi, flipped: false, matched: false, mismatch: false });
            } else {
              cards.push({ uid, pairId: pIdx, kind: 'k2_pic_zy', pairWord, zy: side.zy || '', tts: side.tts || side.zy || '', flipped: false, matched: false, mismatch: false });
            }
          } else {
            const txt = String(side || '');
            cards.push({ uid, pairId: pIdx, kind: 'text', text: txt, tts: txt, flipped: false, matched: false, mismatch: false });
          }
        });
      });
      let shufCards = shuffle(cards);
      if (shufCards.length >= 4 && shufCards[0].pairId === shufCards[1].pairId && shufCards[2].pairId === shufCards[3].pairId) {
        [shufCards[1], shufCards[2]] = [shufCards[2], shufCards[1]];
      }
      q.memCards = shufCards;
      q.memMatched = 0;
      q.memPeeking = true;
      q._peekTimerSet = false;
      q._memFlippedIds = [];
      q._memLock = false;
    }
    if (q.type === 'fill_blank' && Array.isArray(q.answers)) {
      q._blankSlots = q.answers.map(() => null);
      q._lockedSlots = q.answers.map(() => false);
      q._tiles = shuffle((q.tiles || []).map((text, idx) => ({ id: idx, text, used: false })));
      q._activeSlot = 0;
      q._fillRetries = 0;
      q._fillMsg = '';
    }
    if (q.type === 'sort_bucket' && Array.isArray(q.items)) {
      q._sortQueue = shuffle(q.items.map((it, idx) => ({ ...it, uid: idx })));
      q._sortIdx = 0;
      q._bucketSorted = {};
      (q.buckets || []).forEach((b) => { q._bucketSorted[b.id] = []; });
      q._sortWrongs = 0;
      q._sortMsg = '';
    }
    if (q.type === 'link_pair' && Array.isArray(q.pairs)) {
      q._linkLeft = shuffle(q.pairs.map((p, idx) => ({
        id: idx,
        k2: p.leftObj || null,
        text: p.left || '',
        tts: p.leftObj ? p.leftObj.tts : (p.left || ''),
        matched: false,
      })));
      let rightArr = shuffle(q.pairs.map((p, idx) => ({
        id: idx,
        k2: p.rightObj || null,
        text: p.right || '',
        tts: p.rightObj ? p.rightObj.tts : (p.tts || p.right || ''),
        matched: false,
      })));
      if (rightArr.length > 1 && rightArr.every((r, i) => r.id === q._linkLeft[i].id)) {
        [rightArr[0], rightArr[1]] = [rightArr[1], rightArr[0]];
      }
      q._linkRight = rightArr;
      q._selLeft = null;
      q._selRight = null;
      q._linkMatched = [];
      q._linkWrongs = 0;
      q._linkMsg = '';
      q._linkMismatchPair = null;
    }
    if (q.type === 'char_morph' && Array.isArray(q.steps)) {
      q._morphStep = 0;
      q._morphDone = [];
      q._morphWrongs = 0;
      q._morphOptions = q.steps.map((st) => shuffle(st.options || []));
      q._morphMsg = '';
      q._morphBusy = false;
      q._morphJustForged = false;
    }
    if (q.type === 'word_bridge' && Array.isArray(q.steps)) {
      q._bridgeStep = 0;
      q._bridgeDone = [];
      q._bridgeWrongs = 0;
      q._bridgeOptions = q.steps.map((st) => shuffle(st.options || []));
      q._bridgeMsg = '';
      q._bridgeBusy = false;
    }
    if (q.type === 'magic_mirror') {
      q._mirrorTiles = [true, true, true, true, true, true];
      q._mirrorRevealed = false;
      q._mirrorBusy = false;
    }
    if (q.type === 'story_theater') {
      q._theaterBusy = false;
    }
    if (q.type === 'dragon_boat' && Array.isArray(q.steps)) {
      q._boatStep = 0;
      q._boatDone = [];
      q._boatWrongs = 0;
      q._rivalStep = 0;
      q._boatOptions = q.steps.map((st) => shuffle(st.options || []));
      q._boatMsg = '';
      q._boatBusy = false;
    }
    if (q.type === 'sky_lantern' && Array.isArray(q.lanterns)) {
      q._lanternItems = shuffle(q.lanterns.map((it, idx) => ({ ...it, uid: idx, lit: false })));
      q._lanternRetries = 0;
      q._lanternMsg = '';
      q._lanternBusy = false;
      q._lanternLaunched = false;
    }
    if (q.type === 'treasure_compass') {
      q._ring1List = shuffle([...(q.ring1 || [])]);
      q._ring2List = shuffle([...(q.ring2 || [])]);
      q._r1Idx = 0;
      q._r2Idx = 0;
      if (q._ring1List[0] === q.ans1 && q._ring2List[0] === q.ans2 && q._ring2List.length > 1) {
        q._r2Idx = 1;
      }
      q._lockR1 = false;
      q._lockR2 = false;
      q._compassRetries = 0;
      q._compassMsg = '';
      q._compassBusy = false;
    }
    if (q.type === 'monster_chef' && Array.isArray(q.ingredients)) {
      q._chefPlates = shuffle(q.ingredients.map((it, idx) => ({ ...it, uid: idx, inWok: false, rejected: false })));
      q._chefWok = [];
      q._chefWrongs = 0;
      q._chefMsg = '';
      q._chefBusy = false;
    }
    q._ultUsed = false;
    return q;
  }

  launchSession(cfg) {
    this.clearAutoTimers();
    this._ultCutInData = null;
    if (this._ultCutInTimer) {
      clearTimeout(this._ultCutInTimer);
      this._ultCutInTimer = null;
    }
    assignArcadeModes(cfg.questions || []);
    const targetSession = {
      ...cfg,
      index: 0,
      correctCount: 0,
      combo: 0,
      maxCombo: 0,
      earnedCoins: 0,
      earnedGems: 0,
      hintsLeft: 2,
      hintsUsed: 0,
      ultCharge: cfg.isBoss ? 100 : 60,
      feedbackPaused: false,
      newlyUnlockedBadges: [],
      answered: false,
      isCorrect: false,
      pickedValue: null,
      justOpenedChest: 0,
      chestsClaimed: {},
      stageBuffer: true,
      finaleBuffer: false,
      bufferDurationMs: 1650,
    };
    this.session = targetSession;
    this.view = 'play';
    this.syncSky(cfg.sky);
    this.world.bossHpRatio = 1.0;
    this.world.fever = false;
    document.body.classList.remove('fever-active');
    this.world.setScene(cfg.scene);
    this.sound.playStageReady();

    const firstQ = targetSession.questions[0];
    this.syncVoiceProfile(firstQ);
    const firstMeta = HERO_STAGE_META[(firstQ && firstQ._arcadeMode) || 'claw'] || HERO_STAGE_META.claw;
    const introPromise = this.state.autoRead
      ? this.sound.speak(`第 1 關，${firstMeta.readyTitle}`)
      : Promise.resolve({ completed: true });

    this.render();
    this.scrollToStage();

    this.scheduleVoiceAwareFlow(introPromise, 1550, 320, () => {
      if (this.view === 'play' && this.session === targetSession && targetSession.stageBuffer) {
        this.enterActiveStage();
      }
    });
  }

  enterActiveStage() {
    this.clearAutoTimers();
    this.fx.clear();
    const s = this.session;
    if (!s || this.view !== 'play') return;
    s.stageBuffer = false;
    this.sound.playPop();
    this.render();
    this.scrollToStage();
    this.autoSpeakCurrent();
  }

  // Complete, zero-spoiler guided voice narration for pre-readers (K2) & early readers (G1)
  buildFullGuidedSpeech(q, s = this.session) {
    if (!q) return '';
    const effGrade = this.syncVoiceProfile(q);
    const isGuided = effGrade === 'k2' || effGrade === 'g1' || this.sound.isSlowSpeechActive();
    const clean = (txt) => stripDisplayEmojis(String(txt || '')).replace(/\s+/g, ' ').trim();

    if (!isGuided) {
      const g2Parts = [];
      if (q.story) g2Parts.push(clean(q.story));
      g2Parts.push(clean(q.tts || q.prompt));
      if (q.type === 'word_bridge' && Array.isArray(q.steps)) {
        const st = q.steps[Math.min(q._bridgeStep || 0, q.steps.length - 1)];
        if (st) g2Parts.push(`第 ${(q._bridgeStep || 0) + 1} 塊橋板：${clean(st.clue)}`);
      } else if (q.type === 'dragon_boat' && Array.isArray(q.steps)) {
        const st = q.steps[Math.min(q._boatStep || 0, q.steps.length - 1)];
        if (st) g2Parts.push(clean(st.tts || st.clue));
      }
      return g2Parts.filter(Boolean).join('。');
    }

    const parts = [];
    if (q.story) {
      parts.push(`先聽小故事：${clean(q.story)}`);
    }

    // Never leak the censored target sound in G1/G2 polyphone/sandhi bubble questions
    if (q.type === 'bubble') {
      parts.push(clean(q.tts || '請看畫面框起來的國字，選出正確的注音泡泡！'));
      parts.push('請看框起來的字，點選正確的讀音泡泡喔！');
      return parts.filter(Boolean).join(' ');
    }

    const promptText = clean(q.prompt);
    const ttsText = clean(q.tts);
    if (promptText && ttsText) {
      if (ttsText.includes(promptText)) parts.push(ttsText);
      else if (promptText.includes(ttsText)) parts.push(promptText);
      else parts.push(`${promptText} ${ttsText}`);
    } else {
      parts.push(ttsText || promptText);
    }

    // Mode-specific complete guided narration so pre-readers understand every detail & choice
    if (q.type === 'dragon_boat' && Array.isArray(q.steps)) {
      const idx = Math.min(q._boatStep || 0, Math.max(0, q.steps.length - 1));
      const st = q.steps[idx];
      const opts = ((q._boatOptions && q._boatOptions[idx]) || (st && st.options) || []).map(clean);
      if (st) {
        parts.push(`現在是第 ${idx + 1} 槳：${clean(st.tts || st.clue).replace(/（\s*）/g, '什麼')}`);
        if (opts.length) parts.push(`船槳選項有：${opts.join('、')}。`);
      }
    } else if (q.type === 'word_bridge' && Array.isArray(q.steps)) {
      const idx = Math.min(q._bridgeStep || 0, Math.max(0, q.steps.length - 1));
      const st = q.steps[idx];
      const opts = ((q._bridgeOptions && q._bridgeOptions[idx]) || (st && st.options) || []).map(clean);
      if (st) {
        parts.push(`第 ${idx + 1} 塊彩虹橋板：${clean(st.clue).replace(/（\s*）/g, '空格')}`);
        if (opts.length) parts.push(`可以選的橋板有：${opts.join('、')}。`);
      }
    } else if (q.type === 'sky_lantern' && Array.isArray(q._lanternItems)) {
      if (q.ruleBadge) parts.push(`任務目標：${clean(q.ruleBadge)}。`);
      parts.push(`畫面上的五盞天燈有：${q._lanternItems.map((it) => clean(it.tts || it.text)).join('、')}。把對的天燈點亮後，再按下面的施放按鈕喔！`);
    } else if (q.type === 'treasure_compass') {
      if (q.goalHint) parts.push(clean(q.goalHint));
      const r1 = (q._ring1List || q.ring1 || []).map(clean);
      const r2 = (q._ring2List || q.ring2 || []).map(clean);
      parts.push(`內圈可以選：${r1.join('、')}；外圈可以選：${r2.join('、')}。選好後按下啟動星盤！`);
    } else if (q.type === 'monster_chef' && Array.isArray(q._chefPlates)) {
      if (q.recipeName) parts.push(`今天要做的是${clean(q.recipeName)}。`);
      const avail = q._chefPlates.filter((p) => !p.inWok).map((p) => clean(p.tts || p.text));
      if (avail.length) parts.push(`盤子裡的食材有：${avail.join('、')}。點對的食材就能丟進料理鍋喔！`);
    } else if (q.type === 'story_theater') {
      if (q.line) parts.push(`${clean(q.speaker || '主角')}說：${clean(q.line)}`);
      if (q.sceneTask) parts.push(`請問：${clean(q.sceneTask)}`);
      const opts = (q.shuffledOptions || q.options || []).map(clean);
      if (opts.length) parts.push(`選項有：${opts.join('、')}。`);
    } else if (q.type === 'magic_mirror') {
      if (!q._mirrorRevealed) {
        parts.push('先用手點魔鏡擦開雲霧，或是按吹霧魔法按鈕，看清楚線索再選答案喔！');
      } else if (q.revealClue) {
        parts.push(`魔鏡線索是：${clean(q.revealClue)}。`);
      }
      const opts = (q.shuffledOptions || q.options || []).map(clean);
      const isPureZyOpts = opts.every((o) => /^[\u3105-\u3129ˊˇˋ˙\s]+$/.test(o));
      if (opts.length && !isPureZyOpts) parts.push(`選項有：${opts.join('、')}。`);
    } else if (q.type === 'fill_blank' && Array.isArray(q.segments)) {
      const fullSent = q.segments.map((seg) => (seg === null ? '空格' : clean(seg))).join('');
      const tileList = (q._tiles || []).filter((t) => !t.used).map((t) => clean(t.text));
      parts.push(`完整句子是：${fullSent}`);
      if (tileList.length) parts.push(`下面可以選的字塊有：${tileList.join('、')}。`);
    } else if (q.type === 'sort_bucket' && Array.isArray(q.buckets)) {
      const curItem = (q._sortQueue || [])[q._sortIdx || 0];
      parts.push(`左邊寶箱是${clean(q.buckets[0] && q.buckets[0].label)}，右邊寶箱是${clean(q.buckets[1] && q.buckets[1].label)}。`);
      if (curItem) {
        parts.push(`現在第一張卡片是：${clean(curItem.tts || curItem.text || curItem.word)}，請點選它該放進哪一個寶箱！`);
      }
    } else if (q.type === 'link_pair' && Array.isArray(q._linkLeft)) {
      const leftList = q._linkLeft.filter((n) => !n.matched).map((n) => clean(n.tts || n.text));
      if (leftList.length) parts.push(`先點左邊一張卡，再點右邊配對的卡連起來！左邊有：${leftList.join('、')}。`);
    } else if (q.type === 'char_morph' && Array.isArray(q.steps)) {
      const idx = Math.min(q._morphStep || 0, Math.max(0, q.steps.length - 1));
      const st = q.steps[idx];
      const opts = ((q._morphOptions && q._morphOptions[idx]) || (st && st.options) || []).map(clean);
      if (st) {
        parts.push(`第 ${idx + 1} 變提示：${clean(st.clue)}。請從 ${opts.join('、')} 選出正確部件和 ${clean(st.base)} 合體！`);
      }
    } else if (q.type === 'train' && Array.isArray(q.poolCarriages)) {
      const cars = q.poolCarriages.filter((c) => !c.used).map((c) => clean(c.text));
      if (cars.length) parts.push(`請按照順序點選車廂掛上火車，車廂有：${cars.join('、')}。`);
    } else if (q.type === 'typo') {
      if (!q.caughtBug) {
        parts.push('第一步：請先在上面的句子裡，點選寫錯的那一個字！');
      } else {
        const opts = (q.shuffledOptions || q.options || []).map(clean);
        parts.push(`抓到錯字了！第二步：請從下面選出正確的國字印章：${opts.join('、')}。`);
      }
    } else if (q.type === 'judge') {
      if (q.statement && !promptText.includes(clean(q.statement))) {
        parts.push(`題目牌子寫著：${clean(q.statement)}。`);
      }
      parts.push('覺得對請按左邊綠色的圈，覺得不對請按右邊紅色的叉！');
    } else if (q.type === 'alchemy' && q.basePart) {
      if (q.wordHint) parts.push(`語詞提示有：${clean(q.wordHint)}。`);
      const opts = (q.shuffledOptions || q.options || []).map(clean);
      if (opts.length) parts.push(`選項有：${opts.join('、')}。`);
    } else if (q.type === 'quiz' && Array.isArray(q.shuffledOptions)) {
      const opts = q.shuffledOptions.map(clean);
      if (opts.length) parts.push(`選項有：${opts.join('；')}。你也可以點每個選項旁邊的小喇叭聽聲音喔！`);
    }

    return parts.filter(Boolean).join(' ');
  }

  autoSpeakCurrent() {
    if (!this.state.autoRead || !this.session || this.session.stageBuffer || this.session.finaleBuffer) return;
    const q = this.session.questions[this.session.index];
    if (q) {
      if (q.type === 'bubble') this.sound.playCensorBeep();
      this.sound.speak(this.buildFullGuidedSpeech(q, this.session));
    }
  }

  triggerPetUltimate() {
    const s = this.session;
    if (!s || s.answered || s.stageBuffer || s.finaleBuffer) return;
    const q = s.questions[s.index];
    if (!q || q._ultUsed || (s.ultCharge || 0) < 100) return;

    s.ultCharge = 0;
    q._ultUsed = true;
    const currentPet = PET_CATALOG.find((p) => p.id === this.state.equippedPet) || PET_CATALOG[0];
    const starRank = this.getPetStarRank(currentPet.id);
    const skillName = currentPet.skillName || '星河奇蹟守護光';

    // Unlock ultimate achievement immediately
    const newly = [];
    this.unlockAchievement('ult_unleashed', newly);
    if (newly.length > 0) {
      if (!Array.isArray(s.newlyUnlockedBadges)) s.newlyUnlockedBadges = [];
      newly.forEach((b) => {
        s.newlyUnlockedBadges.push(b);
        s.earnedCoins += b.reward;
      });
    }

    // Apply superpower gameplay assistance tailored to every mode!
    q._hintShown = true;
    q._hintText = `【${skillName}】發動！本題過關金幣 2 倍，並已為你照亮關鍵線索！`;
    if (q.type === 'dragon_boat' && Array.isArray(q.steps)) {
      const st = q.steps[q._boatStep || 0];
      if (st) q._hintBoatAns = st.answer;
    } else if (q.type === 'sky_lantern' && Array.isArray(q._lanternItems)) {
      let autoLit = 0;
      q._lanternItems.forEach((it) => {
        if (!it.correct) it.lit = false;
        else if (!it.lit && autoLit < 2) {
          it.lit = true;
          autoLit++;
        }
      });
      const rem = q._lanternItems.find((it) => it.correct && !it.lit);
      q._hintLanternUid = rem ? rem.uid : null;
    } else if (q.type === 'treasure_compass') {
      const r1AnsIdx = (q._ring1List || []).indexOf(q.ans1);
      if (r1AnsIdx >= 0) {
        q._r1Idx = r1AnsIdx;
        q._lockR1 = true;
      }
      q._hintCompassR2 = q.ans2;
    } else if (q.type === 'monster_chef' && Array.isArray(q._chefPlates)) {
      const nextRight = q._chefPlates.find((it) => it.correct && !it.inWok);
      const totalRight = q._chefPlates.filter((it) => it.correct).length;
      if (nextRight && (q._chefWok || []).length + 1 < totalRight) {
        nextRight.inWok = true;
        q._chefWok.push(nextRight);
      }
      const remRight = q._chefPlates.find((it) => it.correct && !it.inWok);
      q._hintChefUid = remRight ? remRight.uid : null;
    } else if (q.type === 'typo') {
      if (!q.caughtBug && Array.isArray(q.chars)) {
        q._hintCharRange = [q.wrongIndex, q.wrongIndex];
      } else if (Array.isArray(q.shuffledOptions)) {
        const wrongs = shuffle(q.shuffledOptions.filter((o) => o !== q.answer));
        q._eliminatedOpts = wrongs.slice(0, Math.min(2, Math.max(1, wrongs.length - 1)));
      }
    } else if (q.type === 'fill_blank' && Array.isArray(q._blankSlots)) {
      const nextEmpty = q._blankSlots.findIndex((sl) => !sl);
      if (nextEmpty >= 0) q._hintTileText = q.answers[nextEmpty];
    } else if (q.type === 'sort_bucket' && Array.isArray(q._sortQueue)) {
      const curItem = q._sortQueue[q._sortIdx];
      if (curItem) q._hintBucketId = curItem.bucket;
    } else if (q.type === 'link_pair' && Array.isArray(q._linkLeft)) {
      const unm = q._linkLeft.find((n) => !n.matched);
      if (unm) q._hintPairId = unm.id;
    } else if (q.type === 'char_morph' && Array.isArray(q.steps)) {
      const st = q.steps[q._morphStep];
      if (st) q._hintMorphAns = st.answer;
    } else if (q.type === 'word_bridge' && Array.isArray(q.steps)) {
      const st = q.steps[q._bridgeStep];
      if (st) q._hintBridgeAns = st.answer;
    } else if (q.type === 'magic_mirror') {
      q._mirrorTiles = [false, false, false, false, false, false];
      q._mirrorRevealed = true;
      if (Array.isArray(q.shuffledOptions) && q.answer && q.shuffledOptions.length >= 3) {
        const wrongs = shuffle(q.shuffledOptions.filter((o) => o !== q.answer));
        q._eliminatedOpts = wrongs.slice(0, Math.min(2, q.shuffledOptions.length - 2));
      }
    } else if (q.type === 'train' && Array.isArray(q.answerOrder)) {
      q._hintTrainText = q.answerOrder[q.hooked.length] || '';
    } else if ((q.type === 'memory' || q.type === 'k2_match') && Array.isArray(q.memCards)) {
      const unmCard = q.memCards.find((c) => !c.matched);
      if (unmCard) q._hintPairId = unmCard.pairId;
    } else if (Array.isArray(q.shuffledOptions) && q.answer && q.shuffledOptions.length >= 3) {
      const wrongs = shuffle(q.shuffledOptions.filter((o) => o !== q.answer));
      q._eliminatedOpts = wrongs.slice(0, Math.min(2, q.shuffledOptions.length - 2));
    }

    // Launch Flow-style Cinematic Cut-In + Meteor Shower + Screen Shake!
    this._ultCutInData = {
      petName: currentPet.name,
      petImg: this.getPetArt(currentPet.id),
      skillName,
      element: currentPet.element || '星光',
      starRank,
      color: currentPet.color || '#f59e0b',
    };
    this.sound.playUltimateCutIn();
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.36;
    this.fx.screenFlash('rgba(250, 204, 21, 0.42)', 0.42);
    this.fx.meteorShower(16);
    this.fx.confettiBurst(cx, cy, 48);
    this.fx.screenShake(8);

    if (this.state.autoRead) {
      this.sound.speak(`${currentPet.name}發動超必殺技，${skillName}！本關金幣兩倍！`);
    }
    this.render();

    if (this._ultCutInTimer) clearTimeout(this._ultCutInTimer);
    this._ultCutInTimer = setTimeout(() => {
      this._ultCutInData = null;
      this._ultCutInTimer = null;
      if (this.view === 'play') this.render();
    }, 1380);
  }

  getHintText(q) {
    if (q && q.hint) return q.hint;
    const t = (q && q.type) || '';
    if (t === 'bubble') return '仔細看框起來的國字，注意平翹舌與聲調喔！';
    if (t === 'typo') return '慢慢默唸整句話，找出長得有點怪怪的形近字！';
    if (t === 'alchemy') return '想想左邊或上面的部首代表什麼意思，就能拼出新字！';
    if (t === 'train') return '先找句子的開頭主角，再依照通順順序掛上車廂！';
    if (t === 'judge') return '回想課文故事細節，小心躲藏的小陷阱喔！';
    if (t === 'memory' || t === 'k2_match') return '已幫你點亮一組閃閃發光的配對提示卡片！';
    return '已幫你縮小範圍囉，仔細看看發光的提示吧！';
  }

  usePetHint() {
    const s = this.session;
    if (!s || s.answered || s.stageBuffer || s.finaleBuffer) return;
    const q = s.questions[s.index];
    if (!q || q._hintShown || s.hintsLeft <= 0) return;

    s.hintsLeft--;
    s.hintsUsed++;
    q._hintShown = true;
    q._hintText = this.getHintText(q);

    // Smart mechanic-specific visual scaffolding
    if (q.type === 'dragon_boat' && Array.isArray(q.steps)) {
      const st = q.steps[q._boatStep || 0];
      if (st) q._hintBoatAns = st.answer;
    } else if (q.type === 'sky_lantern' && Array.isArray(q._lanternItems)) {
      const rem = q._lanternItems.find((it) => it.correct && !it.lit);
      if (rem) q._hintLanternUid = rem.uid;
    } else if (q.type === 'treasure_compass') {
      q._hintCompassR1 = q.ans1;
      q._hintCompassR2 = q.ans2;
    } else if (q.type === 'monster_chef' && Array.isArray(q._chefPlates)) {
      const rem = q._chefPlates.find((it) => it.correct && !it.inWok);
      if (rem) q._hintChefUid = rem.uid;
    } else if (q.type === 'typo') {
      if (!q.caughtBug && Array.isArray(q.chars)) {
        q._hintCharRange = [Math.max(0, q.wrongIndex - 1), Math.min(q.chars.length - 1, q.wrongIndex + 1)];
      } else if (Array.isArray(q.shuffledOptions)) {
        const wrongs = shuffle(q.shuffledOptions.filter((o) => o !== q.answer));
        q._eliminatedOpts = wrongs.slice(0, Math.min(2, Math.max(1, wrongs.length - 1)));
      }
    } else if (q.type === 'fill_blank' && Array.isArray(q._blankSlots)) {
      const nextEmpty = q._blankSlots.findIndex((sl) => !sl);
      if (nextEmpty >= 0) q._hintTileText = q.answers[nextEmpty];
    } else if (q.type === 'sort_bucket' && Array.isArray(q._sortQueue)) {
      const curItem = q._sortQueue[q._sortIdx];
      if (curItem) q._hintBucketId = curItem.bucket;
    } else if (q.type === 'link_pair' && Array.isArray(q._linkLeft)) {
      const unm = q._linkLeft.find((n) => !n.matched);
      if (unm) q._hintPairId = unm.id;
    } else if (q.type === 'char_morph' && Array.isArray(q.steps)) {
      const st = q.steps[q._morphStep];
      if (st) q._hintMorphAns = st.answer;
    } else if (q.type === 'word_bridge' && Array.isArray(q.steps)) {
      const st = q.steps[q._bridgeStep];
      if (st) q._hintBridgeAns = st.answer;
    } else if (q.type === 'magic_mirror') {
      q._mirrorTiles = [false, false, false, false, false, false];
      q._mirrorRevealed = true;
      if (Array.isArray(q.shuffledOptions) && q.answer && q.shuffledOptions.length >= 3) {
        const wrongs = shuffle(q.shuffledOptions.filter((o) => o !== q.answer));
        q._eliminatedOpts = wrongs.slice(0, Math.min(2, q.shuffledOptions.length - 2));
      }
    } else if (q.type === 'train' && Array.isArray(q.answerOrder)) {
      q._hintTrainText = q.answerOrder[q.hooked.length] || '';
    } else if ((q.type === 'memory' || q.type === 'k2_match') && Array.isArray(q.memCards)) {
      const unmCard = q.memCards.find((c) => !c.matched);
      if (unmCard) q._hintPairId = unmCard.pairId;
    } else if (Array.isArray(q.shuffledOptions) && q.answer && q.shuffledOptions.length >= 3) {
      const wrongs = shuffle(q.shuffledOptions.filter((o) => o !== q.answer));
      q._eliminatedOpts = wrongs.slice(0, Math.min(2, q.shuffledOptions.length - 2));
    }

    this.sound.playSparkleBurst();
    this.fx.confettiBurst(window.innerWidth * 0.5, window.innerHeight * 0.25, 22);
    if (this.state.autoRead) {
      this.sound.speak(`小提示：${q._hintText}`);
    }
    this.render();
  }

  togglePauseFeedback() {
    const s = this.session;
    if (!s || !s.answered) return;
    this.sound.playTap();
    this.clearAutoTimers();
    this.sound.stopSpeak();
    s.feedbackPaused = true;
    this.render();
  }

  evaluateLiveAchievements(s) {
    if (!s) return [];
    const newly = [];
    if (s.maxCombo >= 5) this.unlockAchievement('combo_5', newly);
    const mc = this.state.modeClears || {};
    if ((mc.fill_blank || 0) >= 3) this.unlockAchievement('fill_master', newly);
    if ((mc.sort_bucket || 0) >= 3) this.unlockAchievement('sort_master', newly);
    if ((mc.link_pair || 0) >= 3) this.unlockAchievement('link_master', newly);
    if ((mc.char_morph || 0) >= 3) this.unlockAchievement('morph_master', newly);
    if (((mc.word_bridge || 0) + (mc.magic_mirror || 0) + (mc.story_theater || 0)) >= 1) {
      this.unlockAchievement('nano_explorer', newly);
    }
    if (((mc.dragon_boat || 0) + (mc.sky_lantern || 0) + (mc.treasure_compass || 0) + (mc.monster_chef || 0)) >= 1) {
      this.unlockAchievement('v15_stage_master', newly);
    }
    if ((this.state.unlockedPets || []).length >= 4) this.unlockAchievement('pet_collector', newly);
    if ((this.state.unlockedPets || []).length >= 12) this.unlockAchievement('pet_master_12', newly);
    if ((this.state.unlockedPets || []).length >= 24) this.unlockAchievement('pet_legend_24', newly);
    if (newly.length > 0) {
      if (!Array.isArray(s.newlyUnlockedBadges)) s.newlyUnlockedBadges = [];
      newly.forEach((b) => {
        s.newlyUnlockedBadges.push(b);
        s.earnedCoins += b.reward;
      });
    }
    return newly;
  }

  recordSkillProgress(q, isRight) {
    this.state.totalAnswered = (this.state.totalAnswered || 0) + 1;
    if (isRight) this.state.totalCorrect = (this.state.totalCorrect || 0) + 1;
    const meta = getQuestionSkillMeta(q);
    if (!this.state.skillStats) this.state.skillStats = {};
    const cur = this.state.skillStats[meta.tag] || { right: 0, total: 0 };
    cur.total += 1;
    if (isRight) cur.right += 1;
    this.state.skillStats[meta.tag] = cur;

    // Track per-lesson question bank exploration
    const lidMatch = q && q.id && q.id.match(/^((?:k2|g[12])_L\d+)/);
    if (lidMatch) {
      const lid = lidMatch[1];
      if (!this.state.seenQuestionIds) this.state.seenQuestionIds = {};
      const arr = this.state.seenQuestionIds[lid] || [];
      if (!arr.includes(q.id)) {
        arr.push(q.id);
        this.state.seenQuestionIds[lid] = arr;
      }
    }

    if (
      isRight &&
      q &&
      [
        'fill_blank', 'sort_bucket', 'link_pair', 'char_morph',
        'word_bridge', 'magic_mirror', 'story_theater',
        'dragon_boat', 'sky_lantern', 'treasure_compass', 'monster_chef',
      ].includes(q.type)
    ) {
      if (!this.state.modeClears) this.state.modeClears = {};
      this.state.modeClears[q.type] = (this.state.modeClears[q.type] || 0) + 1;
    }
  }

  handleAnswer(isRight, pickedVal = null) {
    const s = this.session;
    if (!s || s.answered) return;
    this.clearAutoTimers();
    const q = s.questions[s.index];
    this.syncVoiceProfile(q);
    s.answered = true;
    s.isCorrect = isRight;
    s.pickedValue = pickedVal;
    s.justOpenedChest = 0;
    s.feedbackPaused = false;

    this.recordSkillProgress(q, isRight);
    const bodyExplain = cleanExplain(q.explain);
    let speechPromise = Promise.resolve({ completed: true });

    if (isRight) {
      s.correctCount++;
      s.combo++;
      if (s.combo > s.maxCombo) s.maxCombo = s.combo;
      if (s.combo > this.state.bestCombo) this.state.bestCombo = s.combo;
      if (!q._ultUsed) {
        s.ultCharge = Math.min(100, (s.ultCharge || 0) + (s.combo >= 2 ? 55 : 45));
      }

      const wasFever = this.world.fever;
      if (s.combo >= 3) {
        this.world.fever = true;
        document.body.classList.add('fever-active');
        if (!wasFever) this.sound.playFever();
      }

      const petStar = this.getPetStarRank(this.state.equippedPet || 'shiba');
      let gain = (this.world.fever ? 24 : 12) + Math.max(0, (petStar - 1) * 2);
      if (q._isCrownFinale) gain = Math.round(gain * 1.5);
      if (s.isChallengeMode) gain = Math.round(gain * 1.5);
      if (q._ultUsed) gain = Math.round(gain * 2);
      this.state.coins += gain;
      s.earnedCoins += gain;
      this.bumpCoinChip();

      const liveBadges = this.evaluateLiveAchievements(s);

      const stepNum = s.index + 1;
      let chestStep = 0;
      if ((stepNum === 3 || stepNum === 6) && !s.chestsClaimed[stepNum]) {
        s.chestsClaimed[stepNum] = true;
        s.justOpenedChest = stepNum;
        chestStep = stepNum;
        this.state.coins += 15;
        s.earnedCoins += 15;
        this.state.gems += 1;
        s.earnedGems += 1;
        this.sound.playChest();
      }

      const praise = liveBadges.length > 0
        ? `解鎖勳章【${liveBadges[0].name}】！`
        : PRAISE_BADGES[(s.correctCount + s.index) % PRAISE_BADGES.length];
      this.showDopaminePopup({
        coinGain: gain,
        isFever: this.world.fever || Boolean(q._ultUsed),
        chestStep,
        praise,
      });

      if (s.isMistakeMode && this.state.mistakes[q.id]) {
        delete this.state.mistakes[q.id];
        this.state.gems += 2;
        s.earnedGems += 2;
      }

      const cx = window.innerWidth * 0.5;
      const cy = window.innerHeight * 0.36;
      const activeLid = this.getCurrentLessonId();
      const lCfg = activeLid && LESSON_FX_CONFIG[activeLid];
      const coinTarget = document.querySelector('.game-hud-coin-chip') || document.getElementById('hud-coins-val');
      const ctr = coinTarget ? coinTarget.getBoundingClientRect() : { left: window.innerWidth - 110, top: 28, width: 20, height: 20 };
      this.fx.coinFountain(cx, cy + 40, ctr.left + ctr.width / 2, ctr.top + ctr.height / 2, s.combo >= 3 ? 8 : 5);
      this.fx.comboSupernova(s.combo, cx, cy);

      if (s.isBoss) {
        this.sound.playCannon();
        this.fx.confettiBurst(cx, cy * 0.7, 56);
        this.fx.shockwave(cx, cy * 0.7, '#fb7185', 140);
        this.fx.launchFirework(cx, cy * 0.5);
        this.fx.floatText(cx, cy * 0.7, '星光砲命中！', '#fb7185');
        this.fx.screenShake(9);
        const remaining = Math.max(0, 1 - s.correctCount / s.questions.length);
        this.world.bossHpRatio = remaining;
      } else {
        this.sound.playCorrect(s.combo);
        this.fx.confettiBurst(cx, cy, s.combo >= 3 ? 48 : 32);
        if (lCfg) {
          this.fx.multiRipple(cx, cy * 0.65, lCfg.colors);
          this.fx.emojiBurst(cx, cy * 0.65, lCfg.colors, s.combo >= 3 ? 14 : 10, lCfg.floatUp);
        } else {
          this.fx.shockwave(cx, cy, s.combo >= 3 ? '#fb7185' : '#fde047', 110);
        }
        this.fx.floatText(cx, cy - 20, s.combo >= 3 ? `${s.combo} 連擊 +${gain}` : `+${gain} 金幣`, '#f59e0b');
      }

      if (this.state.autoRead) {
        speechPromise = this.sound.speak(`答對了！${bodyExplain}`);
      }
    } else {
      s.combo = 0;
      s.ultCharge = Math.min(100, (s.ultCharge || 0) + 25);
      this.world.fever = false;
      document.body.classList.remove('fever-active');
      this.sound.playWrong();

      const cleanCopy = { ...q };
      [
        'shuffledOptions', 'poolCarriages', 'hooked', 'trainRetries', 'trainRetryMsg',
        'caughtBug', 'wrongTaps', '_arcadeMode', '_arcadeIcon', '_arcadeBadge',
        '_dartFlying', '_moleWhacking', '_clawBusy', '_fishBusy', '_feedBusy',
        '_chestBusy', '_laserBusy', '_alchemyBusy', '_judgeBusy', '_bubbleBusy',
        '_typoStep1Busy', '_trainBusy', '_lastClawPct', '_lastBowDeg',
        'memCards', 'memMatched', 'memPeeking',
        '_peekTimerSet', '_memFlippedIds', '_memLock',
        '_hintShown', '_hintText', '_eliminatedOpts', '_hintCharRange',
        '_hintTileText', '_hintBucketId', '_hintPairId', '_hintMorphAns', '_hintBridgeAns', '_hintTrainText',
        '_hintBoatAns', '_hintLanternUid', '_hintCompassR1', '_hintCompassR2', '_hintChefUid',
        '_blankSlots', '_lockedSlots', '_tiles', '_activeSlot', '_fillRetries', '_fillMsg',
        '_sortQueue', '_sortIdx', '_bucketSorted', '_sortWrongs', '_sortMsg',
        '_linkLeft', '_linkRight', '_selLeft', '_selRight', '_linkMatched', '_linkWrongs', '_linkMsg', '_linkMismatchPair',
        '_morphStep', '_morphDone', '_morphWrongs', '_morphOptions', '_morphMsg', '_morphBusy', '_morphJustForged',
        '_bridgeStep', '_bridgeDone', '_bridgeWrongs', '_bridgeOptions', '_bridgeMsg', '_bridgeBusy',
        '_mirrorTiles', '_mirrorRevealed', '_mirrorBusy', '_theaterBusy',
        '_boatStep', '_boatDone', '_boatWrongs', '_rivalStep', '_boatOptions', '_boatMsg', '_boatBusy',
        '_lanternItems', '_lanternRetries', '_lanternMsg', '_lanternBusy', '_lanternLaunched',
        '_ring1List', '_ring2List', '_r1Idx', '_r2Idx', '_lockR1', '_lockR2', '_compassRetries', '_compassMsg', '_compassBusy',
        '_chefPlates', '_chefWok', '_chefWrongs', '_chefMsg', '_chefBusy',
        '_ultUsed', '_isCrownFinale',
      ].forEach((k) => { delete cleanCopy[k]; });
      this.state.mistakes[q.id] = cleanCopy;

      if (this.state.autoRead) {
        speechPromise = this.sound.speak(`沒關係，我們一起學會它！${bodyExplain}`);
      }
    }

    // Estimate visual bar duration scaled to current speech rate while guaranteeing speech NEVER gets cut off!
    const estChars = bodyExplain ? bodyExplain.length + 6 : 8;
    const hasVoices = this.sound.hasRealTtsVoices();
    const minVisualMs = isRight ? 2100 : 3800;
    const rateScale = 0.95 / Math.max(0.7, this.sound.getDefaultSpeechRate());
    const estTotalMs = (this.state.autoRead && hasVoices)
      ? Math.max(minVisualMs + 850, Math.round(estChars * 255 * rateScale) + 950)
      : minVisualMs + 200;
    s._autoAdvanceMs = estTotalMs;

    this.saveState();
    this.render();
    this.scrollFeedbackIntoView();

    this.scheduleVoiceAwareFlow(speechPromise, minVisualMs, isRight ? 850 : 1200, () => {
      if (this.view === 'play' && this.session === s && s.answered && !s.feedbackPaused) {
        this.nextQuestion();
      }
    });
  }

  nextQuestion() {
    this.clearAutoTimers();
    this.fx.clear();
    const s = this.session;
    if (!s) return;
    this.sound.stopSpeak();
    const layer = document.getElementById('play-toast-layer') || document.getElementById('dopamine-fx-layer');
    if (layer) layer.innerHTML = '';

    if (s.index + 1 < s.questions.length) {
      s.index++;
      s.answered = false;
      s.isCorrect = false;
      s.pickedValue = null;
      s.justOpenedChest = 0;
      s.feedbackPaused = false;
      s.stageBuffer = true;
      s.finaleBuffer = false;
      s.bufferDurationMs = 1650;

      const nextQ = s.questions[s.index];
      const nextMeta = HERO_STAGE_META[(nextQ && nextQ._arcadeMode) || 'claw'] || HERO_STAGE_META.claw;
      this.sound.playStageReady();
      this.fx.confettiBurst(window.innerWidth * 0.5, window.innerHeight * 0.42, 22);

      const introPromise = this.state.autoRead
        ? this.sound.speak(`第 ${s.index + 1} 關，${nextMeta.readyTitle}`)
        : Promise.resolve({ completed: true });

      this.render();
      this.scrollToStage();

      this.scheduleVoiceAwareFlow(introPromise, 1500, 320, () => {
        if (this.view === 'play' && this.session === s && s.stageBuffer) {
          this.enterActiveStage();
        }
      });
    } else {
      s.stageBuffer = false;
      s.finaleBuffer = true;
      s.bufferDurationMs = 1750;
      this.sound.playChest();
      this.fx.confettiBurst(window.innerWidth * 0.5, window.innerHeight * 0.42, 46);

      const finPromise = this.state.autoRead
        ? this.sound.speak('太棒了！完成所有關卡，開啟黃金皇冠大寶箱！')
        : Promise.resolve({ completed: true });

      this.render();
      this.scrollToStage();

      this.scheduleVoiceAwareFlow(finPromise, 1650, 340, () => {
        if (this.view === 'play' && this.session === s && s.finaleBuffer) {
          this.finishSession();
        }
      });
    }
  }

  finishSession() {
    this.clearAutoTimers();
    const s = this.session;
    if (!s) return;
    s.finaleBuffer = false;
    const ratio = s.correctCount / Math.max(1, s.questions.length);
    const stars = ratio >= 0.88 ? 3 : ratio >= 0.6 ? 2 : 1;
    const prev = this.state.stars[s.id] || 0;
    if (stars > prev) this.state.stars[s.id] = stars;

    const soloBonus = (s.hintsLeft || 0) * 10;
    const clearBonus = (s.isBoss ? 50 : 25) + soloBonus;
    this.state.coins += clearBonus;
    s.earnedCoins += clearBonus;
    s.soloBonus = soloBonus;
    this.state.gems += stars;
    s.earnedGems += stars;
    s.finalStars = stars;

    // Increment daily quest & lesson play counter
    const dp = this.ensureDailyProgress();
    dp.cleared = (dp.cleared || 0) + 1;
    if (s.lessonId) {
      if (!this.state.lessonPlays) this.state.lessonPlays = {};
      this.state.lessonPlays[s.lessonId] = (this.state.lessonPlays[s.lessonId] || 0) + 1;
    }

    if (s.isBoss && stars === 3 && !this.state.unlockedPets.includes('dragon')) {
      this.state.unlockedPets.push('dragon');
      s.unlockedSpecialDragon = true;
    }

    // Evaluate remaining end-of-session achievements (preserving live-unlocked badges)
    const newly = [];
    this.unlockAchievement('first_clear', newly);
    if (s.maxCombo >= 5) this.unlockAchievement('combo_5', newly);
    if (s.correctCount === s.questions.length && s.questions.length >= 6) this.unlockAchievement('perfect_run', newly);
    if (s.isReplay) this.unlockAchievement('replay_explorer', newly);
    if (s.isBoss && stars >= 2) this.unlockAchievement('boss_slayer', newly);
    const mc = this.state.modeClears || {};
    if ((mc.fill_blank || 0) >= 3) this.unlockAchievement('fill_master', newly);
    if ((mc.sort_bucket || 0) >= 3) this.unlockAchievement('sort_master', newly);
    if ((mc.link_pair || 0) >= 3) this.unlockAchievement('link_master', newly);
    if ((mc.char_morph || 0) >= 3) this.unlockAchievement('morph_master', newly);
    if ((this.state.unlockedPets || []).length >= 4) this.unlockAchievement('pet_collector', newly);
    if (!Array.isArray(s.newlyUnlockedBadges)) s.newlyUnlockedBadges = [];
    newly.forEach((b) => {
      s.newlyUnlockedBadges.push(b);
      s.earnedCoins += b.reward;
    });

    this.saveState();
    this.world.fever = false;
    document.body.classList.remove('fever-active');
    this.sound.playVictory();
    this.fx.confettiBurst(window.innerWidth * 0.28, window.innerHeight * 0.45, 55);
    this.fx.confettiBurst(window.innerWidth * 0.72, window.innerHeight * 0.45, 55);
    this.view = 'victory';
    this.render();
  }

  openGacha() {
    this.clearAutoTimers();
    this.sound.playPop();
    this.sound.stopSpeak();
    this.view = 'gacha';
    this.gachaLastWon = null;
    this.gachaRolling = false;
    this.syncSky(['#fef3c7', '#fde68a', '#fffbeb']);
    this.world.setScene('gacha');
    this.render();
  }

  _drawOnePet(minTier = 0, forceNew = false) {
    if (!this.state.petStars) this.state.petStars = { shiba: 1 };
    this.state.gachaPity = (this.state.gachaPity || 0) + 1;
    const hitPity = this.state.gachaPity >= 10;
    const effMinTier = hitPity ? Math.max(minTier, 4) : minTier;

    const locked = PET_CATALOG.filter((p) => !this.state.unlockedPets.includes(p.id));
    const eligibleLocked = locked.filter((p) => (p.tier || 0) >= effMinTier);
    let pool;
    if ((forceNew || hitPity) && eligibleLocked.length > 0) {
      pool = eligibleLocked;
    } else if (forceNew && locked.length > 0) {
      pool = locked;
    } else if (eligibleLocked.length > 0 && Math.random() < 0.88) {
      pool = eligibleLocked;
    } else {
      const highTier = PET_CATALOG.filter((p) => (p.tier || 0) >= effMinTier);
      pool = highTier.length > 0 ? highTier : PET_CATALOG;
    }
    const won = pool[Math.floor(Math.random() * pool.length)];
    if ((won.tier || 0) >= 4 || hitPity) {
      this.state.gachaPity = 0;
    }

    let isNew = false;
    let starUp = false;
    if (!this.state.unlockedPets.includes(won.id)) {
      this.state.unlockedPets.push(won.id);
      this.state.petStars[won.id] = 1;
      isNew = true;
    } else {
      const prevStar = this.getPetStarRank(won.id);
      if (prevStar < 5) {
        this.state.petStars[won.id] = prevStar + 1;
        starUp = true;
      }
      this.state.gems += 2;
      this.state.coins += 15;
    }
    return { ...won, isNew, starUp, starRank: this.getPetStarRank(won.id) };
  }

  spinGacha(mode = 'single') {
    if (this.gachaRolling) return;
    if (mode === 'single' && this.state.coins < 50) return;
    if (mode === 'triple' && this.state.coins < 135) return;
    if (mode === 'ten' && this.state.coins < 420) return;
    if (mode === 'gem_wish' && this.state.gems < 5) return;

    if (mode === 'single') this.state.coins -= 50;
    else if (mode === 'triple') this.state.coins -= 135;
    else if (mode === 'ten') this.state.coins -= 420;
    else if (mode === 'gem_wish') this.state.gems -= 5;

    this.gachaRolling = true;
    this.gachaLastWon = null;
    this.gachaLastBatch = null;
    this.sound.playGachaSpin();
    this.world.setScene('gacha');
    this.world.triggerGachaSpin();
    this.saveState();
    this.render();

    setTimeout(() => {
      const results = [];
      if (mode === 'ten') {
        for (let i = 0; i < 7; i++) results.push(this._drawOnePet(0, false));
        results.push(this._drawOnePet(2, false));
        results.push(this._drawOnePet(3, false));
        results.push(this._drawOnePet(4, true));
      } else if (mode === 'triple') {
        results.push(this._drawOnePet(0, false));
        results.push(this._drawOnePet(1, false));
        results.push(this._drawOnePet(2, true));
      } else if (mode === 'gem_wish') {
        results.push(this._drawOnePet(2, true));
      } else {
        results.push(this._drawOnePet(0, false));
      }

      if (this.state.unlockedPets.length >= 4) this.unlockAchievement('pet_collector');
      if (this.state.unlockedPets.length >= 12) this.unlockAchievement('pet_master_12');
      if (this.state.unlockedPets.length >= 24) this.unlockAchievement('pet_legend_24');

      const bestWon = [...results].sort((a, b) => (b.tier || 0) - (a.tier || 0))[0];
      this.state.equippedPet = bestWon.id;
      this.world.setPet(bestWon.id);
      this.world.showGachaPet(bestWon.id);
      this.sound.playGachaReveal();

      const cx = window.innerWidth * 0.5;
      const cy = window.innerHeight * 0.34;
      if (mode === 'ten' || (bestWon.tier || 0) >= 5) {
        this.sound.playUltimateCutIn();
        this.fx.screenFlash('rgba(250, 204, 21, 0.44)', 0.44);
        this.fx.meteorShower(18);
        this.fx.launchFirework(window.innerWidth * 0.22, window.innerHeight * 0.24);
        this.fx.launchFirework(window.innerWidth * 0.50, window.innerHeight * 0.18);
        this.fx.launchFirework(window.innerWidth * 0.78, window.innerHeight * 0.24);
        this.fx.confettiBurst(cx, cy, 72);
      } else if ((bestWon.tier || 0) >= 4 || mode === 'triple') {
        this.fx.screenFlash('rgba(250, 204, 21, 0.36)', 0.36);
        this.fx.meteorShower(10);
        this.fx.launchFirework(window.innerWidth * 0.28, window.innerHeight * 0.25);
        this.fx.launchFirework(window.innerWidth * 0.72, window.innerHeight * 0.25);
        this.fx.confettiBurst(cx, cy, 56);
      } else {
        this.fx.confettiBurst(cx, cy, 36);
        this.fx.magicDustBurst(cx, cy, 24);
      }

      if (this.state.autoRead) {
        if (mode === 'ten') {
          const newCount = results.filter((r) => r.isNew).length;
          this.sound.speak(`哇！十連抽星河大爆發！最高轉出${bestWon.rarity}，${bestWon.name}！一共解鎖 ${newCount} 隻新神獸！`);
        } else if (mode === 'triple') {
          this.sound.speak(`哇！三連抽大豐收！獲得 ${results.map((r) => r.name).join('、')}！`);
        } else {
          this.sound.speak(`哇！恭喜轉出${bestWon.rarity}守護神獸，${bestWon.name}！${bestWon.desc}`);
        }
      }
      this.gachaRolling = false;
      this.gachaLastWon = bestWon;
      this.gachaLastBatch = results;
      this.saveState();
      this.render();
    }, 760);
  }

  petCheerInteract(petId, el) {
    const pet = PET_CATALOG.find((p) => p.id === petId);
    if (!pet) return;
    const r = el ? el.getBoundingClientRect() : { left: window.innerWidth * 0.5, top: window.innerHeight * 0.4, width: 0, height: 0 };
    this.sound.playSparkleBurst();
    this.fx.heartBurst(r.left + r.width / 2, r.top + 24, 14);
    this.fx.floatText(r.left + r.width / 2, r.top, pet.cheer || '一起加油！', pet.color || '#f59e0b');
    if (this.state.autoRead) {
      this.sound.speak(pet.cheer || `${pet.name}陪你一起加油！`);
    }
  }

  equipPet(petId) {
    if (!this.state.unlockedPets.includes(petId)) return;
    this.sound.playPop();
    this.state.equippedPet = petId;
    this.world.setPet(petId);
    if (this.view === 'gacha') {
      this.world.showGachaPet(petId);
    } else {
      this.world.cheerPet();
    }
    const pet = PET_CATALOG.find((p) => p.id === petId);
    if (pet && this.state.autoRead) {
      this.sound.speak(`${pet.name}上場陪你一起闖關！`);
    }
    this.saveState();
    this.render();
  }

  openReport() {
    this.clearAutoTimers();
    this.sound.playTap();
    this.sound.stopSpeak();
    this.view = 'report';
    this.render();
  }

  getPetArt(petId) {
    const art = window.__ART__ || {};
    const ls = art.lessons || {};
    const ps = art.pets || {};
    if (ps[petId]) return ps[petId];
    const map = {
      shiba: art.badge,
      unicorn: ls.g1_L3,
      koi: ls.g1_L6,
      bunny: ls.g2_L7,
      sheep: ls.g2_L10,
      deer: ls.g2_L8,
      alien: ls.g1_L5,
      panda: ls.g2_L11,
      lion: ls.g1_L7,
      butterfly: ls.g2_L12,
      dino: ls.g2_L9,
      dragon: art.boss,
    };
    return map[petId] || art.badge || '';
  }

  renderStageOverlays() {
    if (this.view === 'play' || this.view === 'victory') return;
    const stageTop = document.getElementById('stage-overlay-top');
    const stageBot = document.getElementById('stage-overlay-bot');
    const actorEl = document.getElementById('pixar-stage-actor');
    const bgArt = document.getElementById('stage-bg-art');
    const stageWrap = document.getElementById('stage-3d-wrap');
    if (!stageTop || !stageBot) return;

    const currentPet = PET_CATALOG.find((p) => p.id === this.state.equippedPet) || PET_CATALOG[0];
    const lessonId = this.view !== 'gacha' ? this.getCurrentLessonId() : null;
    const lessonArt = lessonId && window.__ART__ && window.__ART__.lessons && window.__ART__.lessons[lessonId];
    const badgeArt = this.getPetArt(currentPet.id);

    if (bgArt) {
      const targetUrl = lessonArt || (window.__ART__ && window.__ART__.sky) || '';
      if (bgArt.dataset.artKey !== (lessonId || 'sky')) {
        bgArt.dataset.artKey = lessonId || 'sky';
        bgArt.style.backgroundImage = `url("${targetUrl}")`;
        bgArt.classList.remove('scene-pop-in');
        void bgArt.offsetWidth;
        bgArt.classList.add('scene-pop-in');
      }
    }

    if (actorEl) {
      if (this.view === 'gacha' || lessonArt) {
        actorEl.innerHTML = '';
        if (stageWrap) stageWrap.classList.remove('has-hero-actor');
      } else {
        if (stageWrap) stageWrap.classList.add('has-hero-actor');
        actorEl.innerHTML = `
          <button type="button" class="pixar-actor-card" id="btn-pixar-actor" title="點點守護夥伴！">
            <img class="pixar-actor-img" src="${badgeArt}" alt="${escapeHtml(currentPet.name)}" />
            <span class="pixar-actor-pill">${escapeHtml(currentPet.name)}</span>
          </button>
        `;
        const actorBtn = document.getElementById('btn-pixar-actor');
        if (actorBtn) {
          actorBtn.onclick = () => {
            this.sound.playSparkleBurst();
            const r = actorBtn.getBoundingClientRect();
            this.fx.confettiBurst(r.left + r.width / 2, r.top + r.height / 2, 28);
            this.fx.floatText(r.left + r.width / 2, r.top, '一起出發闖關！', '#fde047');
          };
        }
      }
    }

    let label = this.state.grade === 'k2'
      ? '幼兒中班・ㄅㄆㄇ識字奇幻島'
      : this.state.grade === 'g1'
        ? '一年級・天空童話王國'
        : '二年級・奇幻閱讀王國';
    if (this.view === 'hub' && this.hoverLesson) {
      label = `${this.hoverLesson.code}《${stripDisplayEmojis(this.hoverLesson.title)}》`;
    } else if (this.view === 'study' && this.activeLesson) {
      label = `${this.activeLesson.code}《${stripDisplayEmojis(this.activeLesson.title)}》`;
    } else if (this.view === 'gacha') {
      label = '守護神獸扭蛋殿堂';
    } else if (this.view === 'report') {
      label = '家長專區・學習診斷中心';
    }

    stageTop.innerHTML = `
      <div class="scene-label-tag">${renderVerticalZhuyin(label, 'inline')}</div>
    `;

    if (this.view === 'gacha') {
      stageBot.innerHTML = '';
    } else {
      const lCfg = lessonId && LESSON_FX_CONFIG[lessonId];
      stageBot.innerHTML = `
        ${lCfg
          ? `<button type="button" class="stage-fx-trigger-btn" id="btn-stage-fx">${iconSingleStarMini()} <span>${escapeHtml(lCfg.action)}</span></button>`
          : `<div></div>`}
        <button type="button" class="pet-partner-tag" id="btn-stage-pet" title="更換守護神獸">
          <img class="pet-mini-avatar" src="${badgeArt}" alt="" />
          <span>夥伴・${escapeHtml(currentPet.name)}</span>
        </button>
      `;
      const fxBtn = document.getElementById('btn-stage-fx');
      if (fxBtn && lessonId) {
        fxBtn.onclick = (e) => {
          e.stopPropagation();
          const r = stageWrap ? stageWrap.getBoundingClientRect() : fxBtn.getBoundingClientRect();
          this.triggerLessonFX(lessonId, r.left + r.width * 0.5, r.top + r.height * 0.48, 1.2);
        };
      }
      const petBtn = document.getElementById('btn-stage-pet');
      if (petBtn) petBtn.onclick = (e) => { e.stopPropagation(); this.openGacha(); };
    }
  }

  render() {
    const activeQ = (this.view === 'play' && this.session && this.session.questions)
      ? this.session.questions[this.session.index]
      : null;
    this.syncVoiceProfile(activeQ);
    const isImmersiveGame = this.view === 'play' || this.view === 'victory';
    const wasImmersive = document.body.classList.contains('in-play');
    document.body.classList.toggle('in-play', isImmersiveGame);
    if (wasImmersive !== isImmersiveGame && !isImmersiveGame) {
      requestAnimationFrame(() => this.world.resize());
    }

    // Update Global Hub HUD Bar
    const coinsVal = document.getElementById('hud-coins-val');
    if (coinsVal) coinsVal.textContent = this.state.coins;
    const gemsVal = document.getElementById('hud-gems-val');
    if (gemsVal) gemsVal.textContent = this.state.gems;

    const btnGacha = document.getElementById('btn-open-gacha');
    if (btnGacha) {
      btnGacha.innerHTML = `${iconGachaGlobe(20)} <span>神獸扭蛋</span>`;
      btnGacha.onclick = () => this.openGacha();
    }

    const btnReport = document.getElementById('btn-open-report');
    if (btnReport) {
      btnReport.innerHTML = `${iconReportChart(20)} <span>家長報告</span>`;
      btnReport.onclick = () => this.openReport();
    }

    const btnZhuyin = document.getElementById('btn-toggle-zhuyin');
    if (btnZhuyin) {
      btnZhuyin.innerHTML = `<span class="zy-mini-stack"><span>ㄅ</span><span>ㄆ</span><span>ㄇ</span></span> <span>${this.state.showZhuyin ? '注音開' : '注音關'}</span>`;
      btnZhuyin.classList.toggle('active-toggle', this.state.showZhuyin);
      btnZhuyin.onclick = () => {
        this.sound.playTap();
        this.state.showZhuyin = !this.state.showZhuyin;
        this.saveState();
        this.render();
      };
    }

    const btnVoice = document.getElementById('btn-toggle-voice');
    if (btnVoice) {
      btnVoice.innerHTML = `${iconSpeaker(this.state.autoRead, 19)} <span>${this.state.autoRead ? '語音開' : '靜音'}</span>`;
      btnVoice.classList.toggle('active-toggle', this.state.autoRead);
      btnVoice.onclick = () => {
        this.state.autoRead = !this.state.autoRead;
        this.sound.autoRead = this.state.autoRead;
        if (!this.state.autoRead) this.sound.stopSpeak();
        this.saveState();
        this.render();
      };
    }

    const btnBgm = document.getElementById('btn-toggle-bgm');
    if (btnBgm) {
      btnBgm.innerHTML = `${iconMusicNote(this.sound.bgmOn, 18)} <span>${this.sound.bgmOn ? '配樂開' : '配樂'}</span>`;
      btnBgm.classList.toggle('active-toggle', this.sound.bgmOn);
      btnBgm.onclick = () => {
        this.sound.toggleBgm();
        this.render();
      };
    }

    const brandHome = document.getElementById('btn-brand-home');
    if (brandHome) brandHome.onclick = () => this.goHub();

    this.renderStageOverlays();

    const deck = document.getElementById('main-deck');
    if (this.view === 'hub') this.renderHub(deck);
    else if (this.view === 'study') this.renderStudy(deck);
    else if (this.view === 'custom_picker') this.renderCustomPicker(deck);
    else if (this.view === 'play') this.renderPlay(deck);
    else if (this.view === 'victory') this.renderVictory(deck);
    else if (this.view === 'gacha') this.renderGacha(deck);
    else if (this.view === 'report') this.renderReport(deck);
  }

  renderHub(deck) {
    const g = this.state.grade;
    const isK2 = g === 'k2';
    const lessons = this.getLessons();
    const mistakesCount = this.getGradeMistakes().length;
    const bossStars = this.state.stars[`boss_${g}`] || 0;
    const earnedStars = lessons.reduce((acc, l) => acc + (this.state.stars[l.id] || 0), 0);
    const maxStars = lessons.length * 3;
    const dp = this.ensureDailyProgress();
    const dailyCleared = Math.min(3, dp.cleared || 0);
    const dailyPct = Math.round((dailyCleared / 3) * 100);
    const achCount = (this.state.achievements || []).length;
    const isChallenge = Boolean(this.state.challengeMode);

    deck.innerHTML = `
      <div class="hub-world-topbar">
        <div class="grade-switch-group" role="tablist" aria-label="選擇學習年段">
          <button id="tab-grade-k2" class="grade-island-tab ${g === 'k2' ? 'is-active k2-theme' : ''}">
            <span class="grade-tab-main">幼兒中班</span>
            <span class="grade-tab-sub">注音啟蒙・生活識字</span>
          </button>
          <button id="tab-grade-1" class="grade-island-tab ${g === 'g1' ? 'is-active g1-theme' : ''}">
            <span class="grade-tab-main">國小一年級</span>
            <span class="grade-tab-sub">115 南一版上學期</span>
          </button>
          <button id="tab-grade-2" class="grade-island-tab ${g === 'g2' ? 'is-active g2-theme' : ''}">
            <span class="grade-tab-main">國小二年級</span>
            <span class="grade-tab-sub">115 南一版上學期</span>
          </button>
        </div>

        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" id="btn-hub-trophy" class="hub-trophy-chip" title="查看冒險榮譽勳章">
            ${iconTrophyBadge(19)} <span>勳章 ${achCount} / ${ACHIEVEMENTS.length}</span>
          </button>
          <div class="hub-star-summary">
            ${renderStarsSvg(3, 20)}
            <span>本章節星章 <strong>${earnedStars} / ${maxStars}</strong></span>
          </div>
        </div>
      </div>

      <div class="hub-engagement-bar">
        <div class="daily-quest-banner">
          <div class="daily-quest-left">
            ${iconMilestoneChest(dp.claimed, true, 34)}
            <div class="daily-quest-info">
              <div class="daily-quest-title">
                今日冒險任務：完成 ${dailyCleared} / 3 回合闖關${dp.claimed ? '（已領取今日大寶箱！）' : '領 +60 金幣 ＆ +3 寶石'}
              </div>
              <div class="daily-quest-track">
                <div class="daily-quest-fill" style="width:${dailyPct}%"></div>
              </div>
            </div>
          </div>
          ${dailyCleared >= 3 && !dp.claimed ? `
            <button type="button" id="btn-claim-daily" class="toy-btn coral sm">領取大寶箱</button>
          ` : ''}
        </div>

        <div class="mode-challenge-card ${isChallenge ? 'is-challenge' : ''}">
          <div style="display:flex;align-items:center;gap:6px;font-size:0.84rem;font-weight:900;color:${isChallenge ? '#9a3412' : '#3730a3'};line-height:1.35;">
            ${isChallenge ? iconLightningChallenge(18) : iconDiceRandom(18)}
            <span>${isChallenge ? '學霸模式・高階互動題優先＋1.5 倍金幣' : '每次進入皆隨機出題・順序與題型都不同'}</span>
          </div>
          <div class="mode-switch-group" role="group" aria-label="切換挑戰難度">
            <button type="button" id="btn-mode-std" class="mode-pill-btn ${!isChallenge ? 'is-active' : ''}">標準冒險</button>
            <button type="button" id="btn-mode-chal" class="mode-pill-btn ${isChallenge ? 'is-active is-bolt' : ''}">
              ${iconLightningChallenge(15)} <span>學霸挑戰</span>
            </button>
          </div>
        </div>
      </div>

      <div class="featured-portals-grid">
        <div class="portal-card boss-portal">
          <div class="portal-crest">${iconBossCrest(40)}</div>
          <div class="portal-info">
            <div class="portal-title-row">
              <h2 class="portal-title">${isK2 ? '識字狀元總挑戰' : '魔王總複習決戰'}</h2>
              ${renderStarsSvg(bossStars, 18)}
            </div>
            <p class="portal-desc">跨課隨機 12 關大考驗・三星通關解鎖傳說神獸</p>
          </div>
          <button id="btn-start-boss" class="toy-btn coral portal-cta-btn">立即挑戰</button>
        </div>

        <div class="portal-card custom-portal">
          <div class="portal-crest">${iconCompassQuest(40)}</div>
          <div class="portal-info">
            <h2 class="portal-title">自選課次特訓</h2>
            <p class="portal-desc">自由勾選段考或月考範圍，隨機抽題強化練習</p>
          </div>
          <button id="btn-open-custom" class="toy-btn primary portal-cta-btn">選擇範圍</button>
        </div>

        <div class="portal-card mistake-portal">
          <div class="portal-crest">${iconMistakeShield(40)}</div>
          <div class="portal-info">
            <h2 class="portal-title">錯題黃金修練（${mistakesCount}）</h2>
            <p class="portal-desc">${mistakesCount > 0 ? '自動收錄答錯題目，針對弱點一題一題學會' : '目前沒有待修練錯題，保持超棒狀態！'}</p>
          </div>
          <button id="btn-start-mistakes" class="toy-btn mint portal-cta-btn" ${mistakesCount === 0 ? 'disabled' : ''}>
            ${mistakesCount > 0 ? '開始修練' : '全數掌握'}
          </button>
        </div>
      </div>

      <div class="hub-section-heading">
        <h2 class="hub-section-title">${isK2 ? '選擇主題島嶼・每關 15 題隨機抽出 9 關互動冒險' : '選擇課次島嶼・每課 16 題大題庫隨機抽出 9 關多元互動'}</h2>
      </div>

      <div class="lessons-grid" id="lessons-grid"></div>
    `;

    document.getElementById('tab-grade-k2').onclick = () => this.switchGrade('k2');
    document.getElementById('tab-grade-1').onclick = () => this.switchGrade('g1');
    document.getElementById('tab-grade-2').onclick = () => this.switchGrade('g2');
    document.getElementById('btn-hub-trophy').onclick = () => this.openReport();
    document.getElementById('btn-mode-std').onclick = () => this.setChallengeMode(false);
    document.getElementById('btn-mode-chal').onclick = () => this.setChallengeMode(true);
    const claimBtn = document.getElementById('btn-claim-daily');
    if (claimBtn) claimBtn.onclick = () => this.claimDailyReward();
    document.getElementById('btn-start-boss').onclick = () => this.startBossBattle();
    document.getElementById('btn-open-custom').onclick = () => this.openCustomPicker();
    const mBtn = document.getElementById('btn-start-mistakes');
    if (mistakesCount > 0) mBtn.onclick = () => this.startMistakeReview();

    const grid = document.getElementById('lessons-grid');
    lessons.forEach((l) => {
      const st = this.state.stars[l.id] || 0;
      const thumbSrc = (window.__ART__ && window.__ART__.lessons && window.__ART__.lessons[l.id]) || '';
      const isLessonK2 = l.id.startsWith('k2_');
      const lCfg = LESSON_FX_CONFIG[l.id] || {};
      const focusText = lCfg.focus || '核心字詞・語句理解・9 關互動闖關';
      const bankSize = (l.questions && l.questions.length) || 9;
      const seenCount = Math.min(bankSize, ((this.state.seenQuestionIds && this.state.seenQuestionIds[l.id]) || []).length);
      const isExploredAll = seenCount >= bankSize && bankSize > 0;

      const card = document.createElement('div');
      card.className = 'lesson-card lesson-card-3d';
      card.id = `card-${l.id}`;
      card.dataset.lessonId = l.id;
      card.innerHTML = `
        <div class="lesson-3d-thumb">
          <img class="lesson-3d-img" src="${thumbSrc}" alt="${escapeHtml(stripDisplayEmojis(l.title))}" draggable="false" />
          <span class="lesson-3d-gloss"></span>
          <span class="lesson-3d-code">${escapeHtml(l.code)}</span>
          <span class="lesson-3d-stars">${renderStarsSvg(st, 20)}</span>
        </div>
        <div class="lesson-card-body">
          <h3 class="lesson-name">${this.fmtText(l.title)}</h3>
          <span class="lesson-explore-pill ${isExploredAll ? 'is-complete' : ''}">
            ${iconDiceRandom(15)} <span>隨機 ${bankSize} 題・已探索 ${seenCount}/${bankSize}</span>
          </span>
          <p class="lesson-focus-meta">${renderVerticalZhuyin(focusText, 'inline')}</p>
          <div class="lesson-btn-row">
            <button type="button" class="toy-btn sun sm lesson-action-btn" id="study-${l.id}">
              ${iconBookCards(17)} <span>${isLessonK2 ? '字卡導讀' : '課前導讀'}</span>
            </button>
            <button type="button" class="toy-btn primary sm lesson-action-btn" id="play-${l.id}">
              ${iconPlayTriangle(15)} <span>隨機闖關</span>
            </button>
          </div>
        </div>
      `;

      card.onpointerenter = (e) => {
        if (e && e.pointerType && e.pointerType !== 'mouse') return;
        const changed = !this.hoverLesson || this.hoverLesson.id !== l.id;
        this.hoverLesson = l;
        this.world.setScene(l.scene);
        this.renderStageOverlays();
        const now = performance.now();
        if (changed && now - this._lastHoverSfxAt > 260) {
          this._lastHoverSfxAt = now;
          this.sound.playLessonSFX(l.id);
        }
      };

      card.onpointermove = (e) => {
        if (e && e.pointerType && e.pointerType !== 'mouse') return;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
        const py = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
        card.style.setProperty('--ix', `${(-px * 10).toFixed(1)}px`);
        card.style.setProperty('--iy', `${(-py * 8).toFixed(1)}px`);
        card.style.setProperty('--gx', `${Math.round((px + 0.5) * 100)}%`);
      };

      card.onpointerleave = () => {
        card.style.setProperty('--ix', '0px');
        card.style.setProperty('--iy', '0px');
      };

      grid.appendChild(card);

      document.getElementById(`study-${l.id}`).onclick = (e) => {
        e.stopPropagation();
        const r = card.getBoundingClientRect();
        this.openStudy(l.id);
        this.triggerLessonFX(l.id, r.left + r.width / 2, r.top + 60, 0.7);
      };

      document.getElementById(`play-${l.id}`).onclick = (e) => {
        e.stopPropagation();
        const r = card.getBoundingClientRect();
        this.startLesson(l.id);
        this.triggerLessonFX(l.id, r.left + r.width / 2, r.top + 60, 0.85);
      };

      card.onclick = (e) => {
        if (e.target && e.target.closest && e.target.closest('button')) return;
        const r = card.getBoundingClientRect();
        this.startLesson(l.id);
        this.triggerLessonFX(l.id, e.clientX || (r.left + r.width / 2), e.clientY || (r.top + 60), 0.85);
      };
    });
  }

  renderStudy(deck) {
    const l = this.activeLesson;
    if (!l) return this.goHub();
    const isK2 = l.id.startsWith('k2_');
    deck.innerHTML = `
      <div class="subview-header">
        <div>
          <span class="pedagogy-tag">點選圖卡即可聆聽標準發音與解說</span>
          <h2 class="subview-title">${escapeHtml(l.code)}・${this.fmtText(l.title)}</h2>
        </div>
        <div class="subview-actions">
          <button id="btn-study-back" class="toy-btn">${iconBackArrow(16)} <span>返回地圖</span></button>
          <button id="btn-study-go" class="toy-btn coral">${iconPlayTriangle(15)} <span>開始闖關</span></button>
        </div>
      </div>
      <div class="flashcards-grid ${isK2 ? 'k2-flashcards-grid' : ''}" id="study-cards-wrap"></div>
    `;
    document.getElementById('btn-study-back').onclick = () => this.goHub();
    document.getElementById('btn-study-go').onclick = () => {
      this.triggerLessonFX(l.id, window.innerWidth * 0.5, window.innerHeight * 0.35, 0.9);
      this.startLesson(l.id);
    };

    const wrap = document.getElementById('study-cards-wrap');
    l.studyCards.forEach((sc) => {
      const div = document.createElement('div');
      div.className = `study-card ${isK2 ? 'k2-study-card' : ''}`;
      if (isK2) {
        div.innerHTML = `
          <div class="k2-study-top">
            <span class="k2-study-illus">${getK2WordIllustrationSvg(sc.word, sc.pic)}</span>
            <span class="k2-study-hanzi">${escapeHtml(sc.word)}</span>
            <div class="study-zhuyin k2-study-zy">${renderVerticalZhuyin(sc.zhuyin, 'study')}</div>
          </div>
          <div class="study-tip-row">
            <span>${this.fmtText(sc.tip)}</span>
            <span class="study-spk-badge">${iconSpeaker(true, 18)}</span>
          </div>
        `;
      } else {
        div.innerHTML = `
          <div class="study-card-head">
            <div class="study-word">${this.fmtText(sc.word)}</div>
            <span class="study-spk-badge">${iconSpeaker(true, 18)}</span>
          </div>
          <div class="study-zhuyin">${renderVerticalZhuyin(sc.zhuyin, 'study')}</div>
          <div class="study-tip">${this.fmtText(sc.tip)}</div>
        `;
      }
      div.onclick = (e) => {
        const r = div.getBoundingClientRect();
        this.triggerLessonFX(l.id, e.clientX || (r.left + r.width / 2), e.clientY || (r.top + 30), 0.65);
        this.sound.speak(sc.tts || `${sc.word}。${sc.tip}`);
      };
      wrap.appendChild(div);
    });
  }

  renderCustomPicker(deck) {
    const lessons = this.getLessons();
    deck.innerHTML = `
      <div class="subview-header">
        <div>
          <span class="pedagogy-tag">考前重點複習</span>
          <h2 class="subview-title">勾選想練習的課次範圍</h2>
        </div>
        <div class="subview-actions">
          <button id="btn-custom-all" class="toy-btn sm">全部勾選</button>
          <button id="btn-custom-back" class="toy-btn sm">${iconBackArrow(16)} <span>返回地圖</span></button>
        </div>
      </div>
      <div class="scope-check-grid" id="scope-grid"></div>
      <div style="text-align:center;margin-top:18px;">
        <button id="btn-launch-custom" class="toy-btn coral" style="font-size:1.12rem;padding:13px 32px;">
          ${iconPlayTriangle(16)} <span>開始特訓（已選 ${this.customSelectedIds.size} 課）</span>
        </button>
      </div>
    `;
    document.getElementById('btn-custom-back').onclick = () => this.goHub();
    document.getElementById('btn-custom-all').onclick = () => {
      this.customSelectedIds = new Set(lessons.map((l) => l.id));
      this.render();
    };
    const launchBtn = document.getElementById('btn-launch-custom');
    launchBtn.disabled = this.customSelectedIds.size === 0;
    launchBtn.onclick = () => this.startCustomSession();

    const grid = document.getElementById('scope-grid');
    lessons.forEach((l) => {
      const checked = this.customSelectedIds.has(l.id);
      const thumbSrc = (window.__ART__ && window.__ART__.lessons && window.__ART__.lessons[l.id]) || '';
      const label = document.createElement('label');
      label.className = `scope-item ${checked ? 'is-checked' : ''}`;
      label.innerHTML = `
        <input type="checkbox" ${checked ? 'checked' : ''} />
        <img src="${thumbSrc}" alt="" class="scope-thumb-img" />
        <span class="scope-item-title">${escapeHtml(l.code)}《${this.fmtText(l.title)}》</span>
      `;
      label.querySelector('input').onchange = (e) => {
        if (e.target.checked) {
          this.customSelectedIds.add(l.id);
        } else {
          this.customSelectedIds.delete(l.id);
        }
        this.render();
      };
      grid.appendChild(label);
    });
  }

  renderQuestGemBar(s) {
    const total = s.questions.length;
    const nodes = s.questions.map((_, idx) => {
      const stepNum = idx + 1;
      const isDone = idx < s.index || (idx === s.index && (s.answered || s.finaleBuffer));
      const isCurrent = idx === s.index && !s.finaleBuffer;
      const isMilestone = stepNum === 3 || stepNum === 6;
      const isGrand = stepNum === total;
      const stateCls = isDone ? 'is-done' : isCurrent ? 'is-current' : 'is-upcoming';
      let inner = `<span class="gem-step-num">${stepNum}</span>`;
      if (isGrand) {
        inner = iconMilestoneChest(isDone, true, 20);
      } else if (isMilestone) {
        inner = iconMilestoneChest(Boolean(s.chestsClaimed[stepNum]), false, 20);
      }
      return `<div class="quest-gem-node ${stateCls} ${isMilestone || isGrand ? 'is-chest-node' : ''}">${inner}</div>`;
    }).join('');

    return `<div class="quest-gem-bar" aria-label="闖關進度第 ${s.index + 1} 關，共 ${total} 關">${nodes}</div>`;
  }

  renderGameTopHud(s, showSpeakBtn = true) {
    const stepNo = Math.min(s.questions.length, s.index + 1);
    const bossPct = Math.max(0, Math.round(this.world.bossHpRatio * 100));
    const isSlow = this.sound.isSlowSpeechActive();

    return `
      <div class="game-stage-hud">
        <button type="button" id="btn-play-exit" class="game-hud-back-btn" title="返回世界地圖">
          ${iconBackArrow(17)} <span>地圖</span>
        </button>

        <div class="game-hud-center">
          ${this.renderQuestGemBar(s)}
        </div>

        <div class="game-hud-right">
          <div class="game-hud-coin-pill" id="play-coins-chip">
            ${iconGoldCoin(20)} <span>${this.state.coins}</span>
          </div>
          <span class="game-hud-step-badge">第 ${stepNo} / ${s.questions.length} 關</span>
          ${showSpeakBtn ? `
            <button type="button" id="btn-speed-toggle" class="game-hud-speed-btn ${isSlow ? 'is-slow' : ''}" title="切換慢速清楚導讀／一般語速">
              <span>${isSlow ? '慢速開' : '慢速'}</span>
            </button>
            <button type="button" id="btn-speak-now" class="game-hud-speak-btn ${this.sound.isSpeaking ? 'speaking-pulse' : ''}" title="把整題與選項完整唸一遍">
              ${iconSpeaker(true, 20)} <span>唸題</span>
            </button>
          ` : ''}
        </div>
      </div>
      ${s.isBoss ? `
        <div class="game-boss-hp-strip">
          <span class="boss-hp-tag">魔王護盾 ${bossPct}%</span>
          <div class="boss-hp-rail"><div class="boss-hp-bar-fill" style="width:${bossPct}%"></div></div>
        </div>
      ` : ''}
      <div class="play-toast-layer" id="play-toast-layer" aria-live="polite"></div>
    `;
  }

  renderPlay(deck) {
    const s = this.session;
    const q = s.questions[s.index];

    if (s.finaleBuffer || s.stageBuffer) {
      this.renderStageBufferView(deck, s, q);
      return;
    }

    const effGrade = this.syncVoiceProfile(q);
    const isK2 = effGrade === 'k2';
    const isG1 = effGrade === 'g1';
    const isSlow = this.sound.isSlowSpeechActive();
    const showVisualGuide = isK2 || isG1 || isSlow;
    const visualCue = showVisualGuide ? getVisualQuestionCue(q) : null;

    const mode = q._arcadeMode || 'claw';
    const meta = HERO_STAGE_META[mode] || HERO_STAGE_META.claw;
    const skillMeta = getQuestionSkillMeta(q);
    const currentPet = PET_CATALOG.find((p) => p.id === this.state.equippedPet) || PET_CATALOG[0];
    const petImg = this.getPetArt(currentPet.id);
    const petStar = this.getPetStarRank(currentPet.id);
    const canHint = !s.answered && !q._hintShown && (s.hintsLeft || 0) > 0;
    const ultPct = Math.max(0, Math.min(100, Math.round(s.ultCharge || 0)));
    const canUlt = !s.answered && !q._ultUsed && ultPct >= 100;
    const ultBg = (window.__ART__ && window.__ART__.stages && window.__ART__.stages.ult_cutin) || '';
    const cutIn = this._ultCutInData;

    deck.innerHTML = `
      <div class="game-cabinet-shell ${q._ultUsed ? 'is-ult-empowered' : ''}" id="command-deck" style="--stage-accent:${meta.accent};">
        ${this.renderGameTopHud(s, true)}

        <div class="pet-ult-sidekick-bar ${canUlt ? 'is-ready' : ''} ${q._ultUsed ? 'is-active' : ''}">
          <button type="button" class="sidekick-pet-chip" id="btn-sidekick-cheer" title="點點守護神獸聽加油！">
            <img class="sidekick-pet-img" src="${petImg}" alt="${escapeHtml(currentPet.name)}" />
            <div class="sidekick-pet-meta">
              <span class="sidekick-pet-name">${escapeHtml(currentPet.name)} <em class="pet-star-tag">★${petStar}</em></span>
              <span class="sidekick-energy-label">${q._ultUsed ? '超必殺守護中・本關金幣 2 倍！' : canUlt ? '能量滿格！可發動神獸超必殺！' : `神獸必殺集氣 ${ultPct}%`}</span>
            </div>
          </button>
          <div class="sidekick-gauge-track" aria-hidden="true">
            <div class="sidekick-gauge-fill ${canUlt || q._ultUsed ? 'is-full' : ''}" style="width:${q._ultUsed ? 100 : ultPct}%"></div>
          </div>
          ${canUlt ? `
            <button type="button" id="btn-pet-ult" class="pet-ult-launch-btn">
              ${iconLightningChallenge(16)} <span>發動【${escapeHtml(currentPet.skillName || '神獸超必殺')}】</span>
            </button>
          ` : q._ultUsed ? `
            <span class="pet-ult-active-badge">${iconTrophyBadge(15)} <span>2x 金幣守護</span></span>
          ` : ''}
        </div>

        ${cutIn ? `
          <div class="ult-cutin-overlay" id="ult-cutin-overlay" style="${ultBg ? `background-image:url('${ultBg}')` : ''}">
            <div class="ult-cutin-speedlines"></div>
            <div class="ult-cutin-content">
              <img class="ult-cutin-pet-img" src="${cutIn.petImg}" alt="${escapeHtml(cutIn.petName)}" />
              <div class="ult-cutin-text">
                <span class="ult-cutin-tag">${escapeHtml(cutIn.element)}屬性・★${cutIn.starRank} 守護神獸超必殺</span>
                <div class="ult-cutin-skill">${escapeHtml(cutIn.skillName)}</div>
                <div class="ult-cutin-sub">${escapeHtml(cutIn.petName)}幫你照亮線索 ＋ 本題過關金幣 2 倍！</div>
              </div>
            </div>
          </div>
        ` : ''}

        <div class="game-task-signboard">
          <div class="task-sign-top-bar">
            <div class="task-sign-pills">
              <span class="task-mode-crest">${renderVerticalZhuyin(q._arcadeBadge || meta.badge, 'inline')}</span>
              <span class="task-skill-pill">${escapeHtml(skillMeta.tag)}</span>
              ${q._isCrownFinale ? `<span class="task-crown-pill">${iconTrophyBadge(15)} <span>壓軸挑戰・1.5 倍金幣</span></span>` : ''}
              ${s.isChallengeMode ? `<span class="task-crown-pill">${iconLightningChallenge(14)} <span>學霸 1.5x</span></span>` : ''}
              ${s.combo >= 2 ? `<span class="task-combo-pill ${s.combo >= 3 ? 'is-fever' : ''}">${s.combo} 連擊${s.combo >= 3 ? '・雙倍金幣' : ''}</span>` : ''}
            </div>
            ${!s.answered ? `
              <button type="button" id="btn-pet-hint" class="pet-hint-btn" ${!canHint ? 'disabled' : ''} title="向守護夥伴求救一次提示（未使用過關可換額外金幣！）">
                <img class="pet-hint-avatar" src="${petImg}" alt="" />
                ${iconHintBulb(16)}
                <span>${q._hintShown ? '已開啟錦囊' : `夥伴錦囊（${s.hintsLeft}）`}</span>
              </button>
            ` : ''}
          </div>
          <h2 class="question-prompt">${this.fmtText(q.prompt, q)}</h2>
          ${visualCue ? `
            <div class="visual-voice-guide-bar" id="visual-voice-guide-bar">
              <button type="button" class="visual-cue-pic-btn" id="btn-visual-cue-pic" title="點圖案聽完整題目導讀">
                <span class="visual-cue-svg-wrap">${visualCue.svg}</span>
              </button>
              <div class="visual-cue-guide-body">
                <div class="visual-cue-badges">
                  <span class="visual-guide-speed-chip ${isSlow ? 'is-slow' : ''}">${isK2 ? '中班慢速清楚導讀' : (isSlow ? '慢速清楚導讀' : '小一完整題目導讀')}</span>
                </div>
                <div class="visual-cue-step-text">${this.fmtText(visualCue.stepGuide, q)}</div>
              </div>
              <button type="button" id="btn-read-full-guide" class="toy-btn sm sun visual-guide-speak-btn">
                ${iconSpeaker(true, 17)} <span>把題目唸完</span>
              </button>
            </div>
          ` : ''}
          ${q._hintShown && q._hintText ? `
            <div class="pet-hint-bubble" id="pet-hint-bubble">
              <img class="pet-hint-avatar" src="${petImg}" alt="" />
              <span><strong>${escapeHtml(currentPet.name)}小提示：</strong>${this.fmtText(q._hintText, q)}</span>
            </div>
          ` : ''}
        </div>

        ${q.story ? `
          <div class="story-reading-box" id="story-box">
            <div class="story-scroll-text">${this.fmtText(q.story, q)}</div>
            <button type="button" id="btn-read-story" class="toy-btn sm sun story-listen-btn">
              ${iconSpeaker(true, 17)} <span>聽短文</span>
            </button>
          </div>
        ` : ''}

        <div id="interactive-arena" class="game-interactive-arena"></div>
        <div id="feedback-zone"></div>
      </div>
    `;

    document.getElementById('btn-play-exit').onclick = () => this.goHub();
    const speedBtn = document.getElementById('btn-speed-toggle');
    if (speedBtn) speedBtn.onclick = () => this.toggleSlowVoice();
    const hintBtn = document.getElementById('btn-pet-hint');
    if (hintBtn && canHint) hintBtn.onclick = () => this.usePetHint();
    const ultBtn = document.getElementById('btn-pet-ult');
    if (ultBtn && canUlt) ultBtn.onclick = () => this.triggerPetUltimate();
    const sidekickBtn = document.getElementById('btn-sidekick-cheer');
    if (sidekickBtn) sidekickBtn.onclick = () => this.petCheerInteract(currentPet.id, sidekickBtn);

    const speakFull = () => {
      if (q.type === 'bubble') this.sound.playCensorBeep();
      this.sound.speak(this.buildFullGuidedSpeech(q, s));
    };
    const speakBtn = document.getElementById('btn-speak-now');
    if (speakBtn) speakBtn.onclick = speakFull;
    const fullGuideBtn = document.getElementById('btn-read-full-guide');
    if (fullGuideBtn) fullGuideBtn.onclick = speakFull;
    const cuePicBtn = document.getElementById('btn-visual-cue-pic');
    if (cuePicBtn) cuePicBtn.onclick = speakFull;
    const storyBtn = document.getElementById('btn-read-story');
    if (storyBtn) storyBtn.onclick = () => this.sound.speak(q.story);

    const arena = document.getElementById('interactive-arena');

    if (mode === 'fill_blank') {
      this.renderFillBlankMode(arena, q, s);
    } else if (mode === 'sort_bucket') {
      this.renderSortBucketMode(arena, q, s);
    } else if (mode === 'link_pair') {
      this.renderLinkPairMode(arena, q, s);
    } else if (mode === 'char_morph') {
      this.renderCharMorphMode(arena, q, s);
    } else if (mode === 'word_bridge') {
      this.renderWordBridgeMode(arena, q, s);
    } else if (mode === 'magic_mirror') {
      this.renderMagicMirrorMode(arena, q, s);
    } else if (mode === 'story_theater') {
      this.renderStoryTheaterMode(arena, q, s);
    } else if (mode === 'dragon_boat') {
      this.renderDragonBoatMode(arena, q, s);
    } else if (mode === 'sky_lantern') {
      this.renderSkyLanternMode(arena, q, s);
    } else if (mode === 'treasure_compass') {
      this.renderTreasureCompassMode(arena, q, s);
    } else if (mode === 'monster_chef') {
      this.renderMonsterChefMode(arena, q, s);
    } else if (mode === 'dart') {
      if (isK2) this.renderK2SoundMode(arena, q, s, true);
      else this.renderDartMode(arena, q, s);
    } else if (mode === 'bubble_pop') {
      if (isK2) this.renderK2SoundMode(arena, q, s, false);
      else this.renderBubbleMode(arena, q, s);
    } else if (mode === 'alchemy') {
      if (isK2) this.renderK2SpellMode(arena, q, s);
      else this.renderAlchemyMode(arena, q, s);
    } else if (mode === 'claw') {
      this.renderClawMode(arena, q, s);
    } else if (mode === 'fish') {
      this.renderFishMode(arena, q, s);
    } else if (mode === 'feed') {
      this.renderFeedMode(arena, q, s);
    } else if (mode === 'chest_lock') {
      this.renderChestLockMode(arena, q, s);
    } else if (mode === 'memory') {
      this.renderMemoryMode(arena, q, s);
    } else if (mode === 'mole') {
      if (q.type === 'typo') this.renderTypoMode(arena, q, s, false);
      else if (isK2) this.renderK2MoleMode(arena, q, s);
      else this.renderQuizMoleMode(arena, q, s);
    } else if (mode === 'typo_laser') {
      this.renderTypoMode(arena, q, s, true);
    } else if (mode === 'train') {
      this.renderTrainMode(arena, q, s);
    } else if (mode === 'judge') {
      this.renderJudgeMode(arena, q, s);
    } else {
      this.renderClawMode(arena, q, s);
    }

    if (q._hintShown && !s.answered) {
      this.applyVisualHintOverlay(arena, q, s);
    }

    if (s.answered) {
      const fb = document.getElementById('feedback-zone');
      const isLast = s.index + 1 >= s.questions.length;
      const bodyExplain = cleanExplain(q.explain);
      const autoMs = s._autoAdvanceMs || 2400;
      const chestBanner = s.justOpenedChest
        ? `<div class="chest-bonus-pill">${iconMilestoneChest(true, false, 20)} <span>第 ${s.justOpenedChest} 關里程碑寶箱解鎖！額外獲得 +15 金幣 ＆ +1 寶石</span></div>`
        : '';
      const speakingNow = this.sound.isSpeaking && this.state.autoRead;

      fb.innerHTML = `
        <div class="feedback-sheet mastery-feedback-card ${s.isCorrect ? 'good' : 'retry'}" style="--auto-ms:${autoMs}ms;">
          <div class="feedback-main-col">
            ${chestBanner}
            <div class="feedback-headline-row">
              <span class="feedback-verdict-badge ${s.isCorrect ? 'is-good' : 'is-retry'}">
                ${s.isCorrect ? '答對過關！' : '重點解析'}
              </span>
              <span class="feedback-skill-chip">能力重點：${escapeHtml(skillMeta.tag)}</span>
              ${s.feedbackPaused ? `
                <span class="feedback-pause-active-pill" id="voice-sync-status">已暫停閱讀・看完請按下一關</span>
              ` : `
                <span class="voice-sync-pill ${speakingNow ? '' : 'done-speaking'}" id="voice-sync-status">
                  <span class="voice-dot ${speakingNow ? 'live' : 'done'}"></span>
                  <span>${speakingNow ? '語音詳解朗讀中・聽完自動下一關' : (isLast ? '準備開啟終極寶箱…' : '準備前往下一關…')}</span>
                </span>
              `}
            </div>
            <div class="feedback-explain-body">${this.fmtText(bodyExplain)}</div>
            ${!s.feedbackPaused ? `
              <div class="auto-advance-track">
                <div class="auto-advance-fill"></div>
              </div>
            ` : ''}
          </div>
          <div class="feedback-btn-col">
            <button type="button" id="btn-next-q" class="toy-btn ${s.isCorrect ? 'mint' : 'orange'} feedback-next-btn">
              <span>${isLast ? '開啟寶箱' : (s.feedbackPaused ? '看完了・下一關' : '下一關')}</span> ${iconPlayTriangle(14)}
            </button>
            ${!s.feedbackPaused ? `
              <button type="button" id="btn-pause-fb" class="toy-btn sm feedback-pause-btn">停住看詳解</button>
            ` : ''}
          </div>
        </div>
      `;
      document.getElementById('btn-next-q').onclick = () => this.nextQuestion();
      const pauseBtn = document.getElementById('btn-pause-fb');
      if (pauseBtn) pauseBtn.onclick = () => this.togglePauseFeedback();
    }
  }

  applyVisualHintOverlay(arena, q, s) {
    if (!arena || !q || s.answered) return;
    if (Array.isArray(q._eliminatedOpts) && q._eliminatedOpts.length && Array.isArray(q.shuffledOptions)) {
      const elimSet = new Set(q._eliminatedOpts);
      arena.querySelectorAll('[data-opt-idx]').forEach((btn) => {
        const idx = Number(btn.dataset.optIdx);
        const val = q.shuffledOptions[idx];
        if (elimSet.has(val)) {
          btn.classList.add('hint-eliminated');
          btn.disabled = true;
        }
      });
    }
    if (q.type === 'typo' && !q.caughtBug && Array.isArray(q._hintCharRange)) {
      const [lo, hi] = q._hintCharRange;
      for (let i = lo; i <= hi; i++) {
        const el = document.getElementById(`char-tile-${i}`);
        if (el) el.classList.add('hint-glow-target');
      }
    }
    if (q.type === 'train' && q._hintTrainText) {
      arena.querySelectorAll('.train-pool-car-btn').forEach((btn) => {
        const idx = Number(btn.dataset.optIdx);
        const car = q.poolCarriages && q.poolCarriages[idx];
        if (car && car.text === q._hintTrainText) {
          btn.classList.add('hint-glow-target');
        }
      });
    }
    if ((q.type === 'memory' || q.type === 'k2_match') && typeof q._hintPairId === 'number') {
      arena.querySelectorAll(`.mem-card-btn[data-pair-id="${q._hintPairId}"]`).forEach((btn) => {
        if (!btn.classList.contains('is-matched')) btn.classList.add('hint-glow-target');
      });
    }
  }

  renderStageBufferView(deck, s, q) {
    const currentPet = PET_CATALOG.find((p) => p.id === this.state.equippedPet) || PET_CATALOG[0];
    const petImg = this.getPetArt(currentPet.id);

    if (s.finaleBuffer) {
      deck.innerHTML = `
        <div class="game-cabinet-shell" id="command-deck" style="--stage-accent:#d97706;">
          ${this.renderGameTopHud(s, false)}
          <div class="stage-ready-card finale-mode" id="stage-ready-card" style="--buf-ms:${s.bufferDurationMs || 1950}ms; --ready-accent:#d97706;">
            <div class="stage-ready-top-pill">全數挑戰完成・共 ${s.questions.length} 關</div>
            <div class="stage-ready-hero-showcase anim-chest_lock">
              <div class="stage-ready-aura"></div>
              ${getHeroRigByMode('chest_lock', 'unlocked')}
            </div>
            <h2 class="stage-ready-title">${this.fmtText('黃金皇冠大寶箱開啟！')}</h2>
            <p class="stage-ready-sub">${this.fmtText('正在結算本課榮譽星章、冒險金幣與學習成果')}</p>
            <div class="buffer-rocket-wrap">
              <div class="buffer-rocket-track"><div class="buffer-rocket-fill"></div></div>
            </div>
            <button type="button" id="btn-buffer-go" class="toy-btn sun stage-ready-go-btn">
              <span>查看成果與領獎</span> ${iconPlayTriangle(15)}
            </button>
          </div>
        </div>
      `;
      document.getElementById('btn-play-exit').onclick = () => this.goHub();
      const card = document.getElementById('stage-ready-card');
      const goBtn = document.getElementById('btn-buffer-go');
      if (goBtn) goBtn.onclick = (e) => { e.stopPropagation(); this.finishSession(); };
      if (card) card.onclick = () => this.finishSession();
      return;
    }

    const mode = q._arcadeMode || 'claw';
    const meta = HERO_STAGE_META[mode] || HERO_STAGE_META.claw;
    const skillMeta = getQuestionSkillMeta(q);
    const stepNo = s.index + 1;
    const total = s.questions.length;

    // Motivating treasure milestone teaser for kids
    let kidQuestHook = '';
    if (stepNo <= 3) {
      const rem = 3 - stepNo + 1;
      kidQuestHook = stepNo === 3
        ? '本關答對即可開啟【第 3 關黃金小寶箱】領寶石！'
        : `再闖 ${rem} 關就能打開【第 3 關黃金小寶箱】！`;
    } else if (stepNo <= 6) {
      const rem = 6 - stepNo + 1;
      kidQuestHook = stepNo === 6
        ? '本關答對即可開啟【第 6 關黃金小寶箱】領寶石！'
        : `再闖 ${rem} 關就能打開【第 6 關黃金小寶箱】！`;
    } else {
      const rem = total - stepNo + 1;
      kidQuestHook = stepNo === total
        ? '最後決戰！過關開啟【終極皇冠大寶箱】！'
        : `距離【終極皇冠大寶箱】只剩最後 ${rem} 關！`;
    }

    // Adventure Island Stepping-Stone Map with hopping Guardian Pet
    const islandNodesHtml = s.questions.map((_, idx) => {
      const num = idx + 1;
      const done = idx < s.index;
      const cur = idx === s.index;
      const isChest = num === 3 || num === 6 || num === total;
      return `
        <div class="island-step-stone ${done ? 'done' : cur ? 'current' : 'upcoming'}">
          ${cur ? `<img class="island-pet-hopper" src="${petImg}" alt="${escapeHtml(currentPet.name)}" />` : ''}
          <span class="stone-disc">
            ${isChest ? iconMilestoneChest(done, num === total, 18) : num}
          </span>
        </div>
      `;
    }).join('');

    deck.innerHTML = `
      <div class="game-cabinet-shell" id="command-deck" style="--stage-accent:${meta.accent};">
        ${this.renderGameTopHud(s, false)}

        <div class="stage-ready-card" id="stage-ready-card" style="background:${meta.bgGrad}; --ready-accent:${meta.accent}; --buf-ms:${s.bufferDurationMs || 2150}ms;">
          <div class="quest-island-strip">
            <div class="island-stones-row">${islandNodesHtml}</div>
            <div class="quest-hook-pill">${iconGoldCoin(18)} <span>${escapeHtml(kidQuestHook)}</span></div>
          </div>

          <div class="stage-ready-top-row">
            <span class="stage-ready-step-pill">第 ${stepNo} / ${total} 關・準備登場</span>
            <span class="stage-ready-mode-tag">${renderVerticalZhuyin(q._arcadeBadge || meta.badge, 'inline')}</span>
          </div>

          <div class="stage-ready-hero-showcase anim-${mode}">
            <div class="stage-ready-aura"></div>
            ${getHeroRigByMode(mode)}
          </div>

          <h2 class="stage-ready-title">${this.fmtText(meta.readyTitle)}</h2>
          <p class="stage-ready-sub">${this.fmtText(meta.readyAction)}</p>

          <div class="parent-value-strip">
            <span class="parent-value-badge">本關訓練能力</span>
            <span class="parent-value-text"><strong>${escapeHtml(skillMeta.tag)}</strong>｜${escapeHtml(skillMeta.parentNote)}</span>
          </div>

          <div class="buffer-rocket-wrap">
            <div class="buffer-rocket-track">
              <div class="buffer-rocket-fill"></div>
            </div>
          </div>

          <button type="button" id="btn-buffer-go" class="toy-btn coral stage-ready-go-btn">
            ${iconPlayTriangle(15)} <span>立即開始挑戰</span>
          </button>
        </div>
      </div>
    `;

    document.getElementById('btn-play-exit').onclick = () => this.goHub();
    const card = document.getElementById('stage-ready-card');
    const goBtn = document.getElementById('btn-buffer-go');
    if (goBtn) {
      goBtn.onclick = (e) => {
        e.stopPropagation();
        this.enterActiveStage();
      };
    }
    if (card) {
      card.onclick = () => this.enterActiveStage();
    }
  }

  renderArcadeContextBanner(q, s) {
    const isK2 = Boolean(q.id && q.id.startsWith('k2_'));
    if (isK2 && q.fixedPart && q.resultChar) {
      const firstIsMissing = q.missingPos === 'first';
      const fixedSlotHtml = `<button type="button" class="alchemy-slot k2-zy-slot k2-fixed-tap" id="btn-k2-fixed-zy" title="點我聽注音發音">${renderVerticalZhuyin(q.fixedPart, 'bubble')}</button>`;
      const mysterySlotHtml = `<div class="alchemy-slot k2-zy-slot ${s.answered ? 'result-forged' : 'mystery'}">${s.answered ? renderVerticalZhuyin(q.answer, 'bubble') : '？'}</div>`;
      const slot1Html = firstIsMissing ? mysterySlotHtml : fixedSlotHtml;
      const slot2Html = !firstIsMissing ? mysterySlotHtml : fixedSlotHtml;
      const toneHtml = q.toneLabel ? `<span class="k2-tone-pill">${escapeHtml(q.toneLabel)}</span>` : '';
      return `
        <div class="alchemy-arena k2-spell-arena context-workbench">
          <button type="button" class="k2-hero-clue-card compact" id="btn-k2-clue" title="點我聽拼音提示">
            <span class="k2-clue-illus">${getK2WordIllustrationSvg(q.resultChar, q.pic)}</span>
            <span class="k2-speak-tag">${iconSpeaker(true, 16)} <span>聽拼音</span></span>
          </button>
          <div class="alchemy-formula">
            ${slot1Html}
            <div class="alchemy-plus">＋</div>
            ${slot2Html}
            ${toneHtml}
            <div class="alchemy-plus">＝</div>
            <button type="button" class="alchemy-slot k2-hanzi-goal ${s.answered ? 'result-forged' : ''}" id="btn-k2-goal-hanzi" title="點我聽國字發音">
              ${s.answered ? renderCharWithZhuyin(q.resultChar, q.fullZhuyin, 'k2ruby') : escapeHtml(q.resultChar)}
            </button>
          </div>
        </div>
      `;
    }
    if (isK2 && (q.pic || q.charFocus || q.hintZhuyin)) {
      const refWord = q.charFocus || q.resultChar || q.answer || '';
      return `
        <div class="k2-clue-bar-wrap">
          <button type="button" class="k2-hero-clue-card compact" id="btn-k2-clue" title="點圖再聽一次">
            <span class="k2-clue-illus">${getK2WordIllustrationSvg(refWord, q.pic)}</span>
            ${q.charFocus ? `<span class="k2-clue-hanzi">${escapeHtml(q.charFocus)}</span>` : ''}
            ${q.hintZhuyin ? `<span class="k2-mole-zy-badge">${renderVerticalZhuyin(q.hintZhuyin, 'bubble')}</span>` : ''}
            <span class="k2-speak-tag">${iconSpeaker(true, 16)} <span>聽發音</span></span>
          </button>
        </div>
      `;
    }
    if (q.type === 'bubble' && q.targetHighlight) {
      const highlighted = escapeHtml(stripDisplayEmojis(q.targetHighlight)).replace(/([「『][^」』]+[」』])/g, '<span class="muted-char-focus">$1</span>');
      return `
        <div class="target-word-banner">
          <div class="muted-hint-chip">挑戰自己拼讀</div>
          <div class="target-word-main">${highlighted}</div>
        </div>
      `;
    }
    if (q.type === 'alchemy' && q.basePart) {
      const isVertical = q.position === 'top';
      const formulaHtml = isVertical
        ? `
          <div class="alchemy-formula">
            <div class="alchemy-stack" title="上下疊合結構">
              <div class="alchemy-slot">${escapeHtml(q.basePart)}</div>
              <div class="alchemy-plus">＋</div>
              <div class="alchemy-slot ${s.answered ? 'result-forged' : 'mystery'}">${s.answered ? escapeHtml(q.answer) : '？'}</div>
            </div>
            <div class="alchemy-plus">＝</div>
            <div class="alchemy-slot ${s.answered ? 'result-forged' : 'mystery'}">${s.answered ? escapeHtml(q.resultChar) : '？'}</div>
          </div>
        `
        : `
          <div class="alchemy-formula">
            <div class="alchemy-slot">${escapeHtml(q.basePart)}</div>
            <div class="alchemy-plus">＋</div>
            <div class="alchemy-slot ${s.answered ? 'result-forged' : 'mystery'}">${s.answered ? escapeHtml(q.answer) : '？'}</div>
            <div class="alchemy-plus">＝</div>
            <div class="alchemy-slot ${s.answered ? 'result-forged' : 'mystery'}">${s.answered ? escapeHtml(q.resultChar) : '？'}</div>
          </div>
        `;
      return `
        <div class="alchemy-arena context-workbench">
          <div class="workbench-hint-label">
            語詞提示：${this.fmtText(q.wordHint, q)} ${isVertical ? '（上下結構）' : '（左右結構）'}
          </div>
          ${formulaHtml}
        </div>
      `;
    }
    return '';
  }

  bindArcadeContextBanner(q) {
    const clueBtn = document.getElementById('btn-k2-clue');
    if (clueBtn) {
      clueBtn.onclick = () => {
        this.sound.playPop();
        this.sound.speak(q.tts || q.resultChar || q.charFocus || q.answer);
      };
    }
    const fixedBtn = document.getElementById('btn-k2-fixed-zy');
    if (fixedBtn) {
      fixedBtn.onclick = () => {
        this.sound.speak(Array.from(q.fixedPart || '').join('、'));
      };
    }
    const goalBtn = document.getElementById('btn-k2-goal-hanzi');
    if (goalBtn) {
      goalBtn.onclick = () => {
        this.sound.speak(q.resultChar);
      };
    }
  }

  populateArcadeOption(btn, opt, q, leadGraphicHtml = '') {
    const cleanOpt = stripDisplayEmojis(opt);
    const isPureZhuyin = /^[\u3105-\u3129ˊˇˋ˙\s]+$/.test(cleanOpt);
    const isK2 = Boolean(q.id && q.id.startsWith('k2_'));
    let bodyHtml = '';
    let allowSpeakChip = false;

    if (isPureZhuyin) {
      bodyHtml = renderVerticalZhuyin(cleanOpt, 'bubble');
      allowSpeakChip = isK2;
    } else if (q.optZhuyin && q.optZhuyin[opt]) {
      bodyHtml = renderCharWithZhuyin(cleanOpt, q.optZhuyin[opt], 'k2ruby');
      allowSpeakChip = true;
    } else if (isK2 && Array.from(cleanOpt).length <= 1) {
      bodyHtml = `<span class="arcade-k2-pure-hanzi">${escapeHtml(cleanOpt)}</span>`;
      allowSpeakChip = false;
    } else {
      bodyHtml = this.fmtText(cleanOpt, q);
      allowSpeakChip = q.type !== 'bubble';
    }

    btn.innerHTML = `
      ${leadGraphicHtml ? `<span class="arcade-opt-prop">${leadGraphicHtml}</span>` : ''}
      <span class="arcade-opt-content">${bodyHtml}</span>
      ${allowSpeakChip ? `<span class="opt-speak-chip" title="聽這個選項的發音">${iconSpeaker(true, 16)}</span>` : ''}
    `;

    const spk = btn.querySelector('.opt-speak-chip');
    if (spk) {
      spk.onclick = (e) => {
        e.stopPropagation();
        e.preventDefault();
        this.sound.speak(cleanOpt);
      };
    }
  }

  renderClawMode(arena, q, s) {
    const pickedIdx = s.answered ? Math.max(0, q.shuffledOptions.indexOf(s.pickedValue)) : 0;
    const initClawX = typeof q._lastClawPct === 'number' ? q._lastClawPct.toFixed(1) : '50.0';
    arena.innerHTML = `
      ${this.renderArcadeContextBanner(q, s)}
      <div class="claw-machine-stage" id="claw-stage">
        <div class="claw-top-rail"></div>
        <div class="claw-gantry-zone">
          <div class="claw-carriage ${s.answered ? 'is-clamped' : ''}" id="claw-carriage" style="--claw-x: ${initClawX}%;">
            <div class="claw-cable-rod" id="claw-cable-rod"></div>
            <div class="claw-rig-wrap" id="claw-rig-wrap">${getHeroRigByMode('claw')}</div>
            <div class="claw-held-capsule ${s.answered ? 'show' : ''}" id="claw-held-capsule">
              ${s.answered ? getGachaCapsuleSvg(pickedIdx) : ''}
            </div>
          </div>
        </div>
        <div class="claw-capsules-grid" id="claw-grid"></div>
      </div>
    `;
    this.bindArcadeContextBanner(q);

    const stage = document.getElementById('claw-stage');
    const carriage = document.getElementById('claw-carriage');
    const heldCap = document.getElementById('claw-held-capsule');
    const grid = document.getElementById('claw-grid');

    q.shuffledOptions.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `claw-capsule-btn cap-${idx % 4}`;
      btn.dataset.optIdx = idx;
      if (s.answered) {
        if (opt === q.answer) btn.classList.add('correct-pick');
        else if (opt === s.pickedValue) btn.classList.add('wrong-pick');
      }
      this.populateArcadeOption(btn, opt, q, getGachaCapsuleSvg(idx));

      btn.onpointerenter = (e) => {
        if (s.answered || q._clawBusy || (e && e.pointerType && e.pointerType !== 'mouse')) return;
        if (stage && carriage) {
          const sr = stage.getBoundingClientRect();
          const br = btn.getBoundingClientRect();
          const pctX = Math.max(18, Math.min(82, ((br.left + br.width / 2 - sr.left) / Math.max(1, sr.width)) * 100));
          carriage.style.setProperty('--claw-x', `${pctX.toFixed(1)}%`);
        }
      };

      btn.onclick = () => {
        if (s.answered || q._clawBusy) return;
        q._clawBusy = true;
        this.sound.playClawGrab();
        const br = btn.getBoundingClientRect();
        if (stage && carriage) {
          const sr = stage.getBoundingClientRect();
          const pctX = Math.max(18, Math.min(82, ((br.left + br.width / 2 - sr.left) / Math.max(1, sr.width)) * 100));
          q._lastClawPct = pctX;
          carriage.style.setProperty('--claw-x', `${pctX.toFixed(1)}%`);
          carriage.classList.remove('is-clamped');
          carriage.classList.add('is-open', 'is-dropping');
        }
        setTimeout(() => {
          if (carriage) {
            carriage.classList.remove('is-open', 'is-dropping');
            carriage.classList.add('is-clamped');
          }
          if (heldCap) {
            heldCap.innerHTML = getGachaCapsuleSvg(idx);
            heldCap.classList.add('show');
          }
          btn.classList.add('grabbed-lift');
          this.fx.multiRipple(br.left + br.width / 2, br.top + br.height / 2, ['#fde047', '#38bdf8', '#fb7185']);
        }, 155);
        setTimeout(() => {
          q._clawBusy = false;
          this.handleAnswer(opt === q.answer, opt);
        }, 365);
      };
      grid.appendChild(btn);
    });
  }

  renderFishMode(arena, q, s) {
    arena.innerHTML = `
      ${this.renderArcadeContextBanner(q, s)}
      <div class="fish-pond-stage">
        <div class="fish-hero-waterline">
          <div class="fish-hero-rig" id="fish-hero-rig">${getHeroRigByMode('fish')}</div>
        </div>
        <div class="fish-pond-grid" id="fish-grid"></div>
      </div>
    `;
    this.bindArcadeContextBanner(q);

    const heroRig = document.getElementById('fish-hero-rig');
    const rodAnchor = document.getElementById('fish-rod-tip-anchor');
    const grid = document.getElementById('fish-grid');
    const fishColors = ['#fb923c', '#38bdf8', '#f472b6', '#4ade80'];

    q.shuffledOptions.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `fish-swim-btn f-${idx % 4}`;
      btn.dataset.optIdx = idx;
      if (s.answered) {
        if (opt === q.answer) btn.classList.add('correct-pick');
        else if (opt === s.pickedValue) btn.classList.add('wrong-pick');
      }
      this.populateArcadeOption(btn, opt, q, getSwimmingFishSvg(idx));

      btn.onclick = () => {
        if (s.answered || q._fishBusy) return;
        q._fishBusy = true;
        btn.classList.add('hooked');
        if (heroRig) heroRig.classList.add('rod-casting');
        this.sound.playFishSplash();
        const br = btn.getBoundingClientRect();
        const anchorEl = rodAnchor || heroRig;
        const rr = anchorEl ? anchorEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: br.top - 110, width: 0, height: 0 };
        this.fx.castFishingLine(
          rr.left + rr.width / 2,
          rr.top + rr.height / 2,
          br.left + br.width / 2,
          br.top + br.height / 2,
          fishColors[idx % fishColors.length],
          () => {
            q._fishBusy = false;
            this.handleAnswer(opt === q.answer, opt);
          }
        );
      };
      grid.appendChild(btn);
    });
  }

  renderFeedMode(arena, q, s) {
    const moodState = s.answered ? (s.isCorrect ? 'happy' : 'dizzy') : 'hungry';
    arena.innerHTML = `
      ${this.renderArcadeContextBanner(q, s)}
      <div class="dino-feeder-stage">
        <div class="dino-hero-spotlight">
          <div class="dino-hero-rig ${s.answered && s.isCorrect ? 'dino-chomping' : ''}" id="dino-hero-rig">
            ${getHeroRigByMode('feed', moodState)}
          </div>
        </div>
        <div class="dino-food-grid" id="dino-grid"></div>
      </div>
    `;
    this.bindArcadeContextBanner(q);

    const dinoRig = document.getElementById('dino-hero-rig');
    const cavity = dinoRig ? dinoRig.querySelector('.dino-mouth-cavity') : null;
    const grid = document.getElementById('dino-grid');

    q.shuffledOptions.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dino-food-btn df-${idx % 4}`;
      btn.dataset.optIdx = idx;
      if (s.answered) {
        if (opt === q.answer) btn.classList.add('correct-pick');
        else if (opt === s.pickedValue) btn.classList.add('wrong-pick');
      }
      this.populateArcadeOption(btn, opt, q, getDinoTreatSvg(idx));

      btn.onclick = () => {
        if (s.answered || q._feedBusy) return;
        q._feedBusy = true;
        this.sound.playPop();
        if (dinoRig) dinoRig.classList.add('mouth-wide-open');
        const isOk = opt === q.answer;
        const br = btn.getBoundingClientRect();
        const targetEl = cavity || dinoRig;
        const mr = targetEl ? targetEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: br.top - 100, width: 0, height: 0 };
        this.fx.flyItem(
          br.left + br.width / 2,
          br.top + br.height / 2,
          mr.left + mr.width / 2,
          mr.top + mr.height / 2,
          'treat',
          'rgba(251, 146, 60, 0.92)',
          () => {
            q._feedBusy = false;
            if (dinoRig) {
              dinoRig.classList.remove('mouth-wide-open');
              dinoRig.classList.add('dino-chomping');
            }
            this.sound.playDinoChomp(isOk);
            this.handleAnswer(isOk, opt);
          },
          88,
          'treat'
        );
      };
      grid.appendChild(btn);
    });
  }

  renderChestLockMode(arena, q, s) {
    const isUnlocked = Boolean(s.answered && s.isCorrect);
    arena.innerHTML = `
      ${this.renderArcadeContextBanner(q, s)}
      <div class="chest-lock-stage">
        <div class="chest-hero-spotlight">
          <div class="chest-hero-rig" id="chest-hero-rig">${getHeroRigByMode('chest_lock', isUnlocked ? 'unlocked' : '')}</div>
        </div>
        <div class="chest-keys-grid" id="chest-keys-grid"></div>
      </div>
    `;
    this.bindArcadeContextBanner(q);

    const chestRig = document.getElementById('chest-hero-rig');
    const padlock = chestRig ? chestRig.querySelector('.chest-padlock-group') : null;
    const grid = document.getElementById('chest-keys-grid');

    q.shuffledOptions.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chest-key-btn ck-${idx % 4}`;
      btn.dataset.optIdx = idx;
      if (s.answered) {
        if (opt === q.answer) btn.classList.add('correct-pick');
        else if (opt === s.pickedValue) btn.classList.add('wrong-pick');
      }
      this.populateArcadeOption(btn, opt, q, getJeweledKeySvg(idx));

      btn.onclick = () => {
        if (s.answered || q._chestBusy) return;
        q._chestBusy = true;
        this.sound.playTap();
        const isOk = opt === q.answer;
        const br = btn.getBoundingClientRect();
        const targetEl = padlock || chestRig;
        const cr = targetEl ? targetEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: br.top - 100, width: 0, height: 0 };
        this.fx.flyGoldenKey(
          br.left + br.width / 2,
          br.top + br.height / 2,
          cr.left + cr.width / 2,
          cr.top + cr.height / 2,
          () => {
            q._chestBusy = false;
            if (isOk) {
              this.sound.playKeyUnlock();
              const svg = chestRig ? chestRig.querySelector('.chest-hero-svg') : null;
              if (svg) svg.classList.add('is-unlocked');
            }
            this.fx.shockwave(cr.left + cr.width / 2, cr.top + cr.height / 2, isOk ? '#fde047' : '#fb7185', 105);
            this.handleAnswer(isOk, opt);
          }
        );
      };
      grid.appendChild(btn);
    });
  }

  renderMemoryMode(arena, q, s) {
    const totalPairs = (q.pairs && q.pairs.length) || 3;
    const matchedNow = s.answered ? totalPairs : (q.memMatched || 0);
    const statusText = s.answered
      ? `${totalPairs} 組配對完成！`
      : q.memPeeking
        ? `記住牌面位置（可直接點擊翻牌）`
        : `已配對 ${matchedNow} / ${totalPairs} 組`;

    arena.innerHTML = `
      <div class="memory-arena-stage">
        <div class="memory-hero-header">
          <div class="memory-hero-rig" id="memory-hero-rig">${getHeroRigByMode('memory')}</div>
          <div class="memory-status-bar">${escapeHtml(statusText)}</div>
        </div>
        <div class="memory-grid-3x2" id="memory-grid"></div>
      </div>
    `;

    if (q.memPeeking && !q._peekTimerSet && !s.answered) {
      q._peekTimerSet = true;
      setTimeout(() => {
        if (this.view === 'play' && this.session && this.session.questions[this.session.index] === q && q.memPeeking) {
          q.memPeeking = false;
          this.render();
        }
      }, 950);
    }

    const memRig = document.getElementById('memory-hero-rig');
    const wandTip = document.getElementById('bunny-wand-tip');
    const grid = document.getElementById('memory-grid');
    (q.memCards || []).forEach((card, idx) => {
      const isFaceUp = Boolean(s.answered || q.memPeeking || card.matched || card.flipped);
      const isMatched = Boolean(s.answered || card.matched);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `mem-card-${idx}`;
      btn.dataset.pairId = String(card.pairId);
      btn.className = `mem-card-btn ${isFaceUp ? 'is-face-up' : ''} ${isMatched ? 'is-matched' : ''} ${card.mismatch ? 'is-mismatch' : ''}`;

      let frontHtml = '';
      if (card.kind === 'k2_hanzi') {
        frontHtml = `<span class="mem-k2-hanzi">${escapeHtml(card.hanzi)}</span>`;
      } else if (card.kind === 'k2_pic_zy') {
        frontHtml = `
          <span class="mem-k2-illus">${getK2WordIllustrationSvg(card.pairWord)}</span>
          <span class="mem-k2-zy">${renderVerticalZhuyin(card.zy, 'bubble')}</span>
        `;
      } else {
        frontHtml = `<span class="mem-g-text">${this.fmtText(card.text, q)}</span>`;
      }

      btn.innerHTML = `
        <span class="mem-card-inner">
          <span class="mem-face mem-face-back">${getMagicCardBackSvg()}</span>
          <span class="mem-face mem-face-front">${frontHtml}</span>
        </span>
      `;

      btn.onclick = () => {
        if (s.answered || q._memLock) return;
        if (q.memPeeking) q.memPeeking = false;
        if (card.matched || card.flipped) return;

        card.flipped = true;
        q._memFlippedIds.push(card.uid);
        this.sound.playCardFlip();
        if (this.state.autoRead && card.tts) {
          this.sound.speak(card.tts);
        }

        if (q._memFlippedIds.length === 1) {
          this.render();
          return;
        }

        if (q._memFlippedIds.length === 2) {
          const [id1, id2] = q._memFlippedIds;
          const c1 = q.memCards.find((c) => c.uid === id1);
          const c2 = q.memCards.find((c) => c.uid === id2);
          if (c1 && c2 && c1.pairId === c2.pairId) {
            c1.matched = true;
            c2.matched = true;
            q._memFlippedIds = [];
            q.memMatched = (q.memMatched || 0) + 1;
            this.sound.playPairMatch();
            const r = btn.getBoundingClientRect();
            const wr = (wandTip || memRig) ? (wandTip || memRig).getBoundingClientRect() : null;
            if (memRig) memRig.classList.add('wand-casting');
            if (wr) {
              this.fx.flyItem(wr.left + wr.width / 2, wr.top + wr.height / 2, r.left + r.width / 2, r.top + r.height / 2, 'star_orb', 'rgba(250, 204, 21, 0.9)', null, 36, 'star_orb');
            }
            this.fx.confettiBurst(r.left + r.width / 2, r.top + r.height / 2, 26);
            if (q.memMatched >= totalPairs) {
              this.handleAnswer(true, 'paired_all');
            } else {
              this.render();
            }
          } else {
            q._memLock = true;
            if (c1) c1.mismatch = true;
            if (c2) c2.mismatch = true;
            this.render();
            setTimeout(() => {
              if (c1) { c1.flipped = false; c1.mismatch = false; }
              if (c2) { c2.flipped = false; c2.mismatch = false; }
              q._memFlippedIds = [];
              q._memLock = false;
              if (this.view === 'play') this.render();
            }, 560);
          }
        }
      };

      grid.appendChild(btn);
    });
  }

  renderQuizMoleMode(arena, q, s) {
    arena.innerHTML = `
      ${this.renderArcadeContextBanner(q, s)}
      <div class="mole-meadow-arena">
        <div class="mole-hero-header">
          <div class="mallet-hero-rig" id="mallet-hero-rig">${getHeroRigByMode('mole')}</div>
        </div>
        <div class="mole-holes-grid" id="mole-holes-grid"></div>
      </div>
    `;
    this.bindArcadeContextBanner(q);

    const malletRig = document.getElementById('mallet-hero-rig');
    const holes = document.getElementById('mole-holes-grid');
    const moleSrc = (window.__ART__ && window.__ART__.mole) || '';
    q.shuffledOptions.forEach((opt, idx) => {
      const cleanOpt = stripDisplayEmojis(opt);
      const hole = document.createElement('button');
      hole.type = 'button';
      hole.className = `mole-hole-btn m-${idx}`;
      hole.dataset.optIdx = idx;
      if (s.answered) {
        if (opt === q.answer) hole.classList.add('correct-pick');
        else if (opt === s.pickedValue) hole.classList.add('wrong-pick');
      }
      const isPureZy = /^[\u3105-\u3129ˊˇˋ˙\s]+$/.test(cleanOpt);
      const signInner = isPureZy ? renderVerticalZhuyin(cleanOpt, 'inline') : this.fmtText(cleanOpt, q);
      hole.innerHTML = `
        <span class="mole-critter">
          <img class="mole-pixar-img" src="${moleSrc}" alt="地鼠" />
          <span class="mole-sign mole-quiz-sign">${signInner}</span>
        </span>
        <span class="mole-mound"></span>
      `;
      hole.onclick = () => {
        if (s.answered || q._moleWhacking) return;
        q._moleWhacking = true;
        hole.classList.add('whacking');
        if (malletRig) malletRig.classList.add('mallet-swing-hide');
        const isOk = opt === q.answer;
        this.sound.playHammerBonk(isOk);
        const r = hole.getBoundingClientRect();
        this.fx.screenShake(8);
        this.fx.swingGiantMallet(r.left + r.width / 2, r.top + r.height * 0.42, isOk, () => {
          q._moleWhacking = false;
          this.handleAnswer(isOk, opt);
        });
      };
      holes.appendChild(hole);
    });
  }

  renderDartMode(arena, q, s) {
    const initDeg = typeof q._lastBowDeg === 'number' ? q._lastBowDeg.toFixed(1) : '0';
    arena.innerHTML = `
      ${this.renderArcadeContextBanner(q, s)}
      <div class="dart-arena-box archery-range-stage" id="archery-stage">
        <div class="dart-targets-grid" id="dart-wrap"></div>
        <div class="archery-bow-dock">
          <div class="hero-bow-rig" id="hero-bow-rig" style="--bow-angle: ${initDeg}deg;">
            ${getHeroRigByMode('dart')}
          </div>
        </div>
      </div>
    `;
    this.bindArcadeContextBanner(q);

    const wrap = document.getElementById('dart-wrap');
    const bowRig = document.getElementById('hero-bow-rig');

    const aimBowAt = (btnEl) => {
      if (!bowRig || !btnEl) return { bowX: window.innerWidth / 2, bowY: window.innerHeight - 90, toX: 0, toY: 0 };
      const br = bowRig.getBoundingClientRect();
      const tr = btnEl.getBoundingClientRect();
      const bowX = br.left + br.width / 2;
      const bowY = br.top + br.height * 0.45;
      const toX = tr.left + tr.width / 2;
      const toY = tr.top + tr.height / 2;
      const deg = Math.max(-42, Math.min(42, (Math.atan2(toX - bowX, Math.max(40, bowY - toY)) * 180) / Math.PI));
      q._lastBowDeg = deg;
      bowRig.style.setProperty('--bow-angle', `${deg.toFixed(1)}deg`);
      return { bowX, bowY, toX, toY };
    };

    q.shuffledOptions.forEach((opt, idx) => {
      const cleanOpt = stripDisplayEmojis(opt);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dart-target-btn d-${idx}`;
      btn.dataset.optIdx = idx;
      const isHitTarget = Boolean(s.answered && opt === s.pickedValue);
      if (s.answered) {
        if (opt === q.answer) btn.classList.add('correct-pick');
        else if (opt === s.pickedValue) btn.classList.add('wrong-pick');
      }
      const isPureZy = /^[\u3105-\u3129ˊˇˋ˙\s]+$/.test(cleanOpt);
      const coreHtml = isPureZy ? renderVerticalZhuyin(cleanOpt, 'dart') : this.fmtText(cleanOpt, q);
      btn.innerHTML = `
        <span class="dart-ring-outer">
          <span class="dart-ring-mid">
            <span class="dart-ring-core">${coreHtml}</span>
          </span>
        </span>
        ${isHitTarget ? `<span class="dart-stuck-arrow" aria-hidden="true">${getPinnedArrowSvg()}</span>` : ''}
      `;

      btn.onpointerenter = (e) => {
        if (s.answered || q._dartFlying || (e && e.pointerType && e.pointerType !== 'mouse')) return;
        aimBowAt(btn);
      };

      btn.onclick = () => {
        if (s.answered || q._dartFlying) return;
        q._dartFlying = true;
        const coords = aimBowAt(btn);
        if (bowRig) bowRig.classList.add('bow-drawing');
        this.sound.playBowTwang();
        setTimeout(() => {
          if (bowRig) {
            bowRig.classList.remove('bow-drawing');
            bowRig.classList.add('bow-released');
          }
          this.sound.playDartThrow();
          this.fx.shootArrow(coords.bowX, coords.bowY, coords.toX, coords.toY, () => {
            q._dartFlying = false;
            this.handleAnswer(opt === q.answer, opt);
          });
        }, 85);
      };
      wrap.appendChild(btn);
    });
  }

  renderBubbleMode(arena, q, s) {
    arena.innerHTML = `
      ${this.renderArcadeContextBanner(q, s)}
      <div class="bubble-hero-stage">
        <div class="bubble-hero-header">
          <div class="bubble-hero-rig" id="bubble-hero-rig">${getHeroRigByMode('bubble_pop')}</div>
        </div>
        <div class="bubbles-stage" id="bubbles-wrap"></div>
      </div>
    `;
    this.bindArcadeContextBanner(q);

    const sealRig = document.getElementById('bubble-hero-rig');
    const wandGroup = sealRig ? sealRig.querySelector('.bubble-wand-group') : null;
    const wrap = document.getElementById('bubbles-wrap');
    q.shuffledOptions.forEach((opt, idx) => {
      const cleanOpt = stripDisplayEmojis(opt);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bubble-opt-btn';
      btn.dataset.optIdx = idx;
      if (s.answered) {
        if (opt === q.answer) btn.classList.add('correct-pick');
        else if (opt === s.pickedValue) btn.classList.add('wrong-pick');
      }
      const isPureZy = /^[\u3105-\u3129ˊˇˋ˙\s]+$/.test(cleanOpt);
      btn.innerHTML = isPureZy ? renderVerticalZhuyin(cleanOpt, 'bubble') : this.fmtText(cleanOpt, q);
      btn.onclick = () => {
        if (s.answered || q._bubbleBusy) return;
        q._bubbleBusy = true;
        btn.classList.add('is-popping');
        this.sound.playPop();
        const r = btn.getBoundingClientRect();
        const originEl = wandGroup || sealRig;
        let wr = originEl ? originEl.getBoundingClientRect() : null;
        if (!wr || (!wr.width && !wr.height)) {
          wr = { left: r.left, top: r.top - 80, width: r.width, height: 0 };
        }
        this.fx.flyItem(
          wr.left + wr.width / 2,
          wr.top + wr.height / 2,
          r.left + r.width / 2,
          r.top + r.height / 2,
          'star_orb',
          'rgba(56, 189, 248, 0.9)',
          () => {
            q._bubbleBusy = false;
            this.fx.shockwave(r.left + r.width / 2, r.top + r.height / 2, '#38bdf8', 100);
            this.fx.emojiBurst(r.left + r.width / 2, r.top + r.height / 2, ['#38bdf8', '#bae6fd', '#f472b6'], 12, true);
            this.handleAnswer(opt === q.answer, opt);
          },
          36,
          'star_orb'
        );
      };
      wrap.appendChild(btn);
    });
  }

  renderTypoMode(arena, q, s, useLaser = false) {
    const stepText = s.answered
      ? `訂正完成：${q.chars.map((c, i) => (i === q.wrongIndex ? `【${q.answer}】` : c)).join('')}`
      : !q.caughtBug
        ? '第一步・點出句子中寫錯的字'
        : '第二步・點選正確的國字完成訂正';

    let realWrongOrd = 0;
    for (let i = 0; i <= q.wrongIndex; i++) {
      if (!PUNCT_RE.test(q.chars[i])) realWrongOrd++;
    }

    arena.innerHTML = `
      <div class="typo-hero-stage ${useLaser ? 'is-ufo-stage' : 'is-mole-stage'}">
        <div class="typo-hero-top">
          ${useLaser
            ? `<div class="ufo-hero-rig" id="ufo-hero-rig">${getHeroRigByMode('typo_laser')}</div>`
            : `<div class="mallet-hero-rig" id="mallet-hero-rig">${getHeroRigByMode('mole')}</div>`}
          <div class="typo-step-banner ${useLaser ? 'laser-theme' : ''}" id="typo-banner">${escapeHtml(stepText)}</div>
        </div>

        <div class="typo-sentence-grid" id="typo-chars"></div>

        ${useLaser ? `
          <div class="ufo-laser-arena" id="typo-stamps" style="${!q.caughtBug && !s.answered ? 'display:none;' : ''}">
            <div class="ufo-crystals-grid" id="ufo-crystals-grid"></div>
          </div>
        ` : `
          <div class="mole-meadow-arena" id="typo-stamps" style="${!q.caughtBug && !s.answered ? 'display:none;' : ''}">
            <div class="mole-holes-grid" id="mole-holes-grid"></div>
          </div>
        `}
      </div>
    `;

    const ufoRig = document.getElementById('ufo-hero-rig');
    const ufoCore = document.getElementById('ufo-cannon-core');
    const malletRig = document.getElementById('mallet-hero-rig');
    const charsWrap = document.getElementById('typo-chars');

    q.chars.forEach((ch, idx) => {
      if (PUNCT_RE.test(ch)) {
        const span = document.createElement('span');
        span.className = 'char-punct';
        span.textContent = ch;
        charsWrap.appendChild(span);
        return;
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'char-tile-btn';
      btn.id = `char-tile-${idx}`;
      if (s.answered && idx === q.wrongIndex) {
        btn.classList.add('Fixed-stamp');
        btn.textContent = q.answer;
      } else {
        if (q.caughtBug && idx === q.wrongIndex) btn.classList.add('caught-bug');
        btn.textContent = ch;
      }
      btn.onclick = () => {
        if (s.answered || q.caughtBug || q._typoStep1Busy) return;
        if (idx === q.wrongIndex) {
          const r = btn.getBoundingClientRect();
          if (useLaser) {
            q._typoStep1Busy = true;
            this.sound.playUfoLaser();
            if (ufoRig) ufoRig.classList.add('ufo-firing');
            const cr = (ufoCore || ufoRig) ? (ufoCore || ufoRig).getBoundingClientRect() : { left: r.left, top: r.top - 90, width: 0, height: 0 };
            this.fx.fireLaserBeam(
              cr.left + cr.width / 2,
              cr.top + cr.height / 2,
              r.left + r.width / 2,
              r.top + r.height / 2,
              '#38bdf8',
              () => {
                q._typoStep1Busy = false;
                q.caughtBug = true;
                if (this.state.autoRead) this.sound.speak('鎖定錯字！請選正確的國字水晶！');
                this.render();
              }
            );
          } else {
            q.caughtBug = true;
            this.sound.playMolePop();
            this.fx.shockwave(r.left + r.width / 2, r.top + r.height / 2, '#4ade80', 90);
            if (this.state.autoRead) this.sound.speak('找到錯字了！請敲正確的字！');
            this.render();
          }
        } else {
          q.wrongTaps = (q.wrongTaps || 0) + 1;
          this.sound.playTap();
          btn.classList.remove('shake-no');
          void btn.offsetWidth;
          btn.classList.add('shake-no');
          const banner = document.getElementById('typo-banner');
          if (banner) {
            banner.textContent = q.wrongTaps >= 2
              ? `提示：仔細看看第 ${realWrongOrd} 個字「${q.chars[q.wrongIndex]}」`
              : `「${ch}」寫對了，再找找哪個字寫錯囉`;
          }
        }
      };
      charsWrap.appendChild(btn);
    });

    if ((q.caughtBug || s.answered) && useLaser) {
      const grid = document.getElementById('ufo-crystals-grid');
      q.shuffledOptions.forEach((opt, idx) => {
        const cry = document.createElement('button');
        cry.type = 'button';
        cry.className = `ufo-crystal-btn uc-${idx % 4}`;
        cry.dataset.optIdx = idx;
        if (s.answered) {
          if (opt === q.answer) cry.classList.add('correct-pick');
          else if (opt === s.pickedValue) cry.classList.add('wrong-pick');
        }
        cry.innerHTML = `
          <span class="ufo-crystal-gem">${getSpaceCrystalSvg(idx)}</span>
          <span class="ufo-crystal-char">${escapeHtml(stripDisplayEmojis(opt))}</span>
        `;
        cry.onclick = () => {
          if (s.answered || q._laserBusy) return;
          q._laserBusy = true;
          const isOk = opt === q.answer;
          this.sound.playUfoLaser();
          if (ufoRig) ufoRig.classList.add('ufo-firing');
          const cr = cry.getBoundingClientRect();
          const mr = (ufoCore || ufoRig) ? (ufoCore || ufoRig).getBoundingClientRect() : { left: window.innerWidth / 2, top: cr.top - 100, width: 0, height: 0 };
          this.fx.fireLaserBeam(
            mr.left + mr.width / 2,
            mr.top + mr.height / 2,
            cr.left + cr.width / 2,
            cr.top + cr.height / 2,
            isOk ? '#38bdf8' : '#fb7185',
            () => {
              q._laserBusy = false;
              this.handleAnswer(isOk, opt);
            }
          );
        };
        grid.appendChild(cry);
      });
    } else if (q.caughtBug || s.answered) {
      const holes = document.getElementById('mole-holes-grid');
      const moleSrc = (window.__ART__ && window.__ART__.mole) || '';
      q.shuffledOptions.forEach((opt, idx) => {
        const hole = document.createElement('button');
        hole.type = 'button';
        hole.className = `mole-hole-btn m-${idx}`;
        hole.dataset.optIdx = idx;
        if (s.answered) {
          if (opt === q.answer) hole.classList.add('correct-pick');
          else if (opt === s.pickedValue) hole.classList.add('wrong-pick');
        }
        hole.innerHTML = `
          <span class="mole-critter">
            <img class="mole-pixar-img" src="${moleSrc}" alt="地鼠" />
            <span class="mole-sign">${escapeHtml(stripDisplayEmojis(opt))}</span>
          </span>
          <span class="mole-mound"></span>
        `;
        hole.onclick = () => {
          if (s.answered || q._moleWhacking) return;
          q._moleWhacking = true;
          hole.classList.add('whacking');
          if (malletRig) malletRig.classList.add('mallet-swing-hide');
          const isOk = opt === q.answer;
          this.sound.playHammerBonk(isOk);
          const r = hole.getBoundingClientRect();
          this.fx.screenShake(8);
          this.fx.swingGiantMallet(r.left + r.width / 2, r.top + r.height * 0.42, isOk, () => {
            q._moleWhacking = false;
            this.handleAnswer(isOk, opt);
          });
        };
        holes.appendChild(hole);
      });
    }
  }

  renderAlchemyMode(arena, q, s) {
    const isVertical = q.position === 'top';
    const formulaHtml = isVertical
      ? `
        <div class="alchemy-formula">
          <div class="alchemy-stack" title="上下疊合結構">
            <div class="alchemy-slot">${escapeHtml(q.basePart)}</div>
            <div class="alchemy-plus">＋</div>
            <div class="alchemy-slot ${s.answered ? 'result-forged' : 'mystery'}">${s.answered ? escapeHtml(q.answer) : '？'}</div>
          </div>
          <div class="alchemy-plus">＝</div>
          <div class="alchemy-slot ${s.answered ? 'result-forged' : 'mystery'}">${s.answered ? escapeHtml(q.resultChar) : '？'}</div>
        </div>
      `
      : `
        <div class="alchemy-formula">
          <div class="alchemy-slot">${escapeHtml(q.basePart)}</div>
          <div class="alchemy-plus">＋</div>
          <div class="alchemy-slot ${s.answered ? 'result-forged' : 'mystery'}">${s.answered ? escapeHtml(q.answer) : '？'}</div>
          <div class="alchemy-plus">＝</div>
          <div class="alchemy-slot ${s.answered ? 'result-forged' : 'mystery'}">${s.answered ? escapeHtml(q.resultChar) : '？'}</div>
        </div>
      `;

    arena.innerHTML = `
      <div class="alchemy-arena alchemy-hero-arena">
        <div class="cauldron-hero-rig" id="cauldron-hero-rig">${getHeroRigByMode('alchemy')}</div>
        <div class="alchemy-workbench">
          <div class="workbench-hint-label">
            造詞提示：${this.fmtText(q.wordHint, q)} ${isVertical ? '（上下疊合）' : '（左右組合）'}
          </div>
          ${formulaHtml}
        </div>
      </div>
      <div class="options-grid" id="alchemy-opts"></div>
    `;
    const potRig = document.getElementById('cauldron-hero-rig');
    const potMouth = document.getElementById('cauldron-mouth-target');
    const wrap = document.getElementById('alchemy-opts');
    q.shuffledOptions.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-card-btn alchemy-potion-btn';
      btn.dataset.optIdx = idx;
      if (s.answered) {
        if (opt === q.answer) btn.classList.add('correct-pick');
        else if (opt === s.pickedValue) btn.classList.add('wrong-pick');
      }
      this.populateArcadeOption(btn, opt, q, getMagicPotionSvg(idx));
      btn.onclick = () => {
        if (s.answered || q._alchemyBusy) return;
        q._alchemyBusy = true;
        this.sound.playCauldronBubble();
        const br = btn.getBoundingClientRect();
        const targetEl = potMouth || potRig;
        const pr = targetEl ? targetEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: br.top - 90, width: 0, height: 0 };
        this.fx.flyItem(
          br.left + br.width / 2,
          br.top + br.height / 2,
          pr.left + pr.width / 2,
          pr.top + pr.height / 2,
          'potion',
          'rgba(192, 132, 252, 0.92)',
          () => {
            q._alchemyBusy = false;
            this.fx.shockwave(pr.left + pr.width / 2, pr.top + pr.height / 2, '#c084fc', 100);
            this.handleAnswer(opt === q.answer, opt);
          },
          78,
          'potion'
        );
      };
      wrap.appendChild(btn);
    });
  }

  renderTrainMode(arena, q, s) {
    arena.innerHTML = `
      ${q.trainRetryMsg && !s.answered ? `<div class="train-retry-banner" id="train-retry-msg">${escapeHtml(q.trainRetryMsg)}</div>` : ''}
      <div class="train-track-box ${s.answered && s.isCorrect ? 'train-departed' : ''}" id="train-track">
        <div class="train-hero-engine" id="train-hero-rig">${getHeroRigByMode('train')}</div>
        <div class="train-cars-coupled" id="train-cars-coupled"></div>
      </div>
      <div class="train-pool" id="train-pool"></div>
    `;
    const coupled = document.getElementById('train-cars-coupled');
    const pool = document.getElementById('train-pool');

    const activeList = s.answered ? q.answerOrder.map((text) => ({ text })) : q.hooked;
    if (activeList.length === 0) {
      const hint = document.createElement('span');
      hint.className = 'train-empty-hint';
      hint.textContent = '請依序點選下方車廂掛上火車頭（點已掛車廂可取下重排）';
      coupled.appendChild(hint);
    } else {
      activeList.forEach((car, hIdx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'train-hooked-car';
        b.innerHTML = this.fmtText(car.text, q);
        if (!s.answered) {
          b.title = '點擊取下這節車廂';
          b.onclick = () => {
            this.sound.playTap();
            const removed = q.hooked.splice(hIdx, 1)[0];
            const orig = q.poolCarriages.find((c) => c.id === removed.id);
            if (orig) orig.used = false;
            this.render();
          };
        }
        coupled.appendChild(b);
      });
    }

    if (!s.answered) {
      const effG = this.getQuestionGrade(q);
      const showCarSpk = effG === 'k2' || effG === 'g1' || this.sound.isSlowSpeechActive();
      q.poolCarriages.forEach((car, idx) => {
        if (car.used) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'toy-btn primary train-pool-car-btn';
        btn.dataset.optIdx = idx;
        btn.innerHTML = `
          ${getTrainCarBadgeSvg()}
          <span>${this.fmtText(car.text, q)}</span>
          ${showCarSpk ? `<span class="opt-speak-chip" title="聽這節車廂">${iconSpeaker(true, 15)}</span>` : ''}
        `;
        const spk = btn.querySelector('.opt-speak-chip');
        if (spk) {
          spk.onclick = (e) => {
            e.stopPropagation();
            e.preventDefault();
            this.sound.speak(car.text);
          };
        }
        btn.onclick = () => {
          if (q._trainBusy) return;
          car.used = true;
          q.hooked.push(car);
          q.trainRetryMsg = '';
          this.sound.playHook();
          if (this.state.autoRead && q.hooked.length < q.answerOrder.length) {
            this.sound.speak(car.text);
          }
          if (q.hooked.length === q.answerOrder.length) {
            const ok = q.hooked.map((c) => c.text).join('|') === q.answerOrder.join('|');
            if (ok) {
              q._trainBusy = true;
              this.sound.playTrainHorn();
              this.render();
              const trEl = document.getElementById('train-track');
              if (trEl) trEl.classList.add('train-departing');
              setTimeout(() => {
                q._trainBusy = false;
                this.handleAnswer(true, q.hooked.map((c) => c.text).join(''));
              }, 260);
            } else if ((q.trainRetries || 0) < 1) {
              q.trainRetries = (q.trainRetries || 0) + 1;
              q.hooked = [];
              q.poolCarriages.forEach((c) => { c.used = false; });
              q.trainRetryMsg = '車廂順序差一點點喔！已為你退回重排，再試一次保住連擊！';
              this.sound.playWrong();
              if (this.state.autoRead) {
                this.sound.speak('順序差一點點喔！再排一次試試看！');
              }
              this.render();
              this.scrollFeedbackIntoView();
            } else {
              this.handleAnswer(false, q.hooked.map((c) => c.text).join(''));
            }
          } else {
            this.render();
          }
        };
        pool.appendChild(btn);
      });
    }
  }

  renderJudgeMode(arena, q, s) {
    arena.innerHTML = `
      <div class="judge-thunder-stage">
        <div class="judge-hero-header">
          <div class="judge-hero-rig" id="judge-hero-rig">${getHeroRigByMode('judge')}</div>
        </div>
        <div class="judge-statement-box">
          <div class="judge-stmt-text">${this.fmtText(q.statement, q)}</div>
          <button type="button" id="btn-read-stmt" class="toy-btn sm sun judge-spk-btn" title="聽敘述">
            ${iconSpeaker(true, 17)}
          </button>
        </div>
        <div class="judge-buttons-row">
          <button type="button" id="judge-yes" data-opt-idx="0" class="toy-btn mint judge-big-btn">
            ${getJudgeRuneSvg(true)} <span>正確</span>
          </button>
          <button type="button" id="judge-no" data-opt-idx="1" class="toy-btn coral judge-big-btn">
            ${getJudgeRuneSvg(false)} <span>錯誤</span>
          </button>
        </div>
      </div>
    `;
    const stmtBtn = document.getElementById('btn-read-stmt');
    if (stmtBtn) stmtBtn.onclick = () => this.sound.speak(q.statement);

    const judgeRig = document.getElementById('judge-hero-rig');
    const boltOrigin = document.getElementById('judge-bolt-origin');
    const yesBtn = document.getElementById('judge-yes');
    const noBtn = document.getElementById('judge-no');
    const expectedPick = (q.answer === true || q.answer === '⭕') ? '⭕' : '❌';
    if (s.answered) {
      if (expectedPick === '⭕') {
        yesBtn.classList.add('correct-pick');
        if (s.pickedValue === '❌') noBtn.classList.add('wrong-pick');
      } else {
        noBtn.classList.add('correct-pick');
        if (s.pickedValue === '⭕') yesBtn.classList.add('wrong-pick');
      }
    }

    const triggerJudgeBolt = (picked, btnEl) => {
      if (s.answered || q._judgeBusy) return;
      q._judgeBusy = true;
      if (judgeRig) judgeRig.classList.add('hammer-slamming');
      this.sound.playThunderStrike();
      this.fx.screenShake(7);
      const br = btnEl.getBoundingClientRect();
      const orEl = boltOrigin || judgeRig;
      const hr = orEl ? orEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: br.top - 90, width: 0, height: 0 };
      this.fx.strikeLightning(
        hr.left + hr.width / 2,
        hr.top + hr.height / 2,
        br.left + br.width / 2,
        br.top + br.height / 2,
        () => {
          q._judgeBusy = false;
          this.handleAnswer(expectedPick === picked, picked);
        }
      );
    };

    yesBtn.onclick = () => triggerJudgeBolt('⭕', yesBtn);
    noBtn.onclick = () => triggerJudgeBolt('❌', noBtn);
  }

  renderK2SoundMode(arena, q, s, useDart = true) {
    const initDeg = typeof q._lastBowDeg === 'number' ? q._lastBowDeg.toFixed(1) : '0';
    arena.innerHTML = `
      <div class="k2-clue-bar-wrap">
        <button type="button" class="k2-hero-clue-card compact" id="btn-k2-clue" title="點我再聽一次發音">
          <span class="k2-clue-illus">${getK2WordIllustrationSvg(q.charFocus || q.answer, q.pic)}</span>
          ${q.charFocus ? `<span class="k2-clue-hanzi">${escapeHtml(q.charFocus)}</span>` : ''}
          <span class="k2-speak-tag">${iconSpeaker(true, 16)} <span>點聽發音</span></span>
        </button>
      </div>
      ${useDart ? `
        <div class="dart-arena-box archery-range-stage" id="archery-stage">
          <div class="dart-targets-grid" id="k2-sound-wrap"></div>
          <div class="archery-bow-dock">
            <div class="hero-bow-rig" id="hero-bow-rig" style="--bow-angle: ${initDeg}deg;">
              ${getHeroRigByMode('dart')}
            </div>
          </div>
        </div>
      ` : `
        <div class="bubble-hero-stage">
          <div class="bubble-hero-header">
            <div class="bubble-hero-rig" id="bubble-hero-rig">${getHeroRigByMode('bubble_pop')}</div>
          </div>
          <div class="bubbles-stage" id="k2-sound-wrap"></div>
        </div>
      `}
    `;

    const clueBtn = document.getElementById('btn-k2-clue');
    if (clueBtn) {
      clueBtn.onclick = () => {
        this.sound.playPop();
        this.sound.speak(q.tts || q.charFocus);
      };
    }

    const wrap = document.getElementById('k2-sound-wrap');
    const bowRig = document.getElementById('hero-bow-rig');
    const sealRig = document.getElementById('bubble-hero-rig');
    const wandGroup = sealRig ? sealRig.querySelector('.bubble-wand-group') : null;

    const aimBowAt = (btnEl) => {
      if (!bowRig || !btnEl) return { bowX: window.innerWidth / 2, bowY: window.innerHeight - 90, toX: 0, toY: 0 };
      const br = bowRig.getBoundingClientRect();
      const tr = btnEl.getBoundingClientRect();
      const bowX = br.left + br.width / 2;
      const bowY = br.top + br.height * 0.45;
      const toX = tr.left + tr.width / 2;
      const toY = tr.top + tr.height / 2;
      const deg = Math.max(-42, Math.min(42, (Math.atan2(toX - bowX, Math.max(40, bowY - toY)) * 180) / Math.PI));
      q._lastBowDeg = deg;
      bowRig.style.setProperty('--bow-angle', `${deg.toFixed(1)}deg`);
      return { bowX, bowY, toX, toY };
    };

    q.shuffledOptions.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.optIdx = idx;
      if (useDart) {
        btn.className = `dart-target-btn d-${idx}`;
        const isHitTarget = Boolean(s.answered && opt === s.pickedValue);
        if (s.answered) {
          if (opt === q.answer) btn.classList.add('correct-pick');
          else if (opt === s.pickedValue) btn.classList.add('wrong-pick');
        }
        btn.innerHTML = `
          <span class="dart-ring-outer">
            <span class="dart-ring-mid">
              <span class="dart-ring-core">${renderVerticalZhuyin(opt, 'dart')}</span>
            </span>
          </span>
          ${isHitTarget ? `<span class="dart-stuck-arrow" aria-hidden="true">${getPinnedArrowSvg()}</span>` : ''}
        `;
        btn.onpointerenter = (e) => {
          if (s.answered || q._dartFlying || (e && e.pointerType && e.pointerType !== 'mouse')) return;
          aimBowAt(btn);
        };
        btn.onclick = () => {
          if (s.answered || q._dartFlying) return;
          q._dartFlying = true;
          const coords = aimBowAt(btn);
          if (bowRig) bowRig.classList.add('bow-drawing');
          this.sound.playBowTwang();
          setTimeout(() => {
            if (bowRig) {
              bowRig.classList.remove('bow-drawing');
              bowRig.classList.add('bow-released');
            }
            this.sound.playDartThrow();
            this.fx.shootArrow(coords.bowX, coords.bowY, coords.toX, coords.toY, () => {
              q._dartFlying = false;
              this.handleAnswer(opt === q.answer, opt);
            });
          }, 85);
        };
      } else {
        btn.className = 'bubble-opt-btn';
        if (s.answered) {
          if (opt === q.answer) btn.classList.add('correct-pick');
          else if (opt === s.pickedValue) btn.classList.add('wrong-pick');
        }
        btn.innerHTML = renderVerticalZhuyin(opt, 'bubble');
        btn.onclick = () => {
          if (s.answered || q._bubbleBusy) return;
          q._bubbleBusy = true;
          btn.classList.add('is-popping');
          this.sound.playPop();
          const r = btn.getBoundingClientRect();
          const originEl = wandGroup || sealRig;
          let wr = originEl ? originEl.getBoundingClientRect() : null;
          if (!wr || (!wr.width && !wr.height)) {
            wr = { left: r.left, top: r.top - 80, width: r.width, height: 0 };
          }
          this.fx.flyItem(
            wr.left + wr.width / 2,
            wr.top + wr.height / 2,
            r.left + r.width / 2,
            r.top + r.height / 2,
            'star_orb',
            'rgba(56, 189, 248, 0.9)',
            () => {
              q._bubbleBusy = false;
              this.fx.shockwave(r.left + r.width / 2, r.top + r.height / 2, '#38bdf8', 100);
              this.fx.emojiBurst(r.left + r.width / 2, r.top + r.height / 2, ['#38bdf8', '#bae6fd', '#f472b6'], 12, true);
              this.handleAnswer(opt === q.answer, opt);
            },
            36,
            'star_orb'
          );
        };
      }
      wrap.appendChild(btn);
    });
  }

  renderK2SpellMode(arena, q, s) {
    const firstIsMissing = q.missingPos === 'first';
    const fixedSlotHtml = `<button type="button" class="alchemy-slot k2-zy-slot k2-fixed-tap" id="btn-k2-fixed-zy" title="點我聽注音發音">${renderVerticalZhuyin(q.fixedPart, 'bubble')}</button>`;
    const mysterySlotHtml = `<div class="alchemy-slot k2-zy-slot ${s.answered ? 'result-forged' : 'mystery'}">${s.answered ? renderVerticalZhuyin(q.answer, 'bubble') : '？'}</div>`;
    const slot1Html = firstIsMissing ? mysterySlotHtml : fixedSlotHtml;
    const slot2Html = !firstIsMissing ? mysterySlotHtml : fixedSlotHtml;
    const toneHtml = q.toneLabel ? `<span class="k2-tone-pill">${escapeHtml(q.toneLabel)}</span>` : '';

    arena.innerHTML = `
      <div class="alchemy-arena k2-spell-arena alchemy-hero-arena">
        <div class="cauldron-hero-rig" id="cauldron-hero-rig">${getHeroRigByMode('alchemy')}</div>
        <div class="alchemy-workbench">
          <button type="button" class="k2-hero-clue-card compact" id="btn-k2-clue" title="點我聽拼音提示">
            <span class="k2-clue-illus">${getK2WordIllustrationSvg(q.resultChar, q.pic)}</span>
            <span class="k2-speak-tag">${iconSpeaker(true, 16)} <span>聽拼音</span></span>
          </button>
          <div class="alchemy-formula">
            ${slot1Html}
            <div class="alchemy-plus">＋</div>
            ${slot2Html}
            ${toneHtml}
            <div class="alchemy-plus">＝</div>
            <button type="button" class="alchemy-slot k2-hanzi-goal ${s.answered ? 'result-forged' : ''}" id="btn-k2-goal-hanzi" title="點我聽國字發音">
              ${s.answered ? renderCharWithZhuyin(q.resultChar, q.fullZhuyin, 'k2ruby') : escapeHtml(q.resultChar)}
            </button>
          </div>
        </div>
      </div>
      <div class="options-grid k2-spell-opts" id="k2-spell-opts"></div>
    `;

    this.bindArcadeContextBanner(q);

    const potRig = document.getElementById('cauldron-hero-rig');
    const potMouth = document.getElementById('cauldron-mouth-target');
    const wrap = document.getElementById('k2-spell-opts');
    q.shuffledOptions.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-card-btn k2-zy-card-btn alchemy-potion-btn';
      btn.dataset.optIdx = idx;
      if (s.answered) {
        if (opt === q.answer) btn.classList.add('correct-pick');
        else if (opt === s.pickedValue) btn.classList.add('wrong-pick');
      }
      btn.innerHTML = `
        <span class="arcade-opt-prop">${getMagicPotionSvg(idx)}</span>
        <span class="k2-zy-opt-center">${renderVerticalZhuyin(opt, 'bubble')}</span>
        <span class="opt-speak-chip" title="聽注音發音">${iconSpeaker(true, 16)}</span>
      `;
      const spk = btn.querySelector('.opt-speak-chip');
      if (spk) {
        spk.onclick = (e) => {
          e.stopPropagation();
          e.preventDefault();
          this.sound.speak(opt);
        };
      }
      btn.onclick = () => {
        if (s.answered || q._alchemyBusy) return;
        q._alchemyBusy = true;
        this.sound.playCauldronBubble();
        const br = btn.getBoundingClientRect();
        const targetEl = potMouth || potRig;
        const pr = targetEl ? targetEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: br.top - 90, width: 0, height: 0 };
        this.fx.flyItem(
          br.left + br.width / 2,
          br.top + br.height / 2,
          pr.left + pr.width / 2,
          pr.top + pr.height / 2,
          'potion',
          'rgba(192, 132, 252, 0.92)',
          () => {
            q._alchemyBusy = false;
            this.fx.shockwave(pr.left + pr.width / 2, pr.top + pr.height / 2, '#c084fc', 100);
            this.handleAnswer(opt === q.answer, opt);
          },
          78,
          'potion'
        );
      };
      wrap.appendChild(btn);
    });
  }

  renderK2MoleMode(arena, q, s) {
    arena.innerHTML = `
      <div class="k2-clue-bar-wrap">
        <button type="button" class="k2-hero-clue-card compact" id="btn-k2-clue" title="點我聽聲音提示">
          <span class="k2-clue-illus">${getK2WordIllustrationSvg(q.answer, q.pic)}</span>
          ${q.hintZhuyin ? `<span class="k2-mole-zy-badge">${renderVerticalZhuyin(q.hintZhuyin, 'bubble')}</span>` : ''}
          <span class="k2-speak-tag">${iconSpeaker(true, 16)} <span>聽音找字</span></span>
        </button>
      </div>
      <div class="mole-meadow-arena">
        <div class="mole-hero-header">
          <div class="mallet-hero-rig" id="mallet-hero-rig">${getHeroRigByMode('mole')}</div>
        </div>
        <div class="mole-holes-grid" id="mole-holes-grid"></div>
      </div>
    `;

    const clueBtn = document.getElementById('btn-k2-clue');
    if (clueBtn) {
      clueBtn.onclick = () => {
        this.sound.playPop();
        this.sound.speak(q.tts || q.answer);
      };
    }

    const malletRig = document.getElementById('mallet-hero-rig');
    const holes = document.getElementById('mole-holes-grid');
    const moleSrc = (window.__ART__ && window.__ART__.mole) || '';
    q.shuffledOptions.forEach((opt, idx) => {
      const hole = document.createElement('button');
      hole.type = 'button';
      hole.className = `mole-hole-btn m-${idx}`;
      hole.dataset.optIdx = idx;
      if (s.answered) {
        if (opt === q.answer) hole.classList.add('correct-pick');
        else if (opt === s.pickedValue) hole.classList.add('wrong-pick');
      }
      hole.innerHTML = `
        <span class="mole-critter">
          <img class="mole-pixar-img" src="${moleSrc}" alt="地鼠" />
          <span class="mole-sign k2-mole-hanzi">${escapeHtml(stripDisplayEmojis(opt))}</span>
        </span>
        <span class="mole-mound"></span>
      `;
      hole.onclick = () => {
        if (s.answered || q._moleWhacking) return;
        q._moleWhacking = true;
        hole.classList.add('whacking');
        if (malletRig) malletRig.classList.add('mallet-swing-hide');
        const isOk = opt === q.answer;
        this.sound.playHammerBonk(isOk);
        const r = hole.getBoundingClientRect();
        this.fx.screenShake(8);
        this.fx.swingGiantMallet(r.left + r.width / 2, r.top + r.height * 0.42, isOk, () => {
          q._moleWhacking = false;
          this.handleAnswer(isOk, opt);
        });
      };
      holes.appendChild(hole);
    });
  }

  renderFillBlankMode(arena, q, s) {
    const slots = q._blankSlots || q.answers.map(() => null);
    const locked = q._lockedSlots || q.answers.map(() => false);
    const tiles = q._tiles || [];
    const activeSlot = Math.max(0, Math.min(q.answers.length - 1, q._activeSlot || 0));

    let blankCursor = 0;
    const sentenceHtml = (q.segments || []).map((seg) => {
      if (seg !== null) {
        return `<span class="fill-seg-text">${this.fmtText(seg, q)}</span>`;
      }
      const bIdx = blankCursor++;
      const filled = slots[bIdx];
      let cls = 'fill-blank-slot';
      let content = '？';
      if (s.answered) {
        const expected = q.answers[bIdx];
        const ok = filled && filled.text === expected;
        cls += ok ? ' correct-pick' : ' wrong-pick';
        content = this.renderFillToken(expected, q);
      } else if (filled) {
        cls += locked[bIdx] ? ' is-locked-good' : ' is-filled';
        content = this.renderFillToken(filled.text, q);
      } else if (bIdx === activeSlot) {
        cls += ' is-active';
      }
      return `<button type="button" class="${cls}" data-blank-idx="${bIdx}" ${s.answered || locked[bIdx] ? 'disabled' : ''}>${content}</button>`;
    }).join('');

    arena.innerHTML = `
      <div class="fill-blank-stage">
        <div class="fill-hero-header">
          <div class="wand-hero-rig" id="wand-hero-rig">${getHeroRigByMode('fill_blank')}</div>
        </div>
        ${q._fillMsg && !s.answered ? `<div class="fill-retry-banner">${escapeHtml(q._fillMsg)}</div>` : ''}
        <div class="fill-sentence-scroll" id="fill-sentence-scroll">${sentenceHtml}</div>
        <div class="fill-tiles-tray" id="fill-tiles-tray"></div>
      </div>
    `;

    // Clicking a blank slot selects it (or clears it if filled & unlocked)
    arena.querySelectorAll('.fill-blank-slot').forEach((slotBtn) => {
      const bIdx = Number(slotBtn.dataset.blankIdx);
      slotBtn.onclick = () => {
        if (s.answered || locked[bIdx]) return;
        this.sound.playTap();
        if (slots[bIdx]) {
          const prev = slots[bIdx];
          const orig = tiles.find((t) => t.id === prev.id);
          if (orig) orig.used = false;
          slots[bIdx] = null;
        }
        q._activeSlot = bIdx;
        this.render();
      };
    });

    const tray = document.getElementById('fill-tiles-tray');
    const wandRig = document.getElementById('wand-hero-rig');
    const effG = this.getQuestionGrade(q);
    const showTileSpk = effG === 'k2' || effG === 'g1' || Boolean(q.optZhuyin);

    tiles.forEach((tile, tIdx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `fill-tile-btn ${tile.used ? 'is-used' : ''}`;
      btn.dataset.optIdx = tIdx;
      btn.dataset.tileText = tile.text;
      if (q._hintShown && !s.answered && q._hintTileText === tile.text && !tile.used) {
        btn.classList.add('hint-glow-target');
      }
      const tokenHtml = this.renderFillToken(tile.text, q);
      btn.innerHTML = `
        <span>${tokenHtml}</span>
        ${showTileSpk ? `<span class="opt-speak-chip" title="聽發音">${iconSpeaker(true, 15)}</span>` : ''}
      `;
      const spk = btn.querySelector('.opt-speak-chip');
      if (spk) {
        spk.onclick = (e) => {
          e.stopPropagation();
          e.preventDefault();
          this.sound.speak(tile.text);
        };
      }
      btn.onclick = () => {
        if (s.answered || tile.used || q._fillBusy) return;
        // Find target blank: activeSlot if empty, else first empty slot
        let targetIdx = (!slots[activeSlot] && !locked[activeSlot])
          ? activeSlot
          : slots.findIndex((sl, idx) => !sl && !locked[idx]);
        if (targetIdx < 0) return;

        tile.used = true;
        slots[targetIdx] = tile;
        q._fillMsg = '';
        if (wandRig) wandRig.classList.add('wand-casting');
        this.sound.playPop();

        const nextEmpty = slots.findIndex((sl, idx) => !sl && !locked[idx]);
        if (nextEmpty >= 0) {
          q._activeSlot = nextEmpty;
          if (q._hintShown) q._hintTileText = q.answers[nextEmpty];
          this.render();
          return;
        }

        // All blanks filled -> evaluate!
        const allOk = q.answers.every((ans, idx) => slots[idx] && slots[idx].text === ans);
        if (allOk) {
          q._fillBusy = true;
          this.render();
          const sc = document.getElementById('fill-sentence-scroll');
          const r = sc ? sc.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
          this.fx.confettiBurst(r.left + r.width / 2, r.top + r.height / 2, 34);
          setTimeout(() => {
            q._fillBusy = false;
            this.handleAnswer(true, q.answers.join('／'));
          }, 260);
        } else if ((q._fillRetries || 0) < 1) {
          q._fillRetries = (q._fillRetries || 0) + 1;
          let keptRight = 0;
          q.answers.forEach((ans, idx) => {
            if (slots[idx] && slots[idx].text === ans) {
              locked[idx] = true;
              keptRight++;
            } else if (slots[idx]) {
              const orig = tiles.find((t) => t.id === slots[idx].id);
              if (orig) orig.used = false;
              slots[idx] = null;
            }
          });
          const retrySlot = slots.findIndex((sl) => !sl);
          q._activeSlot = retrySlot >= 0 ? retrySlot : 0;
          if (q._hintShown && retrySlot >= 0) q._hintTileText = q.answers[retrySlot];
          q._fillMsg = keptRight > 0
            ? '已經答對一格囉！幫發光的空格換一張字塊，再試一次保住連擊！'
            : '差一點點喔！已退回發光字塊，再試一次保住連擊！';
          this.sound.playWrong();
          if (this.state.autoRead) this.sound.speak('差一點點喔！再換一張字塊試試看！');
          this.render();
        } else {
          this.handleAnswer(false, slots.map((sl) => (sl ? sl.text : '')).join('／'));
        }
      };
      tray.appendChild(btn);
    });
  }

  renderFillToken(text, q) {
    if (q && q.optZhuyin && q.optZhuyin[text]) {
      return renderCharWithZhuyin(text, q.optZhuyin[text], 'k2ruby');
    }
    return this.fmtText(text, q);
  }

  renderSortBucketMode(arena, q, s) {
    const queue = q._sortQueue || [];
    const idx = q._sortIdx || 0;
    const total = queue.length;
    const curItem = idx < total ? queue[idx] : null;
    const buckets = q.buckets || [];
    const sortedMap = q._bucketSorted || {};

    let spotlightHtml = '';
    if (s.answered || !curItem) {
      spotlightHtml = `<div class="sort-progress-pill" style="background:#d1fae5;border-color:#10b981;color:#065f46;">全數 ${total} 張卡片分類完成！</div>`;
    } else if (curItem.word && curItem.zy) {
      spotlightHtml = `
        <button type="button" class="sort-spotlight-card" id="btn-sort-card" title="點我聽發音">
          <span class="k2-clue-illus">${getK2WordIllustrationSvg(curItem.word)}</span>
          <span>${renderCharWithZhuyin(curItem.word, curItem.zy, 'k2ruby')}</span>
          ${iconSpeaker(true, 18)}
        </button>
        <div class="sort-card-tap-hint">點下方左邊或右邊的寶箱，把這張卡放進去！</div>
      `;
    } else {
      spotlightHtml = `
        <button type="button" class="sort-spotlight-card" id="btn-sort-card" title="點我聽發音">
          <span>${this.fmtText(curItem.text, q)}</span>
          ${iconSpeaker(true, 18)}
        </button>
        <div class="sort-card-tap-hint">點下方左邊或右邊的寶箱，把這張卡分類放進去！</div>
      `;
    }

    arena.innerHTML = `
      <div class="sort-bucket-stage">
        <div class="sort-top-strip">
          <div class="sorter-hero-rig">${getHeroRigByMode('sort_bucket')}</div>
          <div class="sort-progress-pill">分類進度：${Math.min(idx, total)} / ${total} 張</div>
        </div>
        ${q._sortMsg && !s.answered ? `<div class="fill-retry-banner">${escapeHtml(q._sortMsg)}</div>` : ''}
        <div class="sort-active-card-zone">${spotlightHtml}</div>
        <div class="sort-buckets-grid" id="sort-buckets-grid"></div>
      </div>
    `;

    const cardBtn = document.getElementById('btn-sort-card');
    if (cardBtn && curItem) {
      cardBtn.onclick = () => {
        this.sound.playPop();
        this.sound.speak(curItem.tts || curItem.text);
      };
    }

    const grid = document.getElementById('sort-buckets-grid');
    buckets.forEach((b, bIdx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sort-chest-btn bucket-${bIdx % 2}`;
      btn.dataset.bucketId = b.id;
      btn.dataset.optIdx = bIdx;
      if (q._hintShown && !s.answered && curItem && q._hintBucketId === b.id) {
        btn.classList.add('hint-glow-target');
      }
      const caught = sortedMap[b.id] || [];
      btn.innerHTML = `
        ${iconMilestoneChest(caught.length > 0, false, 30)}
        <div class="sort-chest-title">${this.fmtText(b.label, q)}</div>
        ${b.sub ? `<div class="sort-chest-sub">${this.fmtText(b.sub, q)}</div>` : ''}
        <div class="sort-caught-chips">
          ${caught.map((it) => `<span class="sort-caught-chip">${escapeHtml(it.text || it.word)}</span>`).join('')}
        </div>
      `;

      btn.onclick = () => {
        if (s.answered || !curItem || q._sortBusy) return;
        const r = btn.getBoundingClientRect();
        if (curItem.bucket === b.id) {
          q._sortBusy = true;
          this.sound.playPairMatch();
          this.fx.confettiBurst(r.left + r.width / 2, r.top + r.height * 0.4, 24);
          sortedMap[b.id].push(curItem);
          q._sortIdx = idx + 1;
          q._sortMsg = '';
          const nextItem = queue[q._sortIdx];
          if (q._hintShown && nextItem) {
            q._hintBucketId = nextItem.bucket;
          }
          setTimeout(() => {
            q._sortBusy = false;
            if (q._sortIdx >= total) {
              this.handleAnswer((q._sortWrongs || 0) <= 1, 'sorted_all');
            } else {
              this.render();
              if (this.state.autoRead && nextItem && nextItem.tts) {
                this.sound.speak(nextItem.tts);
              }
            }
          }, 220);
        } else {
          q._sortWrongs = (q._sortWrongs || 0) + 1;
          this.sound.playWrong();
          btn.classList.remove('shake-no');
          void btn.offsetWidth;
          btn.classList.add('shake-no');
          q._sortMsg = `「${curItem.text || curItem.word}」不屬於這個寶箱喔，試試看另一個寶箱！`;
          if (this.state.autoRead) this.sound.speak('再想想看另一個寶箱喔！');
          this.render();
        }
      };

      grid.appendChild(btn);
    });
  }

  renderLinkPairMode(arena, q, s) {
    const leftNodes = q._linkLeft || [];
    const rightNodes = q._linkRight || [];
    const matched = q._linkMatched || [];
    const total = leftNodes.length;
    const beamColors = ['#ec4899', '#3b82f6', '#10b981', '#f59e0b'];

    arena.innerHTML = `
      <div class="link-pair-stage">
        <div class="link-hero-header">
          <div class="link-hero-rig">${getHeroRigByMode('link_pair')}</div>
          <div class="sort-progress-pill" style="border-color:#ec4899;color:#9d174d;">
            已連線：${s.answered ? total : matched.length} / ${total} 組
          </div>
        </div>
        ${q._linkMsg && !s.answered ? `<div class="fill-retry-banner">${escapeHtml(q._linkMsg)}</div>` : ''}
        <div class="link-board-wrap" id="link-board-wrap">
          <div class="link-col link-col-left" id="link-col-left"></div>
          <div class="link-gap-spacer"></div>
          <div class="link-col link-col-right" id="link-col-right"></div>
          <svg class="link-lines-svg" id="link-lines-svg" aria-hidden="true"></svg>
        </div>
      </div>
    `;

    const leftCol = document.getElementById('link-col-left');
    const rightCol = document.getElementById('link-col-right');

    const renderNodeBody = (node, side) => {
      if (node.k2) {
        if (node.k2.hanzi) {
          return `<span class="arcade-k2-pure-hanzi" style="font-size:2.1rem;">${escapeHtml(node.k2.hanzi)}</span>`;
        }
        return `
          <span class="k2-clue-illus" style="width:44px;height:44px;">${getK2WordIllustrationSvg(node.k2.word)}</span>
          <span>${renderVerticalZhuyin(node.k2.zy, 'bubble')}</span>
        `;
      }
      return `<span>${this.fmtText(node.text, q)}</span>`;
    };

    const tryMatch = () => {
      if (q._selLeft === null || q._selRight === null) return;
      const lNode = leftNodes[q._selLeft];
      const rNode = rightNodes[q._selRight];
      if (!lNode || !rNode) return;
      if (lNode.id === rNode.id) {
        lNode.matched = true;
        rNode.matched = true;
        matched.push({ leftIdx: q._selLeft, rightIdx: q._selRight, pairId: lNode.id, colorIdx: matched.length % beamColors.length });
        q._selLeft = null;
        q._selRight = null;
        q._linkMsg = '';
        this.sound.playPairMatch();
        const board = document.getElementById('link-board-wrap');
        if (board) {
          const br = board.getBoundingClientRect();
          this.fx.confettiBurst(br.left + br.width / 2, br.top + br.height / 2, 26);
        }
        if (q._hintShown) {
          const nextUnm = leftNodes.find((n) => !n.matched);
          q._hintPairId = nextUnm ? nextUnm.id : null;
        }
        if (matched.length >= total) {
          this.render();
          setTimeout(() => {
            this.handleAnswer((q._linkWrongs || 0) <= 1, 'linked_all');
          }, 320);
        } else {
          this.render();
        }
      } else {
        q._linkWrongs = (q._linkWrongs || 0) + 1;
        q._linkMismatchPair = { l: q._selLeft, r: q._selRight };
        q._linkMsg = '這兩張不是同一組喔，再換一張連連看！';
        this.sound.playWrong();
        this.render();
        setTimeout(() => {
          q._linkMismatchPair = null;
          q._selLeft = null;
          q._selRight = null;
          if (this.view === 'play' && this.session && this.session.questions[this.session.index] === q && !s.answered) {
            this.render();
          }
        }, 420);
      }
    };

    leftNodes.forEach((node, lIdx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `link-left-${lIdx}`;
      btn.dataset.pairId = String(node.id);
      const isMis = q._linkMismatchPair && q._linkMismatchPair.l === lIdx;
      const isMatched = Boolean(s.answered || node.matched);
      btn.className = `link-node-btn ${isMatched ? 'is-matched' : ''} ${q._selLeft === lIdx ? 'is-selected' : ''} ${isMis ? 'is-mismatch' : ''}`;
      if (q._hintShown && !s.answered && !isMatched && q._hintPairId === node.id) {
        btn.classList.add('hint-glow-target');
      }
      btn.innerHTML = `${renderNodeBody(node, 'left')}<span class="link-dot-anchor"></span>`;
      btn.onclick = () => {
        if (s.answered || node.matched || q._linkMismatchPair) return;
        this.sound.playTap();
        if (this.state.autoRead && node.tts) this.sound.speak(node.tts);
        q._selLeft = q._selLeft === lIdx ? null : lIdx;
        if (q._selLeft !== null && q._selRight !== null) {
          tryMatch();
        } else {
          this.render();
        }
      };
      leftCol.appendChild(btn);
    });

    rightNodes.forEach((node, rIdx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `link-right-${rIdx}`;
      btn.dataset.pairId = String(node.id);
      const isMis = q._linkMismatchPair && q._linkMismatchPair.r === rIdx;
      const isMatched = Boolean(s.answered || node.matched);
      btn.className = `link-node-btn ${isMatched ? 'is-matched' : ''} ${q._selRight === rIdx ? 'is-selected' : ''} ${isMis ? 'is-mismatch' : ''}`;
      if (q._hintShown && !s.answered && !isMatched && q._hintPairId === node.id) {
        btn.classList.add('hint-glow-target');
      }
      btn.innerHTML = `<span class="link-dot-anchor"></span>${renderNodeBody(node, 'right')}`;
      btn.onclick = () => {
        if (s.answered || node.matched || q._linkMismatchPair) return;
        this.sound.playTap();
        if (this.state.autoRead && node.tts) this.sound.speak(node.tts);
        q._selRight = q._selRight === rIdx ? null : rIdx;
        if (q._selLeft !== null && q._selRight !== null) {
          tryMatch();
        } else {
          this.render();
        }
      };
      rightCol.appendChild(btn);
    });

    // Draw smooth glowing rainbow SVG energy beams between matched pairs
    requestAnimationFrame(() => {
      const board = document.getElementById('link-board-wrap');
      const svg = document.getElementById('link-lines-svg');
      if (!board || !svg) return;
      const br = board.getBoundingClientRect();
      const linesToDraw = s.answered
        ? leftNodes.map((ln, lIdx) => ({
            leftIdx: lIdx,
            rightIdx: rightNodes.findIndex((rn) => rn.id === ln.id),
            colorIdx: lIdx % beamColors.length,
          }))
        : matched;
      svg.innerHTML = linesToDraw.map((m) => {
        const lEl = document.getElementById(`link-left-${m.leftIdx}`);
        const rEl = document.getElementById(`link-right-${m.rightIdx}`);
        if (!lEl || !rEl) return '';
        const lr = lEl.getBoundingClientRect();
        const rr = rEl.getBoundingClientRect();
        const x1 = lr.right - br.left;
        const y1 = lr.top + lr.height / 2 - br.top;
        const x2 = rr.left - br.left;
        const y2 = rr.top + rr.height / 2 - br.top;
        const mx = (x1 + x2) / 2;
        const col = beamColors[m.colorIdx % beamColors.length];
        return `
          <path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="6.5" stroke-linecap="round" opacity="0.88"/>
          <path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="6 6" stroke-linecap="round" opacity="0.85"/>
        `;
      }).join('');
    });
  }

  renderCharMorphMode(arena, q, s) {
    const steps = q.steps || [];
    const curIdx = Math.min(steps.length - 1, q._morphStep || 0);
    const step = steps[curIdx];
    const doneList = q._morphDone || [];
    const isK2Morph = Boolean(q.isK2Morph);
    const showForged = Boolean(s.answered || q._morphJustForged);

    const medalsHtml = steps.map((st, idx) => {
      const done = s.answered || idx < doneList.length;
      const isCur = !s.answered && idx === curIdx;
      return `
        <div class="morph-medal ${done ? 'is-done' : isCur ? 'is-current' : ''}">
          <span style="font-size:0.72rem;opacity:0.8;">第 ${idx + 1} 變</span>
          <span class="morph-medal-char">${done ? escapeHtml(st.result) : '？'}</span>
        </div>
      `;
    }).join('');

    const isZyBase = /^[\u3105-\u3129ˊˇˋ˙\s]+$/.test(step.base || '');
    const baseRendered = isZyBase ? renderVerticalZhuyin(step.base, 'bubble') : escapeHtml(step.base);
    const ansRendered = showForged
      ? (isZyBase ? renderVerticalZhuyin(step.answer, 'bubble') : escapeHtml(step.answer))
      : '？';
    const resultHtml = showForged
      ? (step.resultZy ? renderCharWithZhuyin(step.result, step.resultZy, 'k2ruby') : escapeHtml(step.result))
      : '？';

    let formulaHtml = '';
    if (step.basePos === 'bottom' || step.basePos === 'top') {
      const topSlot = step.basePos === 'top'
        ? `<div class="alchemy-slot">${baseRendered}</div>`
        : `<div class="alchemy-slot ${showForged ? 'result-forged' : 'mystery'}">${ansRendered}</div>`;
      const botSlot = step.basePos === 'top'
        ? `<div class="alchemy-slot ${showForged ? 'result-forged' : 'mystery'}">${ansRendered}</div>`
        : `<div class="alchemy-slot">${baseRendered}</div>`;
      formulaHtml = `
        <div class="alchemy-formula">
          <div class="alchemy-stack">
            ${topSlot}
            <div class="alchemy-plus">＋</div>
            ${botSlot}
          </div>
          <div class="alchemy-plus">＝</div>
          <div class="alchemy-slot ${showForged ? 'result-forged' : 'mystery'}">${resultHtml}</div>
        </div>
      `;
    } else {
      const leftSlot = step.basePos === 'left'
        ? `<div class="alchemy-slot">${baseRendered}</div>`
        : `<div class="alchemy-slot ${showForged ? 'result-forged' : 'mystery'}">${ansRendered}</div>`;
      const rightSlot = step.basePos === 'left'
        ? `<div class="alchemy-slot ${showForged ? 'result-forged' : 'mystery'}">${ansRendered}</div>`
        : `<div class="alchemy-slot">${baseRendered}</div>`;
      formulaHtml = `
        <div class="alchemy-formula">
          ${leftSlot}
          <div class="alchemy-plus">＋</div>
          ${rightSlot}
          <div class="alchemy-plus">＝</div>
          <div class="alchemy-slot ${showForged ? 'result-forged' : 'mystery'}">${resultHtml}</div>
        </div>
      `;
    }

    arena.innerHTML = `
      <div class="morph-cube-stage">
        <div class="sort-top-strip">
          <div class="morph-hero-rig">${getHeroRigByMode('char_morph')}</div>
          <div class="morph-steps-strip">${medalsHtml}</div>
        </div>
        ${q._morphMsg && !s.answered ? `<div class="fill-retry-banner">${escapeHtml(q._morphMsg)}</div>` : ''}
        <div class="morph-workbench" id="morph-workbench">
          ${isK2Morph && step.clueWord ? `
            <button type="button" class="k2-hero-clue-card compact" id="btn-morph-clue" title="點我聽發音">
              <span class="k2-clue-illus">${getK2WordIllustrationSvg(step.clueWord)}</span>
              <span class="k2-speak-tag">${iconSpeaker(true, 16)} <span>${escapeHtml(step.clue || '聽發音')}</span></span>
            </button>
          ` : `<div class="morph-clue-pill">${this.fmtText(step.clue, q)}</div>`}
          ${formulaHtml}
        </div>
        <div class="morph-options-row" id="morph-options-row"></div>
      </div>
    `;

    const clueBtn = document.getElementById('btn-morph-clue');
    if (clueBtn) {
      clueBtn.onclick = () => {
        this.sound.playPop();
        this.sound.speak(step.tts || step.result);
      };
    }

    const optsRow = document.getElementById('morph-options-row');
    const stepOpts = (q._morphOptions && q._morphOptions[curIdx]) || step.options || [];
    stepOpts.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'morph-crystal-btn';
      btn.dataset.optIdx = idx;
      if (q._hintShown && !s.answered && q._hintMorphAns === opt) {
        btn.classList.add('hint-glow-target');
      }
      const isPureZy = /^[\u3105-\u3129ˊˇˋ˙\s]+$/.test(opt);
      const effG = this.getQuestionGrade(q);
      const showMorphSpk = isK2Morph || effG === 'k2' || effG === 'g1';
      btn.innerHTML = `
        <span>${isPureZy ? renderVerticalZhuyin(opt, 'bubble') : escapeHtml(opt)}</span>
        ${showMorphSpk ? `<span class="opt-speak-chip" title="聽發音">${iconSpeaker(true, 15)}</span>` : ''}
      `;
      const spk = btn.querySelector('.opt-speak-chip');
      if (spk) {
        spk.onclick = (e) => {
          e.stopPropagation();
          e.preventDefault();
          this.sound.speak(opt);
        };
      }
      btn.onclick = () => {
        if (s.answered || q._morphBusy) return;
        const wb = document.getElementById('morph-workbench');
        const r = wb ? wb.getBoundingClientRect() : btn.getBoundingClientRect();
        if (opt === step.answer) {
          q._morphBusy = true;
          q._morphJustForged = true;
          q._morphMsg = '';
          this.sound.playCauldronBubble();
          this.sound.playPairMatch();
          this.fx.shockwave(r.left + r.width / 2, r.top + r.height / 2, '#f59e0b', 110);
          this.fx.confettiBurst(r.left + r.width / 2, r.top + r.height / 2, 32);
          const nextSt = steps[curIdx + 1];
          if (this.state.autoRead) {
            const forgedLine = step.tts || `變出${step.result}！`;
            if (nextSt && (effG === 'k2' || effG === 'g1' || this.sound.isSlowSpeechActive())) {
              this.sound.speak(`${forgedLine} 下一變：${stripDisplayEmojis(nextSt.clue)}`);
            } else {
              this.sound.speak(forgedLine);
            }
          }
          this.render();
          setTimeout(() => {
            q._morphBusy = false;
            q._morphJustForged = false;
            doneList.push(step);
            if (curIdx + 1 >= steps.length) {
              this.handleAnswer((q._morphWrongs || 0) <= 1, steps.map((x) => x.result).join('・'));
            } else {
              q._morphStep = curIdx + 1;
              if (q._hintShown && steps[q._morphStep]) {
                q._hintMorphAns = steps[q._morphStep].answer;
              }
              this.render();
            }
          }, 560);
        } else {
          q._morphWrongs = (q._morphWrongs || 0) + 1;
          this.sound.playWrong();
          btn.classList.remove('shake-no');
          void btn.offsetWidth;
          btn.classList.add('shake-no');
          q._morphMsg = '差一點點！看清楚語詞意思再選另一個變身零件喔！';
          if (this.state.autoRead) this.sound.speak('再想想看另一個喔！');
          this.render();
        }
      };
      optsRow.appendChild(btn);
    });
  }

  renderWordBridgeMode(arena, q, s) {
    const steps = q.steps || [];
    const curIdx = Math.min(q._bridgeStep || 0, Math.max(0, steps.length - 1));
    const doneList = q._bridgeDone || [];
    const step = steps[curIdx];
    const stageBg = (window.__ART__ && window.__ART__.stages && window.__ART__.stages.word_bridge) || '';
    const currentPet = PET_CATALOG.find((p) => p.id === this.state.equippedPet) || PET_CATALOG[0];
    const petImg = this.getPetArt(currentPet.id);
    const petStepPos = s.answered ? steps.length + 1 : doneList.length; // 0=start, 1..3=planks, 4=chest
    const effG = this.getQuestionGrade(q);
    const showPlankSpk = effG === 'k2' || effG === 'g1' || this.sound.isSlowSpeechActive();

    const planksHtml = steps.map((st, idx) => {
      const isDone = idx < doneList.length || s.answered;
      const isCur = !s.answered && idx === curIdx;
      const label = isDone ? this.fmtText(st.answer, q) : (isCur ? '？' : `第 ${idx + 1} 步`);
      return `
        <div class="bridge-plank-node ${isDone ? 'is-built' : ''} ${isCur ? 'is-current' : ''}">
          ${petStepPos === idx + 1 ? `<img class="bridge-pet-jumper" src="${petImg}" alt="" />` : ''}
          <div class="bridge-plank-tile">${label}</div>
        </div>
      `;
    }).join('');

    arena.innerHTML = `
      <div class="nano-stage-card word-bridge-stage">
        <div class="bridge-scene-viewport" style="${stageBg ? `background-image:url('${stageBg}')` : ''}">
          <div class="bridge-scene-scrim"></div>
          <div class="bridge-progress-chip">彩虹橋進度：${Math.min(doneList.length, steps.length)} / ${steps.length} 塊</div>
          <div class="bridge-crossing-lane">
            <div class="bridge-bank start-bank">
              ${petStepPos === 0 ? `<img class="bridge-pet-jumper" src="${petImg}" alt="" />` : ''}
              <span class="bridge-bank-pill">起點島</span>
            </div>
            <div class="bridge-planks-row">${planksHtml}</div>
            <div class="bridge-bank goal-bank ${s.answered ? 'is-reached' : ''}">
              ${petStepPos > steps.length ? `<img class="bridge-pet-jumper" src="${petImg}" alt="" />` : ''}
              <span class="bridge-bank-pill">${iconMilestoneChest(s.answered, false, 20)} <span>寶箱岸</span></span>
            </div>
          </div>
        </div>
        ${q._bridgeMsg && !s.answered ? `<div class="fill-retry-banner">${escapeHtml(q._bridgeMsg)}</div>` : ''}
        ${!s.answered && step ? `
          <div class="bridge-clue-box" id="bridge-clue-box">
            <span class="bridge-step-tag">第 ${curIdx + 1} 塊彩虹橋板</span>
            <div class="bridge-clue-text">${this.fmtText(step.clue, q)}</div>
          </div>
          <div class="bridge-options-row" id="bridge-opts-row"></div>
        ` : `
          <div class="bridge-clue-box is-complete">
            <div class="bridge-clue-text">彩虹造詞橋鋪設完成！${escapeHtml(currentPet.name)}順利拿到黃金寶箱！</div>
          </div>
        `}
      </div>
    `;

    if (s.answered || !step) return;
    const optsRow = document.getElementById('bridge-opts-row');
    const stepOpts = (q._bridgeOptions && q._bridgeOptions[curIdx]) || step.options || [];
    stepOpts.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bridge-plank-btn';
      btn.dataset.optIdx = idx;
      if (q._hintShown && q._hintBridgeAns === opt) {
        btn.classList.add('hint-glow-target');
      }
      const isPureZy = /^[\u3105-\u3129ˊˇˋ˙\s]+$/.test(stripDisplayEmojis(opt));
      btn.innerHTML = `
        <span class="bridge-opt-text">${isPureZy ? renderVerticalZhuyin(opt, 'bubble') : this.fmtText(opt, q)}</span>
        ${showPlankSpk ? `<span class="opt-speak-chip" title="聽發音">${iconSpeaker(true, 15)}</span>` : ''}
      `;
      const spk = btn.querySelector('.opt-speak-chip');
      if (spk) {
        spk.onclick = (e) => {
          e.stopPropagation();
          e.preventDefault();
          this.sound.speak(opt);
        };
      }
      btn.onclick = () => {
        if (s.answered || q._bridgeBusy) return;
        const r = btn.getBoundingClientRect();
        if (opt === step.answer) {
          q._bridgeBusy = true;
          q._bridgeMsg = '';
          this.sound.playPairMatch();
          this.fx.magicDustBurst(r.left + r.width / 2, r.top + r.height / 2, 22);
          this.fx.shockwave(r.left + r.width / 2, r.top + r.height / 2, '#38bdf8', 95);
          const nextSt = steps[curIdx + 1];
          const nextOpts = (q._bridgeOptions && q._bridgeOptions[curIdx + 1]) || (nextSt && nextSt.options) || [];
          if (this.state.autoRead) {
            const okWord = step.tts || opt;
            if (nextSt && showPlankSpk) {
              this.sound.speak(`${okWord}！下一塊橋板：${stripDisplayEmojis(nextSt.clue).replace(/（\s*）/g, '空格')}。選項有：${nextOpts.join('、')}。`);
            } else {
              this.sound.speak(okWord);
            }
          }
          doneList.push(step);
          if (curIdx + 1 >= steps.length) {
            this.fx.launchFirework(window.innerWidth * 0.5, window.innerHeight * 0.25);
            this.render();
            setTimeout(() => {
              q._bridgeBusy = false;
              this.handleAnswer((q._bridgeWrongs || 0) <= 1, steps.map((x) => x.answer).join('→'));
            }, 460);
          } else {
            q._bridgeStep = curIdx + 1;
            if (q._hintShown && steps[q._bridgeStep]) {
              q._hintBridgeAns = steps[q._bridgeStep].answer;
            }
            this.render();
            setTimeout(() => { q._bridgeBusy = false; }, 220);
          }
        } else {
          q._bridgeWrongs = (q._bridgeWrongs || 0) + 1;
          this.sound.playWrong();
          q._bridgeMsg = '這塊橋板不太合喔！再看看提示，換一塊彩虹橋板試試！';
          if (this.state.autoRead) this.sound.speak('換另一塊橋板試試看喔！');
          this.render();
        }
      };
      optsRow.appendChild(btn);
    });
  }

  renderMagicMirrorMode(arena, q, s) {
    const stageBg = (window.__ART__ && window.__ART__.stages && window.__ART__.stages.magic_mirror) || '';
    const tiles = Array.isArray(q._mirrorTiles) ? q._mirrorTiles : [true, true, true, true, true, true];
    const clearedCount = tiles.filter((covered) => !covered).length;
    const isRevealed = Boolean(s.answered || q._mirrorRevealed || clearedCount >= 3);
    const isK2 = Boolean(q.id && q.id.startsWith('k2_'));

    arena.innerHTML = `
      <div class="nano-stage-card magic-mirror-stage">
        <div class="mirror-viewport" id="mirror-viewport" style="${stageBg ? `background-image:url('${stageBg}')` : ''}">
          <div class="mirror-oval-lens ${isRevealed ? 'is-clear' : ''}" id="mirror-lens">
            <div class="mirror-clue-underlay">
              ${q.revealBadge ? `<span class="mirror-clue-badge">${escapeHtml(q.revealBadge)}</span>` : ''}
              ${isK2 && q.pic ? `<span class="k2-clue-illus">${getK2WordIllustrationSvg(q.charFocus || q.answer, q.pic)}</span>` : ''}
              <div class="mirror-clue-main">${this.fmtText(q.revealClue || q.charFocus || '', q)}</div>
            </div>
            ${!isRevealed ? `
              <div class="mirror-mist-grid" id="mirror-mist-grid">
                ${tiles.map((covered, i) => `
                  <button type="button" class="mirror-mist-tile ${covered ? '' : 'is-wiped'}" data-mist-idx="${i}" aria-label="擦去魔法迷霧">
                    <span class="mist-sparkle-dot"></span>
                  </button>
                `).join('')}
              </div>
            ` : ''}
          </div>
          <div class="mirror-toolbar">
            <button type="button" id="btn-mirror-blow" class="toy-btn sm sun mirror-blow-btn" ${isRevealed ? 'disabled' : ''}>
              <span>${isRevealed ? '魔鏡已完全顯影！' : `施展吹霧魔法（已擦 ${clearedCount}/6）`}</span>
            </button>
            <button type="button" id="btn-mirror-speak" class="toy-btn sm mirror-speak-btn">
              ${iconSpeaker(true, 16)} <span>聽線索</span>
            </button>
          </div>
        </div>
        <div class="mirror-options-grid" id="mirror-opts-grid"></div>
      </div>
    `;

    const blowBtn = document.getElementById('btn-mirror-blow');
    if (blowBtn && !isRevealed) {
      blowBtn.onclick = () => {
        const lens = document.getElementById('mirror-lens');
        const lr = lens ? lens.getBoundingClientRect() : blowBtn.getBoundingClientRect();
        q._mirrorTiles = [false, false, false, false, false, false];
        q._mirrorRevealed = true;
        this.sound.playSparkleBurst();
        this.fx.magicDustBurst(lr.left + lr.width / 2, lr.top + lr.height / 2, 28);
        this.fx.shockwave(lr.left + lr.width / 2, lr.top + lr.height / 2, '#c084fc', 110);
        if (this.state.autoRead && q.revealClue) {
          this.sound.speak(stripDisplayEmojis(q.revealClue));
        }
        this.render();
      };
    }

    const spkBtn = document.getElementById('btn-mirror-speak');
    if (spkBtn) {
      spkBtn.onclick = () => {
        this.sound.playPop();
        this.sound.speak(q.tts || q.revealClue || q.prompt);
      };
    }

    const mistGrid = document.getElementById('mirror-mist-grid');
    if (mistGrid && !isRevealed) {
      const wipeTile = (btn) => {
        const idx = Number(btn.dataset.mistIdx);
        if (!q._mirrorTiles[idx]) return;
        q._mirrorTiles[idx] = false;
        const br = btn.getBoundingClientRect();
        this.sound.playPop();
        this.fx.magicDustBurst(br.left + br.width / 2, br.top + br.height / 2, 12);
        const nowCleared = q._mirrorTiles.filter((c) => !c).length;
        if (nowCleared >= 3) {
          q._mirrorRevealed = true;
          this.sound.playSparkleBurst();
        }
        this.render();
      };
      mistGrid.querySelectorAll('.mirror-mist-tile').forEach((tileBtn) => {
        tileBtn.onclick = () => wipeTile(tileBtn);
        tileBtn.onpointerenter = (e) => {
          if (e && e.buttons === 1) wipeTile(tileBtn);
        };
      });
    }

    const optsWrap = document.getElementById('mirror-opts-grid');
    (q.shuffledOptions || []).forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mirror-crystal-opt';
      btn.dataset.optIdx = idx;
      if (s.answered) {
        if (opt === q.answer) btn.classList.add('correct-pick');
        else if (opt === s.pickedValue) btn.classList.add('wrong-pick');
      }
      const isPureZy = /^[\u3105-\u3129ˊˇˋ˙\s]+$/.test(stripDisplayEmojis(opt));
      btn.innerHTML = `<span class="mirror-opt-label">${isPureZy ? renderVerticalZhuyin(opt, 'bubble') : this.fmtText(opt, q)}</span>`;
      btn.onclick = () => {
        if (s.answered || q._mirrorBusy) return;
        q._mirrorBusy = true;
        q._mirrorRevealed = true;
        q._mirrorTiles = [false, false, false, false, false, false];
        const br = btn.getBoundingClientRect();
        const lens = document.getElementById('mirror-lens');
        const lr = lens ? lens.getBoundingClientRect() : { left: window.innerWidth / 2, top: br.top - 90, width: 0, height: 0 };
        this.sound.playSparkleBurst();
        this.fx.flyItem(
          br.left + br.width / 2,
          br.top + br.height / 2,
          lr.left + lr.width / 2,
          lr.top + lr.height / 2,
          'star_orb',
          'rgba(192, 132, 252, 0.92)',
          () => {
            q._mirrorBusy = false;
            this.fx.magicDustBurst(lr.left + lr.width / 2, lr.top + lr.height / 2, 22);
            this.handleAnswer(opt === q.answer, opt);
          },
          48,
          'star_orb'
        );
      };
      optsWrap.appendChild(btn);
    });
  }

  renderStoryTheaterMode(arena, q, s) {
    const stageBg = (window.__ART__ && window.__ART__.stages && window.__ART__.stages.story_theater) || '';
    const currentPet = PET_CATALOG.find((p) => p.id === this.state.equippedPet) || PET_CATALOG[0];
    const petImg = this.getPetArt(currentPet.id);
    const activeLine = (s.answered && s.isCorrect && q.reaction) ? q.reaction : (q.line || '');

    arena.innerHTML = `
      <div class="nano-stage-card story-theater-stage">
        <div class="theater-viewport ${s.answered && s.isCorrect ? 'is-applause' : ''}" style="${stageBg ? `background-image:url('${stageBg}')` : ''}">
          <div class="theater-spotlight-overlay"></div>
          <div class="theater-stage-inner">
            <button type="button" class="theater-actor-avatar-btn" id="btn-theater-actor" title="點我重聽主角台詞">
              <img class="theater-actor-img" src="${petImg}" alt="${escapeHtml(q.speaker || currentPet.name)}" />
              <span class="theater-speaker-tag">${escapeHtml(q.speaker || currentPet.name)}</span>
            </button>
            <div class="theater-speech-bubble" id="theater-speech-bubble">
              <div class="theater-speech-text">${this.fmtText(activeLine, q)}</div>
              <button type="button" id="btn-theater-read" class="toy-btn sm sun theater-voice-btn">
                ${iconSpeaker(true, 15)} <span>聽主角說</span>
              </button>
            </div>
          </div>
        </div>
        ${q.sceneTask ? `<div class="theater-task-bar">${this.fmtText(q.sceneTask, q)}</div>` : ''}
        <div class="theater-options-grid" id="theater-opts-grid"></div>
      </div>
    `;

    const speakLine = () => {
      this.sound.playPop();
      this.sound.speak(`${q.speaker || ''}說：${stripDisplayEmojis(activeLine)}`);
    };
    const actorBtn = document.getElementById('btn-theater-actor');
    if (actorBtn) {
      actorBtn.onclick = () => {
        const r = actorBtn.getBoundingClientRect();
        this.fx.heartBurst(r.left + r.width / 2, r.top + 10, 8);
        speakLine();
      };
    }
    const readBtn = document.getElementById('btn-theater-read');
    if (readBtn) readBtn.onclick = speakLine;

    const optsWrap = document.getElementById('theater-opts-grid');
    (q.shuffledOptions || []).forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theater-script-btn';
      btn.dataset.optIdx = idx;
      if (s.answered) {
        if (opt === q.answer) btn.classList.add('correct-pick');
        else if (opt === s.pickedValue) btn.classList.add('wrong-pick');
      }
      this.populateArcadeOption(btn, opt, q, '');
      btn.onclick = () => {
        if (s.answered || q._theaterBusy) return;
        q._theaterBusy = true;
        const br = btn.getBoundingClientRect();
        const isOk = opt === q.answer;
        if (isOk) {
          this.fx.heartBurst(br.left + br.width / 2, br.top, 14);
          this.fx.magicDustBurst(window.innerWidth * 0.5, window.innerHeight * 0.35, 22);
        }
        setTimeout(() => {
          q._theaterBusy = false;
          this.handleAnswer(isOk, opt);
        }, 160);
      };
      optsWrap.appendChild(btn);
    });
  }

  renderDragonBoatMode(arena, q, s) {
    const steps = q.steps || [];
    const curIdx = Math.min(q._boatStep || 0, Math.max(0, steps.length - 1));
    const doneList = q._boatDone || [];
    const step = steps[curIdx];
    const stageBg = (window.__ART__ && window.__ART__.stages && window.__ART__.stages.dragon_boat) || '';
    const currentPet = PET_CATALOG.find((p) => p.id === this.state.equippedPet) || PET_CATALOG[0];
    const petImg = this.getPetArt(currentPet.id);
    const effG = this.getQuestionGrade(q);
    const showSpk = effG === 'k2' || effG === 'g1' || this.sound.isSlowSpeechActive();

    const playerPct = s.answered
      ? 86
      : Math.min(84, 8 + Math.round((doneList.length / Math.max(1, steps.length)) * 76));
    const rivalPct = s.answered
      ? (s.isCorrect ? 58 : 82)
      : Math.min(76, 10 + curIdx * 18 + Math.min(2, q._rivalStep || 0) * 10);

    arena.innerHTML = `
      <div class="nano-stage-card dragon-boat-stage">
        <div class="dragon-boat-viewport" id="dragon-boat-viewport" style="${stageBg ? `background-image:url('${stageBg}')` : ''}">
          <div class="dragon-wave-flow"></div>
          <div class="dragon-race-header">
            <span class="bridge-progress-chip">龍舟奪標進度：第 ${Math.min(doneList.length + (s.answered ? 0 : 1), steps.length)} / ${steps.length} 槳</span>
          </div>
          <div class="dragon-river-lanes">
            <div class="dragon-lane rival-lane">
              <div class="dragon-vessel is-rival" style="left:${rivalPct}%;">
                <span class="vessel-tag">對手龍舟</span>
                <svg viewBox="0 0 84 34" class="vessel-hull-svg" aria-hidden="true">
                  <path d="M6 18 Q42 32 78 14 L70 28 L14 28 Z" fill="#6366f1" stroke="#e0e7ff" stroke-width="2.2"/>
                  <circle cx="72" cy="13" r="6" fill="#a855f7" stroke="#fff" stroke-width="1.8"/>
                </svg>
              </div>
            </div>
            <div class="dragon-lane player-lane">
              <div class="dragon-vessel is-player ${s.answered && s.isCorrect ? 'is-champion' : ''}" id="player-dragon-boat" style="left:${playerPct}%;">
                <img class="vessel-captain-img" src="${petImg}" alt="" />
                <svg viewBox="0 0 96 38" class="vessel-hull-svg" aria-hidden="true">
                  <path d="M6 20 Q48 35 88 14 L78 31 L16 31 Z" fill="#f59e0b" stroke="#fef08a" stroke-width="2.5"/>
                  <path d="M22 23 L74 23" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round"/>
                  <circle cx="84" cy="13" r="7" fill="#ef4444" stroke="#fde047" stroke-width="2.2"/>
                </svg>
              </div>
              <div class="dragon-finish-buoy ${s.answered && s.isCorrect ? 'is-captured' : ''}">
                ${iconTrophyBadge(24)}
                <span>奪標旗</span>
              </div>
            </div>
          </div>
        </div>
        ${q._boatMsg && !s.answered ? `<div class="fill-retry-banner">${escapeHtml(q._boatMsg)}</div>` : ''}
        ${!s.answered && step ? `
          <div class="bridge-clue-box dragon-clue-box">
            <div class="dragon-clue-head">
              <span class="bridge-step-tag">第 ${curIdx + 1} 槳衝刺指令</span>
              <button type="button" id="btn-boat-clue-speak" class="toy-btn sm sun">
                ${iconSpeaker(true, 15)} <span>聽這槳題目</span>
              </button>
            </div>
            <div class="bridge-clue-text">${this.fmtText(step.clue, q)}</div>
          </div>
          <div class="bridge-options-row dragon-paddles-row" id="boat-opts-row"></div>
        ` : `
          <div class="bridge-clue-box is-complete">
            <div class="bridge-clue-text">咚咚鏘！${escapeHtml(currentPet.name)}率領黃金龍舟成功奪下冠軍錦旗！</div>
          </div>
        `}
      </div>
    `;

    if (s.answered || !step) return;
    const stepOpts = (q._boatOptions && q._boatOptions[curIdx]) || step.options || [];
    const clueSpkBtn = document.getElementById('btn-boat-clue-speak');
    if (clueSpkBtn) {
      clueSpkBtn.onclick = () => {
        this.sound.playPop();
        this.sound.speak(`${step.tts || step.clue}。船槳選項有：${stepOpts.join('、')}。`);
      };
    }

    const optsRow = document.getElementById('boat-opts-row');
    stepOpts.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bridge-plank-btn dragon-paddle-btn';
      btn.dataset.optIdx = idx;
      if (q._hintShown && q._hintBoatAns === opt) {
        btn.classList.add('hint-glow-target');
      }
      const isPureZy = /^[\u3105-\u3129ˊˇˋ˙\s]+$/.test(stripDisplayEmojis(opt));
      btn.innerHTML = `
        <span class="bridge-opt-text">${isPureZy ? renderVerticalZhuyin(opt, 'bubble') : this.fmtText(opt, q)}</span>
        ${showSpk ? `<span class="opt-speak-chip" title="聽發音">${iconSpeaker(true, 15)}</span>` : ''}
      `;
      const spk = btn.querySelector('.opt-speak-chip');
      if (spk) {
        spk.onclick = (e) => {
          e.stopPropagation();
          e.preventDefault();
          this.sound.speak(opt);
        };
      }
      btn.onclick = () => {
        if (s.answered || q._boatBusy) return;
        const boatEl = document.getElementById('player-dragon-boat');
        const br = boatEl ? boatEl.getBoundingClientRect() : btn.getBoundingClientRect();
        if (opt === step.answer) {
          q._boatBusy = true;
          q._boatMsg = '';
          this.sound.playDrumPaddle();
          this.fx.waterSplashBurst(br.left + br.width * 0.5, br.top + br.height * 0.7, 24);
          this.fx.shockwave(br.left + br.width * 0.5, br.top + br.height * 0.5, '#38bdf8', 100);
          doneList.push(step);
          const nextSt = steps[curIdx + 1];
          const nextOpts = (q._boatOptions && q._boatOptions[curIdx + 1]) || (nextSt && nextSt.options) || [];
          if (this.state.autoRead) {
            if (nextSt && showSpk) {
              this.sound.speak(`${opt}！划得好！下一槳：${stripDisplayEmojis(nextSt.tts || nextSt.clue)}。選項有：${nextOpts.join('、')}。`);
            } else if (nextSt) {
              this.sound.speak(`${opt}！下一槳：${stripDisplayEmojis(nextSt.clue)}`);
            } else {
              this.sound.speak(`${opt}！衝破終點奪標成功！`);
            }
          }
          if (curIdx + 1 >= steps.length) {
            this.fx.launchFirework(window.innerWidth * 0.5, window.innerHeight * 0.24);
            this.render();
            setTimeout(() => {
              q._boatBusy = false;
              this.handleAnswer((q._boatWrongs || 0) <= 1, steps.map((x) => x.answer).join('→'));
            }, 460);
          } else {
            q._boatStep = curIdx + 1;
            if (q._hintShown && steps[q._boatStep]) {
              q._hintBoatAns = steps[q._boatStep].answer;
            }
            this.render();
            setTimeout(() => { q._boatBusy = false; }, 220);
          }
        } else {
          q._boatWrongs = (q._boatWrongs || 0) + 1;
          q._rivalStep = (q._rivalStep || 0) + 1;
          this.sound.playWrong();
          q._boatMsg = '水花濺歪囉！再聽一次線索，換一支船槳全力衝刺！';
          if (this.state.autoRead) this.sound.speak('換另一支船槳試試看喔！');
          this.render();
        }
      };
      optsRow.appendChild(btn);
    });
  }

  renderSkyLanternMode(arena, q, s) {
    const items = q._lanternItems || [];
    const stageBg = (window.__ART__ && window.__ART__.stages && window.__ART__.stages.sky_lantern) || '';
    const litCount = items.filter((it) => it.lit).length;
    const launched = Boolean(s.answered || q._lanternLaunched);

    arena.innerHTML = `
      <div class="nano-stage-card sky-lantern-stage">
        <div class="sky-lantern-viewport ${launched ? 'is-launched' : ''}" id="sky-lantern-viewport" style="${stageBg ? `background-image:url('${stageBg}')` : ''}">
          <div class="lantern-top-hud">
            <span class="lantern-rule-pill">${this.fmtText(q.ruleBadge || '點亮所有正確的天燈', q)}</span>
            <span class="bridge-progress-chip">已點亮：${litCount} 盞</span>
          </div>
          <div class="sky-lanterns-constellation" id="sky-lanterns-grid"></div>
        </div>
        ${q._lanternMsg && !s.answered ? `<div class="fill-retry-banner">${escapeHtml(q._lanternMsg)}</div>` : ''}
        ${!s.answered ? `
          <div class="lantern-launch-bar">
            <button type="button" id="btn-launch-lanterns" class="toy-btn sun lantern-launch-cta" ${litCount === 0 || q._lanternBusy ? 'disabled' : ''}>
              <span>施放祈願天燈升空！（已點亮 ${litCount} 盞）</span>
            </button>
          </div>
        ` : ''}
      </div>
    `;

    const grid = document.getElementById('sky-lanterns-grid');
    items.forEach((it, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isLit = s.answered ? Boolean(it.correct) : Boolean(it.lit);
      btn.className = `sky-lantern-btn ${isLit ? 'is-lit' : ''} ${launched && isLit ? 'is-rising' : ''}`;
      btn.style.setProperty('--bob-delay', `${(idx * 0.35).toFixed(2)}s`);
      btn.dataset.lanternIdx = idx;
      if (q._hintShown && !s.answered && q._hintLanternUid === it.uid && !it.lit) {
        btn.classList.add('hint-glow-target');
      }
      if (s.answered) {
        if (it.correct) btn.classList.add('correct-pick');
        else if (it.lit) btn.classList.add('wrong-pick');
      }
      btn.innerHTML = `
        <span class="lantern-cap-svg" aria-hidden="true"></span>
        <span class="lantern-body-text">${this.fmtText(it.text, q)}</span>
        <span class="lantern-flame-core" aria-hidden="true"></span>
        <span class="opt-speak-chip" title="聽這盞天燈">${iconSpeaker(true, 15)}</span>
      `;
      const spk = btn.querySelector('.opt-speak-chip');
      if (spk) {
        spk.onclick = (e) => {
          e.stopPropagation();
          e.preventDefault();
          this.sound.speak(it.tts || it.text);
        };
      }
      btn.onclick = () => {
        if (s.answered || q._lanternBusy) return;
        it.lit = !it.lit;
        q._lanternMsg = '';
        const r = btn.getBoundingClientRect();
        if (it.lit) {
          this.sound.playLanternIgnite();
          this.fx.emberRiseBurst(r.left + r.width / 2, r.top + r.height / 2, 18);
          if (this.state.autoRead) this.sound.speak(it.tts || it.text);
        } else {
          this.sound.playTap();
        }
        this.render();
      };
      grid.appendChild(btn);
    });

    const launchBtn = document.getElementById('btn-launch-lanterns');
    if (launchBtn && !s.answered) {
      launchBtn.onclick = () => {
        if (s.answered || q._lanternBusy || litCount === 0) return;
        const allMatch = items.every((it) => Boolean(it.lit) === Boolean(it.correct));
        const vp = document.getElementById('sky-lantern-viewport');
        const vr = vp ? vp.getBoundingClientRect() : launchBtn.getBoundingClientRect();

        if (allMatch) {
          q._lanternBusy = true;
          q._lanternLaunched = true;
          q._lanternMsg = '';
          this.sound.playChest();
          this.fx.emberRiseBurst(vr.left + vr.width * 0.5, vr.top + vr.height * 0.6, 32);
          this.fx.launchFirework(window.innerWidth * 0.32, window.innerHeight * 0.24);
          this.fx.launchFirework(window.innerWidth * 0.68, window.innerHeight * 0.24);
          this.render();
          setTimeout(() => {
            q._lanternBusy = false;
            this.handleAnswer(true, items.filter((x) => x.lit).map((x) => x.text).join('、'));
          }, 520);
        } else if ((q._lanternRetries || 0) < 1) {
          q._lanternRetries = (q._lanternRetries || 0) + 1;
          let keptRight = 0;
          items.forEach((it) => {
            if (it.lit && !it.correct) it.lit = false;
            else if (it.lit && it.correct) keptRight++;
          });
          const totalRight = items.filter((x) => x.correct).length;
          this.sound.playWrong();
          q._lanternMsg = keptRight > 0
            ? `已幫你保留 ${keptRight} 盞點對的天燈！總共有 ${totalRight} 盞正確天燈，找找看還少哪一盞！`
            : `點錯天燈囉！總共有 ${totalRight} 盞符合條件的天燈，聽聽聲音再點亮一次！`;
          if (this.state.autoRead) this.sound.speak(q._lanternMsg);
          this.render();
        } else {
          this.handleAnswer(false, items.filter((x) => x.lit).map((x) => x.text).join('、'));
        }
      };
    }
  }

  renderTreasureCompassMode(arena, q, s) {
    const r1List = q._ring1List || q.ring1 || [];
    const r2List = q._ring2List || q.ring2 || [];
    const r1Idx = Math.max(0, Math.min(r1List.length - 1, q._r1Idx || 0));
    const r2Idx = Math.max(0, Math.min(r2List.length - 1, q._r2Idx || 0));
    const cur1 = s.answered ? q.ans1 : r1List[r1Idx];
    const cur2 = s.answered ? q.ans2 : r2List[r2Idx];
    const stageBg = (window.__ART__ && window.__ART__.stages && window.__ART__.stages.treasure_compass) || '';
    const r1Deg = r1Idx * 120;
    const r2Deg = r2Idx * -120;

    const renderRuneText = (txt) => {
      const clean = stripDisplayEmojis(txt || '');
      return /^[\u3105-\u3129ˊˇˋ˙\s]+$/.test(clean)
        ? renderVerticalZhuyin(clean, 'bubble')
        : this.fmtText(clean, q);
    };

    arena.innerHTML = `
      <div class="nano-stage-card treasure-compass-stage">
        <div class="compass-vault-viewport" id="compass-vault-viewport" style="${stageBg ? `background-image:url('${stageBg}')` : ''}">
          ${q.goalHint ? `<div class="compass-goal-ribbon">${this.fmtText(q.goalHint, q)}</div>` : ''}
          <div class="compass-dial-wrap">
            <div class="compass-outer-ring" style="--ring-rot:${r2Deg}deg;" aria-hidden="true"></div>
            <div class="compass-inner-ring" style="--ring-rot:${r1Deg}deg;" aria-hidden="true"></div>
            <div class="compass-crystal-core ${s.answered && s.isCorrect ? 'is-unlocked' : ''}" id="compass-crystal-core">
              ${s.answered && q.forgedResult ? `
                <div class="compass-forged-banner">${this.fmtText(q.forgedResult, q)}</div>
              ` : `
                <div class="compass-live-combo">
                  <span class="compass-slot-chip is-r1">${renderRuneText(cur1)}</span>
                  <span class="compass-plus-dot">＋</span>
                  <span class="compass-slot-chip is-r2">${renderRuneText(cur2)}</span>
                </div>
              `}
            </div>
          </div>
          ${!s.answered ? `
            <div class="compass-spin-quickbar">
              <button type="button" class="compass-spin-quick-btn is-inner" id="btn-spin-inner" title="點擊旋轉內圈星盤" ${q._lockR1 ? 'disabled' : ''}>↻ 轉動內圈</button>
              <button type="button" class="compass-spin-quick-btn is-outer" id="btn-spin-outer" title="點擊旋轉外圈星盤" ${q._lockR2 ? 'disabled' : ''}>↺ 轉動外圈</button>
            </div>
          ` : ''}
        </div>
        ${q._compassMsg && !s.answered ? `<div class="fill-retry-banner">${escapeHtml(q._compassMsg)}</div>` : ''}
        ${!s.answered ? `
          <div class="compass-controls-panel">
            <div class="compass-ring-selector">
              <span class="compass-ring-label">${this.fmtText(q.ring1Label || '內圈', q)} ${q._lockR1 ? '（已鎖定）' : ''}</span>
              <div class="compass-pills-row" id="compass-r1-row"></div>
            </div>
            <div class="compass-ring-selector">
              <span class="compass-ring-label">${this.fmtText(q.ring2Label || '外圈', q)} ${q._lockR2 ? '（已鎖定）' : ''}</span>
              <div class="compass-pills-row" id="compass-r2-row"></div>
            </div>
            <button type="button" id="btn-unlock-compass" class="toy-btn mint compass-unlock-cta" ${q._compassBusy ? 'disabled' : ''}>
              <span>啟動黃金星盤・開啟寶庫！</span>
            </button>
          </div>
        ` : ''}
      </div>
    `;

    if (s.answered) return;

    const spinOuter = document.getElementById('btn-spin-outer');
    if (spinOuter && !q._lockR2) {
      spinOuter.onclick = () => {
        q._r2Idx = (r2Idx + 1) % Math.max(1, r2List.length);
        this.sound.playCompassClick();
        if (this.state.autoRead) this.sound.speak(r2List[q._r2Idx]);
        this.render();
      };
    }
    const spinInner = document.getElementById('btn-spin-inner');
    if (spinInner && !q._lockR1) {
      spinInner.onclick = () => {
        q._r1Idx = (r1Idx + 1) % Math.max(1, r1List.length);
        this.sound.playCompassClick();
        if (this.state.autoRead) this.sound.speak(r1List[q._r1Idx]);
        this.render();
      };
    }

    const buildRingPills = (rowId, list, activeIdx, locked, hintVal, onPick) => {
      const row = document.getElementById(rowId);
      if (!row) return;
      list.forEach((val, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `compass-rune-pill ${idx === activeIdx ? 'is-selected' : ''} ${locked && idx === activeIdx ? 'is-locked' : ''}`;
        if (q._hintShown && hintVal === val) btn.classList.add('hint-glow-target');
        btn.disabled = Boolean(locked && idx !== activeIdx);
        btn.innerHTML = `
          <span>${renderRuneText(val)}</span>
          <span class="opt-speak-chip" title="聽發音">${iconSpeaker(true, 14)}</span>
        `;
        const spk = btn.querySelector('.opt-speak-chip');
        if (spk) {
          spk.onclick = (e) => {
            e.stopPropagation();
            e.preventDefault();
            this.sound.speak(val);
          };
        }
        btn.onclick = () => {
          if (locked || q._compassBusy) return;
          onPick(idx, val, btn);
        };
        row.appendChild(btn);
      });
    };

    buildRingPills('compass-r1-row', r1List, r1Idx, q._lockR1, q._hintCompassR1, (idx, val, btn) => {
      q._r1Idx = idx;
      q._compassMsg = '';
      const r = btn.getBoundingClientRect();
      this.sound.playCompassClick();
      this.fx.magicDustBurst(r.left + r.width / 2, r.top + r.height / 2, 12);
      if (this.state.autoRead) this.sound.speak(val);
      this.render();
    });

    buildRingPills('compass-r2-row', r2List, r2Idx, q._lockR2, q._hintCompassR2, (idx, val, btn) => {
      q._r2Idx = idx;
      q._compassMsg = '';
      const r = btn.getBoundingClientRect();
      this.sound.playCompassClick();
      this.fx.magicDustBurst(r.left + r.width / 2, r.top + r.height / 2, 12);
      if (this.state.autoRead) this.sound.speak(val);
      this.render();
    });

    const unlockBtn = document.getElementById('btn-unlock-compass');
    if (unlockBtn) {
      unlockBtn.onclick = () => {
        if (s.answered || q._compassBusy) return;
        const core = document.getElementById('compass-crystal-core');
        const cr = core ? core.getBoundingClientRect() : unlockBtn.getBoundingClientRect();
        const ur = unlockBtn.getBoundingClientRect();
        const r1Ok = cur1 === q.ans1;
        const r2Ok = cur2 === q.ans2;

        if (r1Ok && r2Ok) {
          q._compassBusy = true;
          this.sound.playChest();
          this.fx.fireLaserBeam(
            ur.left + ur.width / 2,
            ur.top,
            cr.left + cr.width / 2,
            cr.top + cr.height / 2,
            '#fde047',
            () => {
              this.fx.meteorShower(8);
              this.fx.confettiBurst(cr.left + cr.width / 2, cr.top + cr.height / 2, 42);
              q._compassBusy = false;
              this.handleAnswer(true, `${cur1}＋${cur2}`);
            }
          );
        } else if ((q._compassRetries || 0) < 1) {
          q._compassRetries = (q._compassRetries || 0) + 1;
          if (r1Ok) q._lockR1 = true;
          if (r2Ok) q._lockR2 = true;
          this.sound.playWrong();
          q._compassMsg = r1Ok
            ? '內圈已經對準鎖定囉！再轉動「外圈」換一個試試看！'
            : r2Ok
              ? '外圈已經對準鎖定囉！再轉動「內圈」換一個試試看！'
              : '星盤刻度還沒對準喔！聽聽看內圈與外圈的提示，再調整一次！';
          if (this.state.autoRead) this.sound.speak(q._compassMsg);
          this.render();
        } else {
          this.handleAnswer(false, `${cur1}＋${cur2}`);
        }
      };
    }
  }

  renderMonsterChefMode(arena, q, s) {
    const plates = q._chefPlates || [];
    const wokList = q._chefWok || [];
    const targetCount = Math.max(1, plates.filter((p) => p.correct).length);
    const stageBg = (window.__ART__ && window.__ART__.stages && window.__ART__.stages.monster_chef) || '';

    arena.innerHTML = `
      <div class="nano-stage-card monster-chef-stage">
        <div class="chef-kitchen-viewport" id="chef-kitchen-viewport" style="${stageBg ? `background-image:url('${stageBg}')` : ''}">
          <div class="chef-recipe-banner">
            <span class="lantern-rule-pill">${this.fmtText(q.recipeName || '怪獸星光料理食譜', q)}</span>
            <span class="bridge-progress-chip">已入鍋：${s.answered ? targetCount : wokList.length} / ${targetCount} 樣</span>
          </div>
          <div class="chef-golden-wok ${s.answered && s.isCorrect ? 'is-cooked' : ''}" id="chef-golden-wok">
            ${s.answered && q.dishResult ? `
              <div class="chef-dish-complete">五星上菜：${this.fmtText(q.dishResult, q)}</div>
            ` : wokList.length > 0 ? `
              <div class="chef-wok-chips">
                ${wokList.map((it) => `<span class="chef-wok-chip">${this.fmtText(it.text, q)}</span>`).join('')}
              </div>
            ` : `
              <div class="chef-wok-placeholder">點選下方正確的食材盤，投入黃金料理鍋！</div>
            `}
            <div class="chef-stove-flames" aria-hidden="true"></div>
          </div>
        </div>
        ${q._chefMsg && !s.answered ? `<div class="fill-retry-banner">${escapeHtml(q._chefMsg)}</div>` : ''}
        <div class="chef-plates-grid" id="chef-plates-grid"></div>
      </div>
    `;

    const grid = document.getElementById('chef-plates-grid');
    plates.forEach((it, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isUsed = Boolean(it.inWok || (s.answered && it.correct));
      btn.className = `chef-plate-btn ${isUsed ? 'is-in-wok' : ''} ${it.rejected ? 'is-rejected' : ''}`;
      btn.dataset.plateIdx = idx;
      if (q._hintShown && !s.answered && q._hintChefUid === it.uid && !it.inWok) {
        btn.classList.add('hint-glow-target');
      }
      if (s.answered) {
        if (it.correct) btn.classList.add('correct-pick');
        else if (it.rejected) btn.classList.add('wrong-pick');
      }
      btn.disabled = Boolean(s.answered || it.inWok || it.rejected);
      btn.innerHTML = `
        <span class="chef-plate-rim"></span>
        <span class="chef-plate-label">${this.fmtText(it.text, q)}</span>
        <span class="opt-speak-chip" title="聽這盤食材">${iconSpeaker(true, 15)}</span>
      `;
      const spk = btn.querySelector('.opt-speak-chip');
      if (spk) {
        spk.onclick = (e) => {
          e.stopPropagation();
          e.preventDefault();
          this.sound.speak(it.tts || it.text);
        };
      }
      btn.onclick = () => {
        if (s.answered || q._chefBusy || it.inWok || it.rejected) return;
        const br = btn.getBoundingClientRect();
        const wok = document.getElementById('chef-golden-wok');
        const wr = wok ? wok.getBoundingClientRect() : { left: window.innerWidth * 0.5, top: br.top - 90, width: 0, height: 0 };

        if (it.correct) {
          q._chefBusy = true;
          q._chefMsg = '';
          if (this.state.autoRead) this.sound.speak(it.tts || it.text);
          this.fx.flyItem(
            br.left + br.width / 2,
            br.top + br.height / 2,
            wr.left + wr.width / 2,
            wr.top + wr.height / 2,
            'treat',
            'rgba(251, 146, 60, 0.92)',
            () => {
              it.inWok = true;
              wokList.push(it);
              this.sound.playWokSizzle();
              this.fx.emberRiseBurst(wr.left + wr.width / 2, wr.top + wr.height / 2, 22);
              if (q._hintShown) {
                const nextR = plates.find((p) => p.correct && !p.inWok);
                q._hintChefUid = nextR ? nextR.uid : null;
              }
              if (wokList.length >= targetCount) {
                this.fx.launchFirework(window.innerWidth * 0.5, window.innerHeight * 0.24);
                this.render();
                setTimeout(() => {
                  q._chefBusy = false;
                  this.handleAnswer((q._chefWrongs || 0) <= 1, wokList.map((x) => x.text).join('＋'));
                }, 420);
              } else {
                q._chefBusy = false;
                this.render();
              }
            },
            62,
            'treat'
          );
        } else {
          q._chefWrongs = (q._chefWrongs || 0) + 1;
          it.rejected = true;
          this.sound.playWrong();
          q._chefMsg = `哎呀！「${stripDisplayEmojis(it.text)}」不是這道料理的材料喔，再選別盤試試！`;
          if (this.state.autoRead) this.sound.speak('這盤不是食譜需要的材料喔，再選別盤試試看！');
          if (q._chefWrongs >= 3) {
            this.handleAnswer(false, it.text);
          } else {
            this.render();
          }
        }
      };
      grid.appendChild(btn);
    });
  }

  renderVictory(deck) {
    const s = this.session;
    const canGacha = this.state.coins >= 50;
    const accuracy = Math.round((s.correctCount / Math.max(1, s.questions.length)) * 100);
    const lessonObj = s.lessonId ? this.findAnyLesson(s.lessonId) : null;
    const bankSize = lessonObj ? lessonObj.questions.length : 0;
    const seenCount = lessonObj
      ? Math.min(bankSize, ((this.state.seenQuestionIds && this.state.seenQuestionIds[lessonObj.id]) || []).length)
      : 0;
    const explorePct = bankSize > 0 ? Math.round((seenCount / bankSize) * 100) : 0;
    const remainingNew = Math.max(0, bankSize - seenCount);
    const newlyBadges = s.newlyUnlockedBadges || [];

    deck.innerHTML = `
      <div class="game-cabinet-shell victory-cabinet">
        <div class="victory-center">
          <span class="victory-ribbon-pill">${s.isChallengeMode ? '學霸挑戰完成・1.5 倍金幣' : '闖關挑戰完成'}</span>
          <h2 class="victory-lesson-title">${renderVerticalZhuyin(stripDisplayEmojis(s.title), 'inline')}</h2>
          <div class="victory-stars-showcase">${renderStarsSvg(s.finalStars, 52)}</div>

          <div class="victory-stats-cards">
            <div class="vic-stat-box">
              <span class="vic-stat-label">答對率</span>
              <strong class="vic-stat-val">${s.correctCount} / ${s.questions.length}（${accuracy}%）</strong>
            </div>
            <div class="vic-stat-box">
              <span class="vic-stat-label">最高連擊</span>
              <strong class="vic-stat-val">${s.maxCombo} 連擊</strong>
            </div>
            <div class="vic-stat-box">
              <span class="vic-stat-label">獲得獎勵${s.soloBonus ? (s.hintsUsed === 0 ? `（全靠自己 +${s.soloBonus}）` : `（剩餘錦囊 +${s.soloBonus}）`) : ''}</span>
              <strong class="vic-stat-val">${iconGoldCoin(20)} +${s.earnedCoins} ・ ${iconStarGem(20)} +${s.earnedGems}</strong>
            </div>
          </div>

          ${lessonObj ? `
            <div class="victory-explore-box">
              <div class="victory-explore-head">
                <span>${iconDiceRandom(17)} 本單元隨機題庫探索度</span>
                <span>${seenCount} / ${bankSize} 題（${explorePct}%）</span>
              </div>
              <div class="victory-explore-track">
                <div class="victory-explore-fill" style="width:${explorePct}%"></div>
              </div>
              <div style="font-size:0.82rem;font-weight:800;color:#4338ca;margin-top:6px;">
                ${remainingNew > 0
                  ? `還有 ${remainingNew} 題隱藏驚喜題目等你探索！再玩一次會自動抽出全新順序與新題型喔！`
                  : '太厲害了！本單元大題庫 100% 全數探索完畢，再玩一次仍會隨機變換題序！'}
              </div>
            </div>
          ` : ''}

          ${newlyBadges.length > 0 ? `
            <div class="victory-badges-unlocked">
              <div class="victory-badges-title">${iconTrophyBadge(22)} <span>解鎖全新榮譽勳章！</span></div>
              <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;">
                ${newlyBadges.map((b) => `<span class="sort-caught-chip" style="color:#92400e;border-color:#f59e0b;">${escapeHtml(b.name)}（+${b.reward} 金幣）</span>`).join('')}
              </div>
            </div>
          ` : ''}

          ${s.unlockedSpecialDragon ? `
            <div class="victory-dragon-unlock">
              恭喜以三星滿分擊敗總複習魔王，解鎖傳說神獸【星光狀元龍】！
            </div>
          ` : ''}

          <div class="victory-actions-row">
            ${lessonObj ? `
              <button type="button" id="btn-vic-replay" class="toy-btn coral victory-cta-btn">
                ${iconDiceRandom(20)} <span>再闖一次（抽全新隨機題）</span>
              </button>
            ` : s.isBoss ? `
              <button type="button" id="btn-vic-replay-boss" class="toy-btn coral victory-cta-btn">
                ${iconDiceRandom(20)} <span>再戰魔王（換全新題組）</span>
              </button>
            ` : ''}
            ${canGacha ? `
              <button type="button" id="btn-vic-gacha" class="toy-btn sun victory-cta-btn">
                ${iconGachaGlobe(22)} <span>神獸扭蛋（持有 ${this.state.coins} 金幣）</span>
              </button>
            ` : ''}
            <button type="button" id="btn-vic-hub" class="toy-btn primary victory-cta-btn">
              ${iconBackArrow(18)} <span>返回地圖選下一課</span>
            </button>
          </div>
        </div>
      </div>
    `;
    const repBtn = document.getElementById('btn-vic-replay');
    if (repBtn && lessonObj) repBtn.onclick = () => this.startLesson(lessonObj.id);
    const repBossBtn = document.getElementById('btn-vic-replay-boss');
    if (repBossBtn) repBossBtn.onclick = () => this.startBossBattle();
    const gBtn = document.getElementById('btn-vic-gacha');
    if (gBtn) gBtn.onclick = () => this.openGacha();
    document.getElementById('btn-vic-hub').onclick = () => this.goHub();
  }

  renderGacha(deck) {
    const canSingle = this.state.coins >= 50 && !this.gachaRolling;
    const canTriple = this.state.coins >= 135 && !this.gachaRolling;
    const canTen = this.state.coins >= 420 && !this.gachaRolling;
    const canGemWish = this.state.gems >= 5 && !this.gachaRolling;
    const unlockedCount = this.state.unlockedPets.length;
    const totalCount = PET_CATALOG.length;
    const pct = Math.round((unlockedCount / Math.max(1, totalCount)) * 100);
    const pity = Math.min(10, this.state.gachaPity || 0);
    const pityRemain = Math.max(1, 10 - pity);
    const filter = this.gachaFilter || 'all';
    const batch = Array.isArray(this.gachaLastBatch) && this.gachaLastBatch.length > 0 ? this.gachaLastBatch : null;

    const filteredPets = PET_CATALOG.filter((p) => {
      const unlocked = this.state.unlockedPets.includes(p.id);
      if (filter === 'owned') return unlocked;
      if (filter === 'locked') return !unlocked;
      if (filter === 'high') return (p.tier || 0) >= 4;
      return true;
    });

    deck.innerHTML = `
      <div class="subview-header">
        <div>
          <span class="pedagogy-tag">36 隻皮克斯 3D 守護神獸・十連抽必出傳說・重複升星加成</span>
          <h2 class="subview-title">守護神獸扭蛋殿堂（已收集 ${unlockedCount} / ${totalCount}）</h2>
        </div>
        <div class="subview-actions">
          <button id="btn-gacha-back" class="toy-btn">${iconBackArrow(16)} <span>返回地圖</span></button>
        </div>
      </div>

      <div class="gacha-control-panel">
        <div class="gacha-progress-wrap">
          <div class="gacha-progress-head">
            <span>神獸圖鑑收集進度（36 隻守護神獸＋專屬超必殺技）</span>
            <strong>${unlockedCount} / ${totalCount}（${pct}%）</strong>
          </div>
          <div class="victory-explore-track">
            <div class="victory-explore-fill" style="width:${pct}%;"></div>
          </div>
          <div class="gacha-pity-strip">
            <span class="pity-badge">幸運保底進度：${pity} / 10 抽（再 ${pityRemain} 抽必出傳說 ★★★★ 以上神獸！）</span>
            <span class="pity-sub-tip">重複抽到神獸可升至最高 ★5（每顆星額外提升過關金幣！）</span>
          </div>
        </div>
        <div class="gacha-pull-row">
          <button id="btn-spin-gacha" class="toy-btn coral gacha-pull-btn" ${!canSingle ? 'disabled' : ''}>
            ${iconGachaGlobe(20)} <span>${this.gachaRolling ? '轉動扭蛋中…' : '單抽扭蛋（50 金幣）'}</span>
          </button>
          <button id="btn-spin-triple" class="toy-btn sun gacha-pull-btn" ${!canTriple ? 'disabled' : ''}>
            ${iconTrophyBadge(20)} <span>三連抽必出超稀有+（135 金幣）</span>
          </button>
          <button id="btn-spin-ten" class="toy-btn rainbow gacha-pull-btn" ${!canTen ? 'disabled' : ''}>
            ${iconLightningChallenge(18)} <span>十連抽狂歡必出傳說+（420 金幣）</span>
          </button>
          <button id="btn-spin-gem" class="toy-btn primary gacha-pull-btn" ${!canGemWish ? 'disabled' : ''}>
            ${iconStarGem(18)} <span>星願必中新神獸（5 寶石）</span>
          </button>
        </div>
      </div>

      ${batch ? `
        <div class="gacha-reveal-banner">
          <div class="gacha-reveal-title">
            ${batch.length >= 10
              ? '十連抽星河大爆發！恭喜獲得以下 10 隻守護神獸：'
              : batch.length > 1
                ? '三連抽奇蹟降臨！恭喜獲得以下守護夥伴：'
                : (batch[0].isNew ? '恭喜獲得全新守護夥伴！' : '夥伴升星進化！（回饋 +2 寶石 ＆ +15 金幣）')}
          </div>
          <div class="gacha-reveal-cards ${batch.length >= 10 ? 'is-ten-grid' : ''}">
            ${batch.map((w) => `
              <div class="gacha-reveal-item tier-${w.tier || 1}">
                <img class="pet-3d-avatar" src="${this.getPetArt(w.id)}" alt="${escapeHtml(w.name)}" />
                <div class="gacha-reveal-name">${escapeHtml(w.name)}</div>
                <div class="gacha-reveal-rarity">${escapeHtml(w.rarity)} ${w.isNew ? '・NEW!' : (w.starUp ? `・升至 ★${w.starRank}` : `・★${w.starRank}`)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="gacha-filter-tabs" id="gacha-filter-tabs">
        <button type="button" class="gacha-filter-pill ${filter === 'all' ? 'is-active' : ''}" data-gfilter="all">全部神獸（${totalCount}）</button>
        <button type="button" class="gacha-filter-pill ${filter === 'owned' ? 'is-active' : ''}" data-gfilter="owned">已收集（${unlockedCount}）</button>
        <button type="button" class="gacha-filter-pill ${filter === 'high' ? 'is-active' : ''}" data-gfilter="high">傳說・神話・創世（${PET_CATALOG.filter((p) => (p.tier || 0) >= 4).length}）</button>
        <button type="button" class="gacha-filter-pill ${filter === 'locked' ? 'is-active' : ''}" data-gfilter="locked">未解鎖（${totalCount - unlockedCount}）</button>
      </div>

      <div class="pets-grid" id="pets-grid"></div>
    `;

    document.getElementById('btn-gacha-back').onclick = () => this.goHub();
    const spinBtn = document.getElementById('btn-spin-gacha');
    if (canSingle && spinBtn) spinBtn.onclick = () => this.spinGacha('single');
    const triBtn = document.getElementById('btn-spin-triple');
    if (canTriple && triBtn) triBtn.onclick = () => this.spinGacha('triple');
    const tenBtn = document.getElementById('btn-spin-ten');
    if (canTen && tenBtn) tenBtn.onclick = () => this.spinGacha('ten');
    const gemBtn = document.getElementById('btn-spin-gem');
    if (canGemWish && gemBtn) gemBtn.onclick = () => this.spinGacha('gem_wish');

    document.querySelectorAll('[data-gfilter]').forEach((tabBtn) => {
      tabBtn.onclick = () => {
        this.sound.playTap();
        this.gachaFilter = tabBtn.dataset.gfilter;
        this.render();
      };
    });

    const grid = document.getElementById('pets-grid');
    filteredPets.forEach((p) => {
      const unlocked = this.state.unlockedPets.includes(p.id);
      const equipped = this.state.equippedPet === p.id;
      const starRank = this.getPetStarRank(p.id);
      const card = document.createElement('div');
      card.className = `pet-card tier-${p.tier || 0} ${equipped ? 'equipped' : ''} ${!unlocked ? 'locked' : ''}`;
      card.id = `pet-card-${p.id}`;
      card.innerHTML = `
        ${unlocked ? `<span class="pet-star-rank-badge">★${starRank}</span>` : ''}
        ${unlocked
          ? `<img class="pet-3d-avatar" src="${this.getPetArt(p.id)}" alt="${escapeHtml(p.name)}" />`
          : `<div class="pet-mystery-egg">${getMysteryEggSvg()}</div>`}
        <div class="pet-name">${unlocked ? escapeHtml(p.name) : '神秘守護蛋'}</div>
        <div class="pet-rarity">${escapeHtml(p.rarity)}</div>
        ${unlocked && p.skillName ? `<div class="pet-skill-tag">必殺：${escapeHtml(p.skillName)}</div>` : ''}
        <div class="pet-equip-tag">
          ${equipped ? '目前陪伴中' : unlocked ? '點擊設為夥伴' : '扭蛋解鎖'}
        </div>
        ${unlocked ? `<button type="button" class="pet-cheer-btn" data-pet-cheer="${p.id}">摸摸頭・聽加油</button>` : ''}
      `;
      if (unlocked) {
        card.onclick = () => {
          const r = card.getBoundingClientRect();
          this.fx.confettiBurst(r.left + r.width / 2, r.top + 40, 22);
          this.equipPet(p.id);
        };
        const cheerBtn = card.querySelector('.pet-cheer-btn');
        if (cheerBtn) {
          cheerBtn.onclick = (e) => {
            e.stopPropagation();
            this.petCheerInteract(p.id, card);
          };
        }
      }
      grid.appendChild(card);
    });
  }

  renderReport(deck) {
    const k2Stars = K2_LESSONS.reduce((s, l) => s + (this.state.stars[l.id] || 0), 0);
    const g1Stars = GRADE1_LESSONS.reduce((s, l) => s + (this.state.stars[l.id] || 0), 0);
    const g2Stars = GRADE2_LESSONS.reduce((s, l) => s + (this.state.stars[l.id] || 0), 0);
    const k2MaxStars = K2_LESSONS.length * 3;
    const g1MaxStars = GRADE1_LESSONS.length * 3;
    const g2MaxStars = GRADE2_LESSONS.length * 3;
    const allMistakes = Object.values(this.state.mistakes || {});
    const totalAns = this.state.totalAnswered || 0;
    const totalCor = this.state.totalCorrect || 0;
    const overallAcc = totalAns > 0 ? Math.round((totalCor / totalAns) * 100) : 100;
    const unlockedAch = new Set(this.state.achievements || []);

    const skillDimensions = [
      { key: '注音聲調・聽音辨讀', legacy: ['聽音辨字・注音啟蒙', '拼音合成・聲調練習', '字音聲調・精準辨讀'] },
      { key: '部首結構・造字邏輯', legacy: [] },
      { key: '錯別字偵測・形近辨析', legacy: ['錯別字偵測・視覺校對'] },
      { key: '語法結構・句型填空', legacy: ['語法結構・句型重組'] },
      { key: '詞彙配對・分類記憶', legacy: ['詞彙配對・工作記憶', '圖文連結・生活識字'] },
      { key: '課文素養・閱讀理解', legacy: ['課文統整・是非判斷'] },
    ];

    const skillRowsHtml = skillDimensions.map(({ key, legacy }) => {
      const statsMap = this.state.skillStats || {};
      const allKeys = [key, ...legacy];
      const st = allKeys.reduce((acc, k) => {
        const cur = statsMap[k];
        if (cur) {
          acc.right += cur.right || 0;
          acc.total += cur.total || 0;
        }
        return acc;
      }, { right: 0, total: 0 });
      const pct = st.total > 0 ? Math.round((st.right / st.total) * 100) : 0;
      const statusLabel = st.total === 0 ? '尚未施測' : `${st.right} / ${st.total} 題正確（${pct}%）`;
      return `
        <div class="report-skill-row">
          <div class="report-skill-head">
            <strong>${escapeHtml(key)}</strong>
            <span>${escapeHtml(statusLabel)}</span>
          </div>
          <div class="report-skill-bar">
            <div class="report-skill-fill" style="width:${st.total > 0 ? Math.max(8, pct) : 0}%"></div>
          </div>
        </div>
      `;
    }).join('');

    const achHtml = ACHIEVEMENTS.map((a) => {
      const ok = unlockedAch.has(a.id);
      return `
        <div class="ach-card ${ok ? 'is-unlocked' : ''}">
          <div class="ach-card-name">
            ${iconTrophyBadge(17)} <span>${escapeHtml(a.name)}</span>
          </div>
          <div class="ach-card-desc">${escapeHtml(a.desc)}（${ok ? '已解鎖' : `+${a.reward} 金幣`}）</div>
        </div>
      `;
    }).join('');

    deck.innerHTML = `
      <div class="subview-header">
        <div>
          <span class="pedagogy-tag">家長專區・學習成效分析與冒險榮譽殿堂</span>
          <h2 class="subview-title">國語文核心素養診斷與勳章牆</h2>
        </div>
        <button id="btn-report-back" class="toy-btn primary">${iconBackArrow(16)} <span>返回冒險地圖</span></button>
      </div>

      <div class="report-summary-grid">
        <div class="report-stat-card">
          <span class="report-card-kicker">幼兒中班・注音啟蒙</span>
          <strong class="report-card-big">${k2Stars} / ${k2MaxStars} 星章</strong>
          <div class="report-card-sub"><span>魔王關：</span>${renderStarsSvg(this.state.stars.boss_k2 || 0, 17)}</div>
        </div>
        <div class="report-stat-card">
          <span class="report-card-kicker">國小一年級・南一版</span>
          <strong class="report-card-big">${g1Stars} / ${g1MaxStars} 星章</strong>
          <div class="report-card-sub"><span>魔王關：</span>${renderStarsSvg(this.state.stars.boss_g1 || 0, 17)}</div>
        </div>
        <div class="report-stat-card">
          <span class="report-card-kicker">國小二年級・南一版</span>
          <strong class="report-card-big">${g2Stars} / ${g2MaxStars} 星章</strong>
          <div class="report-card-sub"><span>魔王關：</span>${renderStarsSvg(this.state.stars.boss_g2 || 0, 17)}</div>
        </div>
        <div class="report-stat-card">
          <span class="report-card-kicker">累計作答正確率</span>
          <strong class="report-card-big">${totalAns > 0 ? `${overallAcc}%` : '準備出發'}</strong>
          <div class="report-card-sub">已作答 ${totalAns} 題・最高 ${this.state.bestCombo} 連擊</div>
        </div>
      </div>

      <div class="report-two-col">
        <div class="report-panel">
          <h3 class="report-panel-title">六大語文能力向度分析</h3>
          <div class="report-skills-list">${skillRowsHtml}</div>
        </div>

        <div class="report-panel">
          <h3 class="report-panel-title">待加強錯題庫（${allMistakes.length} 題）</h3>
          ${allMistakes.length === 0
            ? `<p class="report-empty-note">目前所有練習題目皆已掌握，沒有累積錯題！</p>`
            : `
              <ul class="report-mistake-list">
                ${allMistakes.slice(0, 6).map((mq) => `<li>${escapeHtml(stripDisplayEmojis(mq.prompt || ''))}</li>`).join('')}
              </ul>
              <button type="button" id="btn-report-fix-now" class="toy-btn mint" style="margin-top:10px;">立即啟動弱點錯題修練</button>
            `}
        </div>
      </div>

      <div class="report-panel" style="margin-top:14px;">
        <h3 class="report-panel-title">冒險榮譽勳章牆（已解鎖 ${unlockedAch.size} / ${ACHIEVEMENTS.length}）</h3>
        <div class="achievements-grid">${achHtml}</div>
      </div>

      <div class="moe-credit-note">
        注音符號真人發音音源：中華民國教育部《國語注音符號手冊－開放部件》（創用 CC 姓名標示 4.0 國際授權）
      </div>
    `;
    document.getElementById('btn-report-back').onclick = () => this.goHub();
    const fixBtn = document.getElementById('btn-report-fix-now');
    if (fixBtn) {
      fixBtn.onclick = () => {
        const firstM = allMistakes[0];
        if (firstM && firstM.id) {
          const gMatch = firstM.id.match(/^(k2|g1|g2)_/);
          if (gMatch) this.state.grade = gMatch[1];
        }
        this.startMistakeReview();
      };
    }
  }
}

function iconSingleStarMini() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style="vertical-align:-2px;"><path d="M12 2 L14.9 8.6 L22 9.4 L16.7 14.2 L18.2 21.2 L12 17.6 L5.8 21.2 L7.3 14.2 L2 9.4 L9.1 8.6 Z" fill="#fde047" stroke="#b45309" stroke-width="1.5"/></svg>`;
}

window.addEventListener('DOMContentLoaded', () => {
  window.__app = new ChineseAdventureApp();
});
