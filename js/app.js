import {
  isCloudEnabled,
  saveTableMeta,
  saveCloudTransaction,
  deleteCloudTransaction,
  clearCloudTransactions,
  saveCloudHistory,
  deleteCloudHistory,
  subscribeToFamilyTable,
} from "./cloud.js";

(() => {
  'use strict';

  const STORAGE_KEY = 'kang_ledger_v1';

  const DEFAULT_ROSTER = [
    'คุณตา', 'คุณยาย', 'จิ๊บ', 'เอก', 'นิก',
    'ขวัญ', 'ต้น', 'ปาล์ม', 'ลิน', 'คีน'
  ];

  const DEFAULT_AVATARS = {
    'คุณตา': '👑',
    'คุณยาย': '🌺',
    'จิ๊บ': '🌸',
    'เอก': '🎸',
    'นิก': '🎮',
    'ขวัญ': '🍀',
    'ต้น': '🌿',
    'ปาล์ม': '🌴',
    'ลิน': '🦋',
    'คีน': '🚀'
  };

  const LEGACY_AVATAR_UPGRADES = {
    'คุณตา': ['👴', '👑'],
    'คุณยาย': ['👵', '🌺'],
    'ขวัญ': ['✨', '🍀']
  };

  function upgradeLegacyAvatars(avatars) {
    if (!avatars || typeof avatars !== 'object') return false;
    let changed = false;
    for (const [name, [oldIcon, newIcon]] of Object.entries(LEGACY_AVATAR_UPGRADES)) {
      if (avatars[name] === oldIcon) {
        avatars[name] = newIcon;
        changed = true;
      }
    }
    return changed;
  }

  const AVATAR_POOL = [
    '👑', '🌺', '🌸', '🎸', '🎮', '🍀', '🌿', '🌴', '🦋', '🚀',
    '♠️', '♥️', '♦️', '♣️', '🃏', '🦊', '🐼', '🐱', '🐶', '🐰',
    '🦁', '🐯', '🐸', '🐧', '🌻', '🎀', '🔥', '⭐', '🎯', '🎩'
  ];

  const AVATAR_TINTS = [
    '#e6f4f1', '#fef3dc', '#fce7f3', '#e8f0fe', '#f3e8ff',
    '#e6f7ee', '#ffedd5', '#e0f2fe', '#fae8ff', '#ecfccb',
    '#fee2e2', '#e0e7ff'
  ];

  const I18N = {
    th: {
      appTitle: 'แคง',
      playersBtn: 'สมาชิก',
      whosPlaying: 'ใครเล่นวงนี้บ้าง?',
      addGuestShort: '+ เพิ่มคน',
      tapIconHint: 'แตะชื่อเพื่อเลือก · แตะไอคอนเพื่อเปลี่ยนรูป',
      sessionStarted: 'วงวันที่',
      cashPot: 'เงินกองกลาง',
      chipsOnTable: 'ชิปบนโต๊ะ',
      totalDebt: 'ยอดยืมค้าง',
      playersAtTable: 'ผู้เล่นในวง',
      quickBuyIn: 'แจกชิปเริ่มวง',
      resetGame: 'เริ่มวงใหม่',
      noActivePlayers: 'ยังไม่มีผู้เล่นในวง กดปุ่มเลือกผู้เล่นด้านบนเพื่อเริ่มเกม',
      selectPlayers: 'เลือกผู้เล่น',
      transactionLog: 'รายการเคลื่อนไหว',
      allPlayers: 'ทุกคน',
      noTransactions: 'ยังไม่มีรายการซื้อหรือยืมชิปในวงนี้',
      countEndingChips: 'นับชิปที่ส่งคืนตอนจบเกม',
      settleGuide: 'ใส่จำนวนชิปที่แต่ละคนเหลือและส่งคืนกองกลางตอนจบเกม (ถ้าออกก่อนแล้วคืนชิปไปแล้ว ให้ใส่ 0)',
      chipsReturnedLabel: 'ชิปที่ส่งคืน',
      enterReturnedPrompt: '👇 ใส่จำนวนชิปที่แต่ละคนส่งคืนด้านล่าง',
      clearCounts: 'ล้างยอดนับ',
      modeBank: '🏦 เคลียร์กับกองกลาง',
      modeP2P: '🔁 โอนตรงน้อยสุด',
      netProfitLoss: 'สรุปกำไร / ขาดทุนสุทธิ',
      copySummary: 'คัดลอกสรุปส่ง LINE',
      saveAndFinish: 'บันทึกประวัติ & จบวง',
      allTimeStats: 'สถิติรวมของบ้าน',
      exportBackup: 'สำรองข้อมูล',
      pastGames: 'ประวัติวงที่ผ่านมา',
      noHistory: 'ยังไม่มีประวัติวงที่บันทึกไว้',
      navTable: 'วงไพ่',
      navLog: 'ประวัติ',
      navSettle: 'เคลียร์เงิน',
      navHistory: 'สถิติ',
      actionBuy: 'ซื้อชิป',
      actionBorrow: 'ยืมชิป',
      actionReturn: 'คืนชิป',
      actionBuyShort: 'ซื้อ',
      actionBorrowShort: 'ยืม',
      actionReturnShort: 'คืน',
      actionCashout: 'แลกเงินคืน',
      hintBuy: 'จ่ายเงินสดเข้ากอง',
      hintBorrow: 'ลงบัญชีไว้ก่อน',
      hintReturn: 'คืนชิปหักยอดยืม',
      hintCashout: 'คืนชิปรับเงินสดกลับ',
      notePlaceholder: 'โน้ตสั้นๆ (ไม่บังคับ)',
      confirmTx: 'บันทึกรายการ',
      managePlayers: 'เลือกผู้เล่นในวง',
      managePlayersHint: 'แตะเพื่อเลือก/เอาออกจากวงนี้',
      selectAll: 'เลือกทั้งหมด',
      deselectAll: 'ล้างที่เลือก',
      addPlayerPlaceholder: 'เพิ่มชื่อผู้เล่นใหม่...',
      add: 'เพิ่ม',
      done: 'เสร็จสิ้น',
      quickBuyInTitle: 'แจกชิปเริ่มวงพร้อมกัน',
      quickBuyInSub: 'กำหนดยอดชิปเริ่มต้น แล้วเลือกว่าแต่ละคนซื้อสดหรือยืม',
      startingChips: 'จำนวนชิปคนละ',
      applyQuickStart: 'แจกชิปเลย',
      modeSkip: 'ข้าม',
      statBought: 'ซื้อ',
      statBorrowed: 'ยืมค้าง',
      statCredit: 'คืนเกิน',
      statNoActivity: 'ยังไม่มีชิป',
      chipsHeld: 'ชิปที่เบิก',
      payFullDebt: 'คืนครบยอดยืม',
      balancedMsg: '✅ ชิปครบ 100%! พร้อมเคลียร์เงิน',
      unbalancedOver: '⚠️ ชิปเกินมา',
      unbalancedShort: '⚠️ ชิปขาดไป',
      expectedChips: 'ชิปบนโต๊ะ',
      countedChips: 'นับได้',
      noChipsYet: 'ยังไม่มีชิปบนโต๊ะ เริ่มซื้อหรือยืมชิปที่แท็บ "วงไพ่" ก่อน',
      bankPotNow: 'เงินสดในกองกลางตอนนี้',
      payToBank: 'จ่ายเข้ากองกลาง (คืนหนี้)',
      collectFromBank: 'รับเงินสดจากกองกลาง',
      settledEven: 'เจ๊า / ไม่ต้องรับ-จ่ายเพิ่ม',
      noTransfersNeeded: '🎉 เคลียร์ลงตัวแล้ว ไม่มียอดโอน',
      cashPotSource: '🏦 เงินกองกลาง',
      p2pHint: 'ติ๊กถูกเมื่อโอนหรือจ่ายเงินสดเรียบร้อยแล้ว',
      gamesPlayed: 'วง',
      toastSaved: 'บันทึกรายการแล้ว',
      toastDeleted: 'ลบรายการแล้ว',
      toastCopied: 'คัดลอกสรุปแล้ว ส่งเข้า LINE ได้เลย!',
      toastGameFinished: 'บันทึกประวัติวงเรียบร้อย เริ่มวงใหม่แล้ว!',
      toastQuickStart: 'แจกชิปเริ่มวงเรียบร้อย!',
      toastEnterAmount: 'กรุณาใส่จำนวนเงินมากกว่า 0',
      toastPlayerExists: 'มีชื่อนี้อยู่แล้ว',
      toastPlayerAdded: 'เพิ่มผู้เล่นแล้ว',
      toastHasTxCannotRemove: 'ผู้เล่นนี้มีรายการในวงแล้ว เอาออกไม่ได้',
      confirmReset: 'เริ่มวงใหม่และล้างรายการในวงปัจจุบันทั้งหมด (โดยไม่บันทึกประวัติ)?',
      confirmDeleteTx: 'ลบรายการนี้ใช่ไหม?',
      confirmFinishUnbalanced: 'ชิปยังไม่ตรงยอด (ต่างอยู่ {diff}) ต้องการบันทึกและจบวงเลยไหม?',
      confirmFinish: 'บันทึกสรุปวงนี้ลงประวัติและเริ่มวงใหม่?',
      confirmDeleteHistory: 'ลบประวัติวงนี้ใช่ไหม?',
      summaryHeader: '🃏 สรุปวงไพ่แคง',
      summaryPot: 'เงินกองกลาง',
      summaryChips: 'ชิปรวมบนโต๊ะ',
      summaryTransfers: '🔁 รายการเคลียร์เงิน:',
      summaryPnL: '📊 กำไร / ขาดทุนสุทธิ:',
      toastExported: 'ดาวน์โหลดไฟล์สำรองข้อมูลแล้ว',
      noStatsYet: 'เล่นและบันทึกจบวงเพื่อดูสถิติรวมของทุกคน',
      syncLive: '● ออนไลน์',
      syncConnecting: '● กำลังเชื่อมต่อ...',
      syncLocal: '● โหมดเครื่องนี้',
      syncError: '● ซิงก์ไม่ได้'
    },
    en: {
      appTitle: 'Kang',
      playersBtn: 'Players',
      whosPlaying: "Who's Playing?",
      addGuestShort: '+ Add',
      tapIconHint: 'Tap name to toggle · Tap icon to change',
      sessionStarted: 'Session',
      cashPot: 'Cash Pot',
      chipsOnTable: 'Chips on Table',
      totalDebt: 'Total Borrowed',
      playersAtTable: 'Players at Table',
      quickBuyIn: 'Quick Deal',
      resetGame: 'New Game',
      noActivePlayers: 'No active players yet. Tap the players button above to choose who is playing.',
      selectPlayers: 'Select Players',
      transactionLog: 'Transaction Log',
      allPlayers: 'All Players',
      noTransactions: 'No buy-ins or borrows recorded in this game yet.',
      countEndingChips: 'Count Returned Chips',
      settleGuide: 'Enter the chips each player has left and returns to the bank at the end of the game (leave 0 if already returned early).',
      chipsReturnedLabel: 'Chips returned',
      enterReturnedPrompt: '👇 Enter returned chips for each player below',
      clearCounts: 'Clear Counts',
      modeBank: '🏦 Settle with Bank',
      modeP2P: '🔁 Minimal Transfers',
      netProfitLoss: 'Net Profit / Loss',
      copySummary: 'Copy Summary for LINE',
      saveAndFinish: 'Save & Finish Game',
      allTimeStats: 'Family Leaderboard',
      exportBackup: 'Backup JSON',
      pastGames: 'Past Sessions',
      noHistory: 'No saved game sessions yet.',
      navTable: 'Table',
      navLog: 'Log',
      navSettle: 'Settle',
      navHistory: 'Stats',
      actionBuy: 'Buy Chips',
      actionBorrow: 'Borrow',
      actionReturn: 'Return Chips',
      actionBuyShort: 'Buy',
      actionBorrowShort: 'Borrow',
      actionReturnShort: 'Return',
      actionCashout: 'Cash Out',
      hintBuy: 'Pay cash to pot',
      hintBorrow: 'Take on credit',
      hintReturn: 'Reduce chip debt',
      hintCashout: 'Return chips for cash',
      notePlaceholder: 'Short note (optional)',
      confirmTx: 'Record Transaction',
      managePlayers: 'Select Players',
      managePlayersHint: 'Tap to add or remove from this game',
      selectAll: 'Select All',
      deselectAll: 'Clear',
      addPlayerPlaceholder: 'Add new player name...',
      add: 'Add',
      done: 'Done',
      quickBuyInTitle: 'Quick Starting Chips',
      quickBuyInSub: 'Pick starting amount and choose Buy or Borrow for each player',
      startingChips: 'Chips per player',
      applyQuickStart: 'Deal Chips Now',
      modeSkip: 'Skip',
      statBought: 'Bought',
      statBorrowed: 'Owes',
      statCredit: 'Credit',
      statNoActivity: 'No chips yet',
      chipsHeld: 'Chips issued',
      payFullDebt: 'Return full debt',
      balancedMsg: '✅ Chips balanced 100%! Ready to settle',
      unbalancedOver: '⚠️ Chips over by',
      unbalancedShort: '⚠️ Chips short by',
      expectedChips: 'Expected',
      countedChips: 'Counted',
      noChipsYet: 'No chips on the table yet. Record buy-ins or borrows in the Table tab first.',
      bankPotNow: 'Cash currently in Bank Pot',
      payToBank: 'Pay into Bank (Settle Debt)',
      collectFromBank: 'Collect Cash from Bank',
      settledEven: 'Even — nothing to pay or collect',
      noTransfersNeeded: '🎉 All settled! No transfers needed',
      cashPotSource: '🏦 Cash Pot',
      p2pHint: 'Check off each transfer once paid',
      gamesPlayed: 'games',
      toastSaved: 'Transaction recorded',
      toastDeleted: 'Transaction deleted',
      toastCopied: 'Summary copied! Ready to paste in LINE.',
      toastGameFinished: 'Game saved to history! Started a fresh session.',
      toastQuickStart: 'Starting chips dealt!',
      toastEnterAmount: 'Please enter an amount greater than 0',
      toastPlayerExists: 'Player already exists',
      toastPlayerAdded: 'Player added',
      toastHasTxCannotRemove: 'Cannot remove a player who already has transactions in this game',
      confirmReset: 'Start a new game and clear all current transactions without saving?',
      confirmDeleteTx: 'Delete this transaction?',
      confirmFinishUnbalanced: 'Chips are off by {diff}. Save and finish anyway?',
      confirmFinish: 'Save this game to history and start a new session?',
      confirmDeleteHistory: 'Delete this saved session?',
      summaryHeader: '🃏 Kang Game Summary',
      summaryPot: 'Cash Pot',
      summaryChips: 'Total Chips',
      summaryTransfers: '🔁 Settlements:',
      summaryPnL: '📊 Net Profit / Loss:',
      toastExported: 'Backup JSON downloaded',
      noStatsYet: 'Finish and save a game to see all-time family stats',
      syncLive: '● Live Sync',
      syncConnecting: '● Connecting...',
      syncLocal: '● Local Only',
      syncError: '● Sync Error'
    }
  };

  // --- State ---
  function createFreshSession(activePlayers) {
    return {
      id: 'sess_' + Date.now(),
      startedAt: new Date().toISOString(),
      activePlayers: [...activePlayers],
      transactions: [],
      endingChips: {},
      checkedTransfers: {}
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.session && Array.isArray(parsed.roster)) {
          parsed.session.checkedTransfers = parsed.session.checkedTransfers || {};
          parsed.session.endingChips = parsed.session.endingChips || {};
          parsed.avatars = parsed.avatars || { ...DEFAULT_AVATARS };
          upgradeLegacyAvatars(parsed.avatars);
          parsed.history = Array.isArray(parsed.history) ? parsed.history : [];
          parsed.lang = parsed.lang === 'en' ? 'en' : 'th';
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load state:', e);
    }
    return {
      lang: 'th',
      roster: [...DEFAULT_ROSTER],
      avatars: { ...DEFAULT_AVATARS },
      session: createFreshSession(DEFAULT_ROSTER),
      history: []
    };
  }

  let state = loadState();
  let currentView = 'table';
  let currentSettleMode = 'p2p';
  let logFilter = 'ALL';
  let activeTxPlayer = null;
  let activeTxType = 'buy';
  let quickStartModes = {};
  let toastTimer = null;
  let artEpoch = Math.floor(Math.random() * 100000);
  let syncStatus = isCloudEnabled() ? 'connecting' : 'local';
  let cloudAllTransactions = [];
  let metaSyncTimer = null;

  function setSyncBadge(status) {
    syncStatus = status;
    const el = document.getElementById('syncBadge');
    if (!el) return;
    el.className = 'sync-badge ' + (status === 'live' ? 'live' : status === 'error' ? 'error' : 'local');
    const key = status === 'live'
      ? 'syncLive'
      : status === 'connecting'
        ? 'syncConnecting'
        : status === 'error'
          ? 'syncError'
          : 'syncLocal';
    el.textContent = t(key);
  }

  function pushTableMeta(immediate = false) {
    if (!isCloudEnabled()) return;
    const doSave = () => {
      saveTableMeta({
        roster: state.roster,
        avatars: state.avatars || {},
        sessionId: state.session.id,
        startedAt: state.session.startedAt,
        activePlayers: state.session.activePlayers,
        endingChips: state.session.endingChips || {},
        checkedTransfers: state.session.checkedTransfers || {},
      }).catch((err) => {
        console.warn('Cloud meta save failed:', err);
        setSyncBadge('error');
      });
    };
    clearTimeout(metaSyncTimer);
    if (immediate) doSave();
    else metaSyncTimer = setTimeout(doSave, 300);
  }

  function initCloudSync() {
    if (!isCloudEnabled()) {
      setSyncBadge('local');
      return;
    }
    setSyncBadge('connecting');
    subscribeToFamilyTable({
      onMeta(data) {
        setSyncBadge('live');
        if (!data) {
          // Initialize shared family table on first cloud visit
          pushTableMeta(true);
          return;
        }
        if (Array.isArray(data.roster) && data.roster.length > 0) {
          state.roster = data.roster;
        }
        if (data.avatars && typeof data.avatars === 'object') {
          state.avatars = { ...DEFAULT_AVATARS, ...data.avatars };
          if (upgradeLegacyAvatars(state.avatars)) {
            pushTableMeta(true);
          }
        }
        state.session.id = data.sessionId || state.session.id;
        state.session.startedAt = data.startedAt || state.session.startedAt;
        state.session.activePlayers = Array.isArray(data.activePlayers)
          ? data.activePlayers
          : [...state.roster];
        state.session.endingChips = data.endingChips || {};
        state.session.checkedTransfers = data.checkedTransfers || {};
        // Re-filter cached cloud transactions for current sessionId
        state.session.transactions = cloudAllTransactions.filter(
          (tx) => !tx.sessionId || tx.sessionId === state.session.id
        );
        saveState();
        renderAll();
      },
      onTransactions(list) {
        setSyncBadge('live');
        cloudAllTransactions = list;
        state.session.transactions = list.filter(
          (tx) => !tx.sessionId || tx.sessionId === state.session.id
        );
        saveState();
        renderAll();
      },
      onHistory(list) {
        setSyncBadge('live');
        state.history = list;
        saveState();
        renderAll();
      },
      onError(err) {
        console.warn('Cloud sync error:', err);
        setSyncBadge('error');
      },
    }).catch((err) => {
      console.warn('Cloud init error:', err);
      setSyncBadge('error');
    });
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Failed to save state:', e);
    }
  }

  // --- Helpers ---
  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.th[key] || key;
  }

  function fmt(num) {
    const n = Math.round(Number(num) || 0);
    return '฿' + Math.abs(n).toLocaleString('en-US');
  }

  function fmtSigned(num) {
    const n = Math.round(Number(num) || 0);
    if (n > 0) return '+' + fmt(n);
    if (n < 0) return '-' + fmt(n);
    return '฿0';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const CARD_THEMES = [
    { bg: 'linear-gradient(145deg, #ecf8f3 0%, #ddf2e9 100%)', border: '#bde2d3', ink: '#0f766e', art: 'spade' },
    { bg: 'linear-gradient(145deg, #fef7e6 0%, #fcedcb 100%)', border: '#f2d497', ink: '#b45309', art: 'chip' },
    { bg: 'linear-gradient(145deg, #fdf0f5 0%, #fae0ea 100%)', border: '#f1c1d5', ink: '#be185d', art: 'heart' },
    { bg: 'linear-gradient(145deg, #eef6ff 0%, #dfeeff 100%)', border: '#bdd9fa', ink: '#1d4ed8', art: 'diamond' },
    { bg: 'linear-gradient(145deg, #f5f1ff 0%, #eae1ff 100%)', border: '#d2c1fa', ink: '#6d28d9', art: 'club' },
    { bg: 'linear-gradient(145deg, #eef8f1 0%, #dff2e4 100%)', border: '#bce0c6', ink: '#047857', art: 'cards' },
    { bg: 'linear-gradient(145deg, #fff3eb 0%, #ffe5d5 100%)', border: '#f8c8ac', ink: '#c2410c', art: 'chip' },
    { bg: 'linear-gradient(145deg, #ebf9fc 0%, #dbf2f7 100%)', border: '#b6e0ea', ink: '#0369a1', art: 'spade' },
    { bg: 'linear-gradient(145deg, #fbf1fc 0%, #f3e0f7 100%)', border: '#e3c0ea', ink: '#9333ea', art: 'heart' },
    { bg: 'linear-gradient(145deg, #f4fae8 0%, #e8f4d2 100%)', border: '#cce0a6', ink: '#3f6212', art: 'diamond' },
    { bg: 'linear-gradient(145deg, #fef2f2 0%, #fee2e2 100%)', border: '#f8c2c2', ink: '#b91c1c', art: 'club' },
    { bg: 'linear-gradient(145deg, #eef2ff 0%, #e0e7ff 100%)', border: '#c4d0fb', ink: '#4338ca', art: 'cards' }
  ];

  // Seeded PRNG (mulberry32) for deterministic-per-seed mathematical line art
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function computeMathPaths(playerName, extraSalt, tSec) {
    const seed = hashSeed(`${playerName}:${artEpoch}:${extraSalt}`);
    const rand = mulberry32(seed);
    const W = 200;
    const H = 120;
    const cx = W * (0.42 + rand() * 0.16);
    const cy = H * (0.42 + rand() * 0.16);
    const family = Math.floor(rand() * 6);
    const dir = rand() > 0.5 ? 1 : -1;
    const t = tSec * dir;
    const paths = [];

    if (family === 0) {
      // 1. Time-evolving Hypotrochoid / Spirograph
      const R = 74 + rand() * 24;
      const ratios = [[5, 3], [7, 3], [7, 4], [8, 3], [9, 4], [5, 2], [7, 2]];
      const [p, q] = ratios[Math.floor(rand() * ratios.length)];
      const r = (R * q) / p;
      const dBase = r * (0.85 + rand() * 0.65);
      const d = dBase + r * 0.14 * Math.sin(t * 0.22);
      const rot = rand() * Math.PI * 2 + t * 0.09;
      const steps = 150;
      const maxT = Math.PI * 2 * q;
      let dStr = '';
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * maxT;
        const x0 = ((R - r) * Math.cos(u) + d * Math.cos(((R - r) / r) * u)) * 1.35;
        const y0 = (R - r) * Math.sin(u) - d * Math.sin(((R - r) / r) * u);
        const x = cx + x0 * Math.cos(rot) - y0 * Math.sin(rot);
        const y = cy + x0 * Math.sin(rot) + y0 * Math.cos(rot);
        dStr += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
      }
      paths.push({ d: dStr, w: '1.35', op: '1' });
    } else if (family === 1) {
      // 2. Time-evolving Lissajous Harmonic Knot (slow 3D phase drift)
      const pairs = [[3, 2], [4, 3], [5, 4], [5, 3], [3, 4], [2, 5]];
      const [a, b] = pairs[Math.floor(rand() * pairs.length)];
      const delta = (0.2 + rand() * 0.8) * Math.PI + t * 0.16;
      const rx = 96 + rand() * 18;
      const ry = 56 + rand() * 14;
      const steps = 140;
      let dStr = '';
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * Math.PI * 2;
        const x = cx + rx * Math.sin(a * u + delta);
        const y = cy + ry * Math.sin(b * u + t * 0.05);
        dStr += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
      }
      paths.push({ d: dStr + 'Z', w: '1.35', op: '1' });
    } else if (family === 2) {
      // 3. Time-evolving Flowing Harmonic Wave Interference Ribbons
      const lines = 7 + Math.floor(rand() * 3);
      const freq1 = 0.022 + rand() * 0.022;
      const freq2 = 0.035 + rand() * 0.03;
      const amp1 = 14 + rand() * 14;
      const amp2 = 6 + rand() * 9;
      const phase0 = rand() * Math.PI * 2 + t * 0.28;
      const tilt = (rand() - 0.5) * 0.35;
      const stepPhase = 0.28 + rand() * 0.14;
      for (let k = 0; k < lines; k++) {
        const yBase = -6 + (k / (lines - 1)) * (H + 12);
        const ph = phase0 + k * stepPhase;
        let dStr = '';
        for (let x = -10; x <= W + 10; x += 10) {
          const y = yBase + tilt * (x - W / 2) + amp1 * Math.sin(freq1 * x + ph) + amp2 * Math.cos(freq2 * x - ph * 0.7);
          dStr += (x === -10 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
        }
        paths.push({
          d: dStr,
          w: (1.0 + (k % 2) * 0.35).toFixed(2),
          op: (0.55 + (k / lines) * 0.45).toFixed(2)
        });
      }
    } else if (family === 3) {
      // 4. Time-evolving Polar Modulated Topographic Contours
      const rings = 7 + Math.floor(rand() * 2);
      const m = 2 + Math.floor(rand() * 4);
      const n = m + 1 + Math.floor(rand() * 3);
      const phi = rand() * Math.PI * 2 + t * 0.18;
      const a = 7 + rand() * 8;
      const b = 4 + rand() * 6;
      for (let k = 1; k <= rings; k++) {
        const baseR = 14 + k * 14 + Math.sin(t * 0.25 + k * 0.5) * 2.5;
        let dStr = '';
        const steps = 64;
        for (let i = 0; i <= steps; i++) {
          const th = (i / steps) * Math.PI * 2;
          const r = baseR + a * Math.sin(m * th + phi + k * 0.25) + b * Math.cos(n * th - phi * 0.8);
          const x = cx + r * 1.32 * Math.cos(th);
          const y = cy + r * Math.sin(th);
          dStr += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
        }
        paths.push({
          d: dStr + 'Z',
          w: '1.2',
          op: (0.95 - k * 0.06).toFixed(2)
        });
      }
    } else if (family === 4) {
      // 5. Time-evolving Maurer Rose (Geometric Straight-Line Web)
      const n = 2 + Math.floor(rand() * 6);
      const degs = [29, 39, 47, 53, 61, 71, 83, 97];
      const dStep = degs[Math.floor(rand() * degs.length)] + Math.sin(t * 0.08) * 1.4;
      const rx = 104 + rand() * 18;
      const ry = 66 + rand() * 14;
      const rot = rand() * Math.PI * 2 + t * 0.07;
      let dStr = '';
      const pts = 72;
      for (let i = 0; i <= pts; i++) {
        const k = (i * dStep * Math.PI) / 180;
        const r = Math.sin(n * k);
        const x = cx + rx * r * Math.cos(k + rot);
        const y = cy + ry * r * Math.sin(k + rot);
        dStr += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
      }
      paths.push({ d: dStr, w: '1.15', op: '1' });
    } else {
      // 6. Time-evolving Rhodonea (Rose Curve)
      const pairs = [[3, 2], [4, 3], [5, 2], [5, 3], [7, 3], [5, 4]];
      const [n, d] = pairs[Math.floor(rand() * pairs.length)];
      const rx = (104 + rand() * 18) * (1 + 0.06 * Math.sin(t * 0.2));
      const ry = (66 + rand() * 14) * (1 + 0.06 * Math.cos(t * 0.2));
      const rot = rand() * Math.PI * 2 + t * 0.08;
      const maxT = Math.PI * 2 * d;
      const steps = 150;
      let dStr = '';
      for (let i = 0; i <= steps; i++) {
        const th = (i / steps) * maxT;
        const r = Math.cos((n / d) * th + t * 0.04);
        const x = cx + rx * r * Math.cos(th + rot);
        const y = cy + ry * r * Math.sin(th + rot);
        dStr += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
      }
      paths.push({ d: dStr, w: '1.3', op: '1' });
    }

    return { W, H, paths };
  }

  let artTimeSec = 0;

  function generateMathLineArt(playerName, color, extraSalt = 0, extraClass = '') {
    const { W, H, paths } = computeMathPaths(playerName, extraSalt, artTimeSec);
    const pathHtml = paths
      .map(p => `<path d="${p.d}" stroke-width="${p.w}" stroke-opacity="${p.op}"/>`)
      .join('');
    const cls = extraClass ? `card-bg-art ${extraClass}` : 'card-bg-art';
    return `<svg class="${cls}" data-art-key="${escapeHtml(playerName)}" data-art-color="${escapeHtml(color)}" data-art-salt="${extraSalt}" data-art-class="${escapeHtml(extraClass)}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pathHtml}</svg>`;
  }

  function startLineArtAnimation() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    let lastFrame = 0;
    const FRAME_MS = 50; // ~20fps for silky slow motion with minimal battery usage
    const startTs = performance.now();

    function tick(now) {
      requestAnimationFrame(tick);
      if (document.hidden || now - lastFrame < FRAME_MS) return;
      lastFrame = now;
      artTimeSec = (now - startTs) / 1000;

      const svgs = document.querySelectorAll('.card-bg-art[data-art-key]');
      for (let i = 0; i < svgs.length; i++) {
        const svg = svgs[i];
        if (!svg.offsetParent && svg.parentElement?.id !== 'headerBgArt') continue;
        const key = svg.dataset.artKey;
        const salt = Number(svg.dataset.artSalt) || 0;
        const { paths } = computeMathPaths(key, salt, artTimeSec);
        const domPaths = svg.children;
        for (let j = 0; j < paths.length && j < domPaths.length; j++) {
          domPaths[j].setAttribute('d', paths[j].d);
        }
      }
    }

    requestAnimationFrame(tick);
  }

  function getCardTheme(name) {
    const idx = state.roster.indexOf(name);
    if (idx >= 0) return CARD_THEMES[idx % CARD_THEMES.length];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
    return CARD_THEMES[Math.abs(hash) % CARD_THEMES.length];
  }

  function getAvatarColor(name) {
    const idx = state.roster.indexOf(name);
    if (idx >= 0) return AVATAR_TINTS[idx % AVATAR_TINTS.length];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
    return AVATAR_TINTS[Math.abs(hash) % AVATAR_TINTS.length];
  }

  function getAvatarIcon(name) {
    if (state.avatars && state.avatars[name]) return state.avatars[name];
    if (DEFAULT_AVATARS[name]) return DEFAULT_AVATARS[name];
    const idx = state.roster.indexOf(name);
    if (idx >= 0) return AVATAR_POOL[idx % AVATAR_POOL.length];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
    return AVATAR_POOL[Math.abs(hash) % AVATAR_POOL.length];
  }

  function cycleAvatarIcon(name) {
    const current = getAvatarIcon(name);
    const idx = AVATAR_POOL.indexOf(current);
    const next = AVATAR_POOL[(idx + 1) % AVATAR_POOL.length];
    state.avatars = state.avatars || {};
    state.avatars[name] = next;
    saveState();
    pushTableMeta(true);
  }

  function formatTime(iso) {
    const d = new Date(iso);
    return d.toLocaleTimeString(state.lang === 'th' ? 'th-TH' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString(state.lang === 'th' ? 'th-TH' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  // --- Core Ledger Math ---
  function getSessionPlayers() {
    // Active players plus any player who already has transactions in this session
    const set = new Set(state.session.activePlayers);
    for (const tx of state.session.transactions) {
      set.add(tx.player);
    }
    return Array.from(set);
  }

  function computeLedger() {
    const players = getSessionPlayers();
    const map = {};
    for (const name of players) {
      map[name] = {
        name,
        buy: 0,
        borrow: 0,
        returnChips: 0,
        cashout: 0,
        netChipsIssued: 0,
        netCashPaid: 0,
        debt: 0,
        endChips: Number(state.session.endingChips[name]) || 0,
        profit: 0,
        bankSettlement: 0
      };
    }

    for (const tx of state.session.transactions) {
      const p = map[tx.player];
      if (!p) continue;
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'buy') p.buy += amt;
      else if (tx.type === 'borrow') p.borrow += amt;
      else if (tx.type === 'return') p.returnChips += amt;
      else if (tx.type === 'cashout') p.cashout += amt;
    }

    let totalCashPot = 0;
    let totalChipsOnTable = 0;
    let totalDebt = 0;
    let totalCountedChips = 0;

    for (const name of players) {
      const p = map[name];
      p.netChipsIssued = p.buy + p.borrow - p.returnChips - p.cashout;
      p.netCashPaid = p.buy - p.cashout;
      p.debt = p.borrow - p.returnChips; // >0 owes chips to bank, <0 returned extra chips
      p.profit = p.endChips - p.netChipsIssued;
      // Positive => Bank pays player; Negative => Player pays bank
      p.bankSettlement = p.endChips - p.debt;

      totalCashPot += p.netCashPaid;
      totalChipsOnTable += p.netChipsIssued;
      if (p.debt > 0) totalDebt += p.debt;
      totalCountedChips += p.endChips;
    }

    const discrepancy = totalCountedChips - totalChipsOnTable;

    return {
      players,
      byPlayer: map,
      totalCashPot,
      totalChipsOnTable,
      totalDebt,
      totalCountedChips,
      discrepancy
    };
  }

  function computeMinimalTransfers(ledger) {
    // Sources (money going out): Cash Pot (if > 0) + players with bankSettlement < 0
    // Targets (money coming in): Cash Pot (if < 0) + players with bankSettlement > 0
    const sources = [];
    const targets = [];

    if (ledger.totalCashPot > 0) {
      sources.push({ id: '__POT__', name: t('cashPotSource'), amount: ledger.totalCashPot, isPot: true });
    } else if (ledger.totalCashPot < 0) {
      targets.push({ id: '__POT__', name: t('cashPotSource'), amount: -ledger.totalCashPot, isPot: true });
    }

    for (const name of ledger.players) {
      const s = ledger.byPlayer[name].bankSettlement;
      if (s < 0) {
        sources.push({ id: name, name, amount: -s, isPot: false });
      } else if (s > 0) {
        targets.push({ id: name, name, amount: s, isPot: false });
      }
    }

    const transfers = [];

    // Pass 1: exact matches first (reduces total transfers)
    for (let i = 0; i < sources.length; i++) {
      if (sources[i].amount <= 0) continue;
      for (let j = 0; j < targets.length; j++) {
        if (targets[j].amount <= 0) continue;
        if (sources[i].amount === targets[j].amount) {
          transfers.push({
            from: sources[i].id,
            fromName: sources[i].name,
            fromIsPot: sources[i].isPot,
            to: targets[j].id,
            toName: targets[j].name,
            toIsPot: targets[j].isPot,
            amount: sources[i].amount
          });
          sources[i].amount = 0;
          targets[j].amount = 0;
          break;
        }
      }
    }

    // Pass 2: greedy largest-to-largest
    while (true) {
      sources.sort((a, b) => b.amount - a.amount);
      targets.sort((a, b) => b.amount - a.amount);
      const s = sources[0];
      const tgt = targets[0];
      if (!s || !tgt || s.amount <= 0 || tgt.amount <= 0) break;

      const amt = Math.min(s.amount, tgt.amount);
      transfers.push({
        from: s.id,
        fromName: s.name,
        fromIsPot: s.isPot,
        to: tgt.id,
        toName: tgt.name,
        toIsPot: tgt.isPot,
        amount: amt
      });
      s.amount -= amt;
      tgt.amount -= amt;
    }

    return transfers;
  }

  // --- Rendering ---
  function applyI18n() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    document.getElementById('btnLang').textContent = state.lang === 'th' ? 'EN' : 'TH';
    setSyncBadge(syncStatus);
  }

  function renderAll() {
    const shell = document.querySelector('.app-shell');
    if (shell) shell.classList.toggle('table-mode', currentView === 'table');
    applyI18n();
    const ledger = computeLedger();
    renderHeader(ledger);
    renderTableView(ledger);
    renderLogView();
    renderSettleView(ledger);
    renderHistoryView();
  }

  function renderHeader(ledger) {
    const headerArt = document.getElementById('headerBgArt');
    if (headerArt && !headerArt.firstElementChild) {
      headerArt.innerHTML = generateMathLineArt('__HEADER__', '#f8d46c', 1);
    }
    document.getElementById('sessionLabel').textContent =
      `${t('sessionStarted')} ${formatDate(state.session.startedAt)}`;
    document.getElementById('activePlayerCount').textContent = ledger.players.length;
    document.getElementById('sumCashPot').textContent = fmt(ledger.totalCashPot);
    document.getElementById('sumChipsOnTable').textContent = fmt(ledger.totalChipsOnTable);
    document.getElementById('sumTotalDebt').textContent = fmt(ledger.totalDebt);

    const badge = document.getElementById('logBadge');
    const txCount = state.session.transactions.length;
    if (txCount > 0) {
      badge.textContent = txCount > 99 ? '99+' : txCount;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  function renderTableView(ledger) {
    const grid = document.getElementById('playerGrid');
    const empty = document.getElementById('emptyTableState');

    if (ledger.players.length === 0) {
      grid.innerHTML = '';
      grid.classList.remove('few-players');
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');
    grid.classList.toggle('few-players', ledger.players.length <= 6);

    grid.innerHTML = ledger.players.map(name => {
      const p = ledger.byPlayer[name];
      const parts = [];
      if (p.netCashPaid > 0) {
        parts.push(`<span class="tag-buy">${t('statBought')} ${fmt(p.netCashPaid)}</span>`);
      }
      if (p.debt > 0) {
        parts.push(`<span class="tag-borrow">${t('statBorrowed')} ${fmt(p.debt)}</span>`);
      } else if (p.debt < 0) {
        parts.push(`<span class="tag-credit">${t('statCredit')} ${fmt(-p.debt)}</span>`);
      }
      const subHtml = parts.length > 0 ? parts.join(' · ') : t('statNoActivity');

      const theme = getCardTheme(name);
      return `
        <div class="player-card" style="background:${theme.bg};border-color:${theme.border};" data-open-tx="${escapeHtml(name)}" data-default-type="buy">
          ${generateMathLineArt(name, theme.ink, p.netChipsIssued + state.session.transactions.length)}
          <div class="player-card-head">
            <div class="avatar" style="background:${getAvatarColor(name)}">${escapeHtml(getAvatarIcon(name))}</div>
            <div class="player-head-text">
              <div class="player-name-row" style="justify-content:space-between;">
                <div class="player-name">${escapeHtml(name)}</div>
                <div class="player-chips-val">${fmt(p.netChipsIssued)}</div>
              </div>
              <div class="player-sub-line">${subHtml}</div>
            </div>
          </div>
          <div class="player-quick-actions">
            <button class="qa-btn buy" type="button" data-open-tx="${escapeHtml(name)}" data-default-type="buy">${t('actionBuyShort')}</button>
            <button class="qa-btn borrow" type="button" data-open-tx="${escapeHtml(name)}" data-default-type="borrow">${t('actionBorrowShort')}</button>
            <button class="qa-btn return" type="button" data-open-tx="${escapeHtml(name)}" data-default-type="return">${t('actionReturnShort')}</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderLogView() {
    const filterEl = document.getElementById('logFilterPlayer');
    const players = getSessionPlayers();
    const prevVal = logFilter;
    filterEl.innerHTML = `<option value="ALL">${t('allPlayers')}</option>` +
      players.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
    if (prevVal === 'ALL' || players.includes(prevVal)) {
      filterEl.value = prevVal;
    } else {
      logFilter = 'ALL';
      filterEl.value = 'ALL';
    }

    const listEl = document.getElementById('logList');
    const emptyEl = document.getElementById('emptyLogState');
    const txs = [...state.session.transactions]
      .reverse()
      .filter(tx => logFilter === 'ALL' || tx.player === logFilter);

    if (txs.length === 0) {
      listEl.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }
    emptyEl.classList.add('hidden');

    const metaByType = {
      buy: { icon: '💵', label: t('actionBuy'), sign: '+' },
      borrow: { icon: '🤝', label: t('actionBorrow'), sign: '+' },
      return: { icon: '↩️', label: t('actionReturn'), sign: '-' },
      cashout: { icon: '💸', label: t('actionCashout'), sign: '-' }
    };

    listEl.innerHTML = txs.map(tx => {
      const m = metaByType[tx.type] || metaByType.buy;
      const theme = getCardTheme(tx.player);
      const noteHtml = tx.note ? ` · ${escapeHtml(tx.note)}` : '';
      return `
        <div class="log-item has-math-art">
          ${generateMathLineArt(tx.player, theme.ink, tx.amount, 'subtle')}
          <div class="log-left">
            <div class="log-type-badge ${tx.type}">${m.icon}</div>
            <div style="min-width:0;">
              <div class="log-title">${escapeHtml(tx.player)} · ${m.label}</div>
              <div class="log-meta">${formatTime(tx.time)}${noteHtml}</div>
            </div>
          </div>
          <div class="log-right">
            <span class="log-amount ${tx.type}">${m.sign}${fmt(tx.amount)}</span>
            <button class="log-delete" type="button" data-delete-tx="${tx.id}" title="Delete">🗑</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderSettleView(ledger) {
    const banner = document.getElementById('balanceBanner');
    const inputsEl = document.getElementById('settleInputs');
    const resultsEl = document.getElementById('settlementResults');

    if (ledger.totalChipsOnTable === 0 && state.session.transactions.length === 0) {
      banner.className = 'balance-banner neutral';
      banner.innerHTML = `<span>${t('noChipsYet')}</span>`;
      inputsEl.innerHTML = '';
      resultsEl.classList.add('hidden');
      return;
    }

    resultsEl.classList.remove('hidden');

    if (ledger.discrepancy === 0) {
      banner.className = 'balance-banner balanced has-math-art';
      banner.innerHTML = `
        ${generateMathLineArt('__BALANCED__', '#0f8a5f', ledger.totalChipsOnTable, 'subtle')}
        <span>${t('balancedMsg')}</span>
        <span>${fmt(ledger.totalCountedChips)} / ${fmt(ledger.totalChipsOnTable)}</span>
      `;
    } else if (ledger.totalCountedChips === 0 && ledger.totalChipsOnTable > 0) {
      banner.className = 'balance-banner neutral has-math-art';
      banner.innerHTML = `
        ${generateMathLineArt('__PROMPT__', '#0f766e', ledger.totalChipsOnTable, 'subtle')}
        <span>${t('enterReturnedPrompt')}</span>
        <span>${fmt(0)} / ${fmt(ledger.totalChipsOnTable)}</span>
      `;
    } else {
      banner.className = 'balance-banner unbalanced has-math-art';
      const label = ledger.discrepancy > 0
        ? `${t('unbalancedOver')} ${fmt(ledger.discrepancy)}`
        : `${t('unbalancedShort')} ${fmt(-ledger.discrepancy)}`;
      banner.innerHTML = `
        ${generateMathLineArt('__WARN__', '#b45309', Math.abs(ledger.discrepancy), 'subtle')}
        <span>${label}</span>
        <span>${t('countedChips')} ${fmt(ledger.totalCountedChips)} / ${t('expectedChips')} ${fmt(ledger.totalChipsOnTable)}</span>
      `;
    }

    // Only re-render inputs if structure changed or not currently focused inside
    const activeEl = document.activeElement;
    const focusedPlayer = activeEl && activeEl.dataset ? activeEl.dataset.settleInput : null;

    if (!focusedPlayer) {
      inputsEl.innerHTML = ledger.players.map(name => {
        const p = ledger.byPlayer[name];
        const theme = getCardTheme(name);
        const val = state.session.endingChips[name] !== undefined && state.session.endingChips[name] !== ''
          ? state.session.endingChips[name]
          : '';
        return `
          <div class="settle-input-row has-math-art" style="background:${theme.bg};border-color:${theme.border};">
            ${generateMathLineArt(name, theme.ink, p.endChips + 7, 'subtle')}
            <div class="settle-row-top">
              <div class="settle-player-info">
                <div class="avatar" style="background:${getAvatarColor(name)};width:34px;height:34px;font-size:1.1rem;">${escapeHtml(getAvatarIcon(name))}</div>
                <div style="min-width:0;">
                  <div class="player-name" style="font-size:0.95rem;">${escapeHtml(name)}</div>
                  <div class="settle-sub">${t('chipsHeld')} ${fmt(p.netChipsIssued)}${p.debt > 0 ? ` · ${t('statBorrowed')} ${fmt(p.debt)}` : ''}</div>
                </div>
              </div>
              <div class="settle-input-col">
                <span class="settle-input-label">${t('chipsReturnedLabel')}</span>
                <div class="settle-input-wrap">
                  <span>฿</span>
                  <input type="number" inputmode="numeric" min="0" placeholder="0" data-settle-input="${escapeHtml(name)}" value="${escapeHtml(val)}">
                </div>
              </div>
            </div>
            <div class="settle-quick-row">
              <button class="mini-chip-btn" type="button" data-settle-add="${escapeHtml(name)}" data-delta="10">+10</button>
              <button class="mini-chip-btn" type="button" data-settle-add="${escapeHtml(name)}" data-delta="20">+20</button>
              <button class="mini-chip-btn" type="button" data-settle-add="${escapeHtml(name)}" data-delta="50">+50</button>
              <button class="mini-chip-btn" type="button" data-settle-add="${escapeHtml(name)}" data-delta="100">+100</button>
              <button class="mini-chip-btn minus" type="button" data-settle-add="${escapeHtml(name)}" data-delta="-100">-100</button>
              <button class="mini-chip-btn minus" type="button" data-settle-add="${escapeHtml(name)}" data-delta="-50">-50</button>
              <button class="mini-chip-btn minus" type="button" data-settle-add="${escapeHtml(name)}" data-delta="-20">-20</button>
              <button class="mini-chip-btn minus" type="button" data-settle-add="${escapeHtml(name)}" data-delta="-10">-10</button>
            </div>
          </div>
        `;
      }).join('');
    }

    renderSettlementPanels(ledger);
  }

  function renderSettlementPanels(ledger) {
    // Bank Panel
    const bankPanel = document.getElementById('settleBankPanel');
    const payers = ledger.players
      .map(n => ledger.byPlayer[n])
      .filter(p => p.bankSettlement < 0)
      .sort((a, b) => a.bankSettlement - b.bankSettlement);

    const receivers = ledger.players
      .map(n => ledger.byPlayer[n])
      .filter(p => p.bankSettlement > 0)
      .sort((a, b) => b.bankSettlement - a.bankSettlement);

    const evens = ledger.players
      .map(n => ledger.byPlayer[n])
      .filter(p => p.bankSettlement === 0);

    let bankHtml = `
      <div class="card">
        <div class="pnl-row" style="padding-top:0;">
          <span><strong>🏦 ${t('bankPotNow')}</strong></span>
          <strong style="color:var(--felt-800);font-size:1.05rem;">${fmt(ledger.totalCashPot)}</strong>
        </div>
    `;

    if (payers.length > 0) {
      bankHtml += `<div class="settle-group-title">${t('payToBank')}</div>`;
      bankHtml += payers.map(p => {
        const key = `bank_pay_${p.name}_${-p.bankSettlement}`;
        const checked = !!state.session.checkedTransfers[key];
        return `
          <div class="transfer-item has-math-art ${checked ? 'checked' : ''}">
            ${generateMathLineArt(p.name, '#dc2626', -p.bankSettlement, 'subtle')}
            <label class="transfer-check-label">
              <input type="checkbox" data-check-transfer="${escapeHtml(key)}" ${checked ? 'checked' : ''}>
              <span>${escapeHtml(p.name)} <span class="transfer-arrow">→</span> 🏦</span>
            </label>
            <span class="amount-neg">${fmt(-p.bankSettlement)}</span>
          </div>
        `;
      }).join('');
    }

    if (receivers.length > 0) {
      bankHtml += `<div class="settle-group-title">${t('collectFromBank')}</div>`;
      bankHtml += receivers.map(p => {
        const key = `bank_get_${p.name}_${p.bankSettlement}`;
        const checked = !!state.session.checkedTransfers[key];
        return `
          <div class="transfer-item has-math-art ${checked ? 'checked' : ''}">
            ${generateMathLineArt(p.name, '#0f8a5f', p.bankSettlement, 'subtle')}
            <label class="transfer-check-label">
              <input type="checkbox" data-check-transfer="${escapeHtml(key)}" ${checked ? 'checked' : ''}>
              <span>🏦 <span class="transfer-arrow">→</span> ${escapeHtml(p.name)}</span>
            </label>
            <span class="amount-pos">${fmt(p.bankSettlement)}</span>
          </div>
        `;
      }).join('');
    }

    if (evens.length > 0) {
      bankHtml += `<div class="settle-group-title">${t('settledEven')}</div>`;
      bankHtml += `<div style="font-size:0.86rem;color:var(--text-muted);">${evens.map(p => escapeHtml(p.name)).join(', ')}</div>`;
    }

    bankHtml += '</div>';
    bankPanel.innerHTML = bankHtml;

    // P2P Minimal Transfers Panel
    const p2pPanel = document.getElementById('settleP2PPanel');
    const transfers = computeMinimalTransfers(ledger);
    if (transfers.length === 0) {
      p2pPanel.innerHTML = `<div class="card" style="text-align:center;color:var(--positive);font-weight:600;">${t('noTransfersNeeded')}</div>`;
    } else {
      p2pPanel.innerHTML = `
        <div class="card">
          <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:8px;">${t('p2pHint')}</div>
          ${transfers.map(tr => {
            const key = `p2p_${tr.from}_${tr.to}_${tr.amount}`;
            const checked = !!state.session.checkedTransfers[key];
            return `
              <div class="transfer-item has-math-art ${checked ? 'checked' : ''}">
                ${generateMathLineArt(tr.fromName + tr.toName, '#0f766e', tr.amount, 'subtle')}
                <label class="transfer-check-label">
                  <input type="checkbox" data-check-transfer="${escapeHtml(key)}" ${checked ? 'checked' : ''}>
                  <span>${escapeHtml(tr.fromName)} <span class="transfer-arrow">→</span> ${escapeHtml(tr.toName)}</span>
                </label>
                <span class="amount-pos">${fmt(tr.amount)}</span>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    bankPanel.classList.toggle('hidden', currentSettleMode !== 'bank');
    p2pPanel.classList.toggle('hidden', currentSettleMode !== 'p2p');

    // Net Profit/Loss list
    const pnlList = document.getElementById('pnlList');
    const sortedPnl = ledger.players
      .map(n => ledger.byPlayer[n])
      .sort((a, b) => b.profit - a.profit);

    pnlList.innerHTML = sortedPnl.map(p => {
      const cls = p.profit > 0 ? 'amount-pos' : p.profit < 0 ? 'amount-neg' : 'amount-zero';
      return `
        <div class="pnl-row">
          <div style="display:flex;align-items:center;gap:8px;">
            <div class="avatar" style="background:${getAvatarColor(p.name)};width:28px;height:28px;font-size:0.95rem;">${escapeHtml(getAvatarIcon(p.name))}</div>
            <strong>${escapeHtml(p.name)}</strong>
          </div>
          <span class="${cls}">${fmtSigned(p.profit)}</span>
        </div>
      `;
    }).join('');
  }

  function renderHistoryView() {
    const lbList = document.getElementById('leaderboardList');
    const histList = document.getElementById('historyList');
    const emptyHist = document.getElementById('emptyHistoryState');

    // Aggregate all-time stats
    const stats = {};
    for (const g of state.history) {
      for (const r of g.results) {
        if (!stats[r.name]) stats[r.name] = { name: r.name, profit: 0, games: 0 };
        stats[r.name].profit += r.profit;
        stats[r.name].games += 1;
      }
    }

    const ranked = Object.values(stats).sort((a, b) => b.profit - a.profit);
    if (ranked.length === 0) {
      lbList.innerHTML = `<div style="text-align:center;color:var(--text-muted);font-size:0.86rem;padding:10px 0;">${t('noStatsYet')}</div>`;
    } else {
      lbList.innerHTML = ranked.map((r, i) => {
        const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
        const cls = r.profit > 0 ? 'amount-pos' : r.profit < 0 ? 'amount-neg' : 'amount-zero';
        return `
          <div class="lb-row">
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="width:24px;text-align:center;font-weight:700;">${medal}</span>
              <strong>${escapeHtml(r.name)}</strong>
              <span style="font-size:0.76rem;color:var(--text-muted);">(${r.games} ${t('gamesPlayed')})</span>
            </div>
            <span class="${cls}">${fmtSigned(r.profit)}</span>
          </div>
        `;
      }).join('');
    }

    if (state.history.length === 0) {
      histList.innerHTML = '';
      emptyHist.classList.remove('hidden');
      return;
    }
    emptyHist.classList.add('hidden');

    histList.innerHTML = state.history.map(g => {
      const pills = g.results
        .slice()
        .sort((a, b) => b.profit - a.profit)
        .map(r => {
          const cls = r.profit > 0 ? 'pos' : r.profit < 0 ? 'neg' : 'zero';
          return `<span class="history-pill ${cls}">${escapeHtml(r.name)} ${fmtSigned(r.profit)}</span>`;
        }).join('');

      return `
        <div class="history-card has-math-art">
          ${generateMathLineArt(g.id, '#0f766e', g.totalChips || 1, 'subtle')}
          <div class="history-head">
            <div>
              <div class="history-date">🃏 ${formatDate(g.finishedAt)} · ${formatTime(g.finishedAt)}</div>
              <div class="history-pot">${t('chipsOnTable')}: ${fmt(g.totalChips)} · ${t('cashPot')}: ${fmt(g.totalCashPot)}</div>
            </div>
            <button class="log-delete" type="button" data-delete-history="${g.id}" title="Delete">🗑</button>
          </div>
          <div class="history-pills">${pills}</div>
        </div>
      `;
    }).join('');
  }

  // --- Modals ---
  function openTxModal(playerName, defaultType = 'buy') {
    activeTxPlayer = playerName;
    activeTxType = defaultType;
    const ledger = computeLedger();
    const p = ledger.byPlayer[playerName];
    const theme = getCardTheme(playerName);

    const sheet = document.getElementById('txModalSheet');
    if (sheet) {
      sheet.style.background = theme.bg;
    }
    const bgArt = document.getElementById('txModalBgArt');
    if (bgArt) {
      bgArt.innerHTML = generateMathLineArt(playerName, theme.ink, p.netChipsIssued + 19);
    }

    document.getElementById('txAvatar').style.background = 'rgba(255, 255, 255, 0.85)';
    document.getElementById('txAvatar').textContent = getAvatarIcon(playerName);
    document.getElementById('txModalTitle').textContent = playerName;
    document.getElementById('txPlayerSummary').textContent =
      `${t('chipsHeld')} ${fmt(p.netChipsIssued)} · ${t('statBorrowed')} ${fmt(Math.max(0, p.debt))}`;

    document.getElementById('txAmountInput').value = '';
    document.getElementById('txNoteInput').value = '';

    setTxType(defaultType);
    document.getElementById('txModal').classList.remove('hidden');
    setTimeout(() => document.getElementById('txAmountInput').focus(), 60);
  }

  function setTxType(type) {
    activeTxType = type;
    const typeColors = {
      buy: '#0f766e',
      borrow: '#c2410c',
      return: '#2563eb',
      cashout: '#7c3aed'
    };
    document.querySelectorAll('.tx-type-btn').forEach(btn => {
      const isActive = btn.dataset.txType === type;
      btn.classList.toggle('active', isActive);
      const oldArt = btn.querySelector('.card-bg-art');
      if (oldArt) oldArt.remove();
      if (isActive) {
        btn.insertAdjacentHTML(
          'afterbegin',
          generateMathLineArt(`__TX_${type}__`, typeColors[type] || '#0f766e', 5, 'subtle')
        );
      }
    });

    const ledger = computeLedger();
    const p = ledger.byPlayer[activeTxPlayer];
    const quickDebtWrap = document.getElementById('txQuickDebtWrap');
    const payFullBtn = document.getElementById('btnPayFullDebt');

    if (type === 'return' && p && p.debt > 0) {
      payFullBtn.textContent = `${t('payFullDebt')} (${fmt(p.debt)})`;
      payFullBtn.dataset.debtAmt = p.debt;
      quickDebtWrap.classList.remove('hidden');
    } else {
      quickDebtWrap.classList.add('hidden');
    }
  }

  function openPlayersModal() {
    renderRosterModal();
    document.getElementById('playersModal').classList.remove('hidden');
  }

  function renderRosterModal() {
    const sub = document.querySelector('#playersModal .modal-sub');
    if (sub) sub.textContent = t('tapIconHint');
    const grid = document.getElementById('rosterGrid');
    grid.innerHTML = state.roster.map(name => {
      const selected = state.session.activePlayers.includes(name);
      const theme = getCardTheme(name);
      const styleAttr = selected ? `style="background:${theme.bg};border-color:${theme.border};"` : '';
      return `
        <div class="roster-chip has-math-art ${selected ? 'selected' : ''}" ${styleAttr} data-toggle-player="${escapeHtml(name)}" role="button" tabindex="0">
          ${selected ? generateMathLineArt(name, theme.ink, 3, 'subtle') : ''}
          <button class="roster-emoji-btn" type="button" data-cycle-avatar="${escapeHtml(name)}" title="Change icon">
            <span class="avatar" style="background:${getAvatarColor(name)};width:30px;height:30px;font-size:1rem;">${escapeHtml(getAvatarIcon(name))}</span>
          </button>
          <span>${escapeHtml(name)}</span>
          <span class="roster-check">${selected ? '✓' : '+'}</span>
        </div>
      `;
    }).join('');
  }

  function openQuickStartModal() {
    const players = getSessionPlayers();
    if (players.length === 0) {
      openPlayersModal();
      return;
    }
    quickStartModes = {};
    players.forEach(p => { quickStartModes[p] = 'borrow'; });
    renderQuickStartList();
    document.getElementById('quickStartModal').classList.remove('hidden');
  }

  function renderQuickStartList() {
    const players = getSessionPlayers();
    const listEl = document.getElementById('quickStartList');
    listEl.innerHTML = players.map(name => {
      const mode = quickStartModes[name] || 'borrow';
      return `
        <div class="qs-row">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <div class="avatar" style="background:${getAvatarColor(name)};width:28px;height:28px;font-size:0.95rem;">${escapeHtml(getAvatarIcon(name))}</div>
            <strong style="font-size:0.9rem;">${escapeHtml(name)}</strong>
          </div>
          <div class="qs-toggle-group">
            <button class="qs-mode-btn ${mode === 'borrow' ? 'active' : ''}" type="button" data-qs-player="${escapeHtml(name)}" data-mode="borrow">${t('actionBorrow')}</button>
            <button class="qs-mode-btn ${mode === 'buy' ? 'active' : ''}" type="button" data-qs-player="${escapeHtml(name)}" data-mode="buy">${t('actionBuy')}</button>
            <button class="qs-mode-btn ${mode === 'skip' ? 'active' : ''}" type="button" data-qs-player="${escapeHtml(name)}" data-mode="skip">${t('modeSkip')}</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
  }

  // --- Actions ---
  function addTransaction(player, type, amount, note = '') {
    const amt = Math.round(Number(amount));
    if (!amt || amt <= 0) return false;
    const tx = {
      id: 'tx_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      sessionId: state.session.id,
      player,
      type,
      amount: amt,
      note: note.trim(),
      time: new Date().toISOString()
    };
    state.session.transactions.push(tx);
    saveState();
    saveCloudTransaction(tx).catch((err) => console.warn('Cloud tx save failed:', err));
    return true;
  }

  function buildSummaryText() {
    const ledger = computeLedger();
    const transfers = computeMinimalTransfers(ledger);
    const lines = [
      `${t('summaryHeader')} (${formatDate(state.session.startedAt)})`,
      `${t('summaryChips')}: ${fmt(ledger.totalChipsOnTable)} | ${t('summaryPot')}: ${fmt(ledger.totalCashPot)}`,
      ''
    ];

    lines.push(t('summaryTransfers'));
    if (transfers.length === 0) {
      lines.push(`- ${t('noTransfersNeeded')}`);
    } else {
      for (const tr of transfers) {
        lines.push(`• ${tr.fromName} → ${tr.toName}: ${fmt(tr.amount)}`);
      }
    }

    lines.push('');
    lines.push(t('summaryPnL'));
    const sorted = ledger.players
      .map(n => ledger.byPlayer[n])
      .sort((a, b) => b.profit - a.profit);
    for (const p of sorted) {
      const icon = p.profit > 0 ? '🟢' : p.profit < 0 ? '🔴' : '⚪';
      lines.push(`${icon} ${p.name}: ${fmtSigned(p.profit)}`);
    }

    return lines.join('\n');
  }

  function switchView(viewName) {
    currentView = viewName;
    document.querySelectorAll('.view').forEach(v => {
      v.classList.toggle('active', v.id === 'view-' + viewName);
    });
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    renderAll();
  }

  // --- Event Listeners ---
  function bindEvents() {
    // Bottom navigation
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Language toggle
    document.getElementById('btnLang').addEventListener('click', () => {
      state.lang = state.lang === 'th' ? 'en' : 'th';
      saveState();
      renderAll();
    });

    // Helper for toggling a player in/out of active session
    function togglePlayerInSession(name) {
      const idx = state.session.activePlayers.indexOf(name);
      if (idx >= 0) {
        const hasTx = state.session.transactions.some(tx => tx.player === name);
        if (hasTx) {
          showToast(t('toastHasTxCannotRemove'));
          return;
        }
        state.session.activePlayers.splice(idx, 1);
      } else {
        state.session.activePlayers.push(name);
      }
      saveState();
      pushTableMeta(true);
      renderAll();
    }

    // Open players modal
    document.getElementById('btnPlayers').addEventListener('click', openPlayersModal);
    document.getElementById('btnEmptySelectPlayers').addEventListener('click', openPlayersModal);

    // Quick Start & New Game
    document.getElementById('btnQuickStart').addEventListener('click', openQuickStartModal);
    document.getElementById('btnNewGame').addEventListener('click', () => {
      if (state.session.transactions.length > 0 && !confirm(t('confirmReset'))) return;
      const oldTxIds = state.session.transactions.map(tx => tx.id);
      state.session = createFreshSession(state.session.activePlayers);
      saveState();
      clearCloudTransactions(oldTxIds).catch((err) => console.warn('Cloud clear tx failed:', err));
      pushTableMeta(true);
      renderAll();
      showToast(t('resetGame'));
    });

    // Player cards (delegated)
    document.getElementById('playerGrid').addEventListener('click', e => {
      const trigger = e.target.closest('[data-open-tx]');
      if (!trigger) return;
      e.stopPropagation();
      openTxModal(trigger.dataset.openTx, trigger.dataset.defaultType || 'buy');
    });

    // Transaction Modal controls
    document.querySelectorAll('.tx-type-btn').forEach(btn => {
      btn.addEventListener('click', () => setTxType(btn.dataset.txType));
    });

    document.querySelectorAll('[data-add-amount]').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = document.getElementById('txAmountInput');
        const cur = Number(input.value) || 0;
        input.value = cur + Number(btn.dataset.addAmount);
      });
    });

    document.getElementById('btnClearAmount').addEventListener('click', () => {
      document.getElementById('txAmountInput').value = '';
      document.getElementById('txAmountInput').focus();
    });

    document.getElementById('btnPayFullDebt').addEventListener('click', e => {
      document.getElementById('txAmountInput').value = e.currentTarget.dataset.debtAmt || '';
    });

    document.getElementById('btnConfirmTx').addEventListener('click', () => {
      const amt = Number(document.getElementById('txAmountInput').value);
      if (!amt || amt <= 0) {
        showToast(t('toastEnterAmount'));
        return;
      }
      const note = document.getElementById('txNoteInput').value;
      addTransaction(activeTxPlayer, activeTxType, amt, note);
      closeModal('txModal');
      renderAll();
      showToast(`${activeTxPlayer} · ${fmt(amt)} — ${t('toastSaved')}`);
    });

    // Modal close buttons & backdrop click
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', e => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });

    // Roster Modal
    document.getElementById('rosterGrid').addEventListener('click', e => {
      const cycleBtn = e.target.closest('[data-cycle-avatar]');
      if (cycleBtn) {
        e.stopPropagation();
        cycleAvatarIcon(cycleBtn.dataset.cycleAvatar);
        renderRosterModal();
        renderAll();
        return;
      }
      const btn = e.target.closest('[data-toggle-player]');
      if (!btn) return;
      togglePlayerInSession(btn.dataset.togglePlayer);
      renderRosterModal();
    });

    document.getElementById('btnSelectAllPlayers').addEventListener('click', () => {
      state.session.activePlayers = [...state.roster];
      saveState();
      pushTableMeta(true);
      renderRosterModal();
      renderAll();
    });

    document.getElementById('btnDeselectAllPlayers').addEventListener('click', () => {
      // Keep only players who already have transactions
      const locked = new Set(state.session.transactions.map(tx => tx.player));
      state.session.activePlayers = state.session.activePlayers.filter(p => locked.has(p));
      saveState();
      pushTableMeta(true);
      renderRosterModal();
      renderAll();
    });

    document.getElementById('addPlayerForm').addEventListener('submit', e => {
      e.preventDefault();
      const input = document.getElementById('newPlayerInput');
      const name = input.value.trim();
      if (!name) return;
      if (state.roster.includes(name)) {
        showToast(t('toastPlayerExists'));
        return;
      }
      state.roster.push(name);
      state.session.activePlayers.push(name);
      input.value = '';
      saveState();
      pushTableMeta(true);
      renderRosterModal();
      renderAll();
      showToast(t('toastPlayerAdded'));
    });

    // Quick Start Modal
    document.querySelectorAll('.qs-amt').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.qs-amt').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('quickStartAmount').value = btn.dataset.qsAmount;
      });
    });

    document.getElementById('quickStartList').addEventListener('click', e => {
      const btn = e.target.closest('[data-qs-player]');
      if (!btn) return;
      quickStartModes[btn.dataset.qsPlayer] = btn.dataset.mode;
      renderQuickStartList();
    });

    document.getElementById('btnApplyQuickStart').addEventListener('click', () => {
      const amt = Number(document.getElementById('quickStartAmount').value);
      if (!amt || amt <= 0) {
        showToast(t('toastEnterAmount'));
        return;
      }
      let added = 0;
      for (const [player, mode] of Object.entries(quickStartModes)) {
        if (mode === 'buy' || mode === 'borrow') {
          addTransaction(player, mode, amt);
          added++;
        }
      }
      closeModal('quickStartModal');
      renderAll();
      if (added > 0) showToast(t('toastQuickStart'));
    });

    // Log filter & delete
    document.getElementById('logFilterPlayer').addEventListener('change', e => {
      logFilter = e.target.value;
      renderLogView();
    });

    document.getElementById('logList').addEventListener('click', e => {
      const btn = e.target.closest('[data-delete-tx]');
      if (!btn) return;
      if (!confirm(t('confirmDeleteTx'))) return;
      const id = btn.dataset.deleteTx;
      state.session.transactions = state.session.transactions.filter(tx => tx.id !== id);
      saveState();
      deleteCloudTransaction(id).catch((err) => console.warn('Cloud tx delete failed:', err));
      renderAll();
      showToast(t('toastDeleted'));
    });

    // Settle inputs & quick buttons
    document.getElementById('settleInputs').addEventListener('input', e => {
      const input = e.target.closest('[data-settle-input]');
      if (!input) return;
      const name = input.dataset.settleInput;
      state.session.endingChips[name] = input.value === '' ? '' : Math.max(0, Number(input.value) || 0);
      saveState();
      pushTableMeta(false);
      const ledger = computeLedger();
      renderSettleView(ledger);
    });

    document.getElementById('settleInputs').addEventListener('click', e => {
      const addBtn = e.target.closest('[data-settle-add]');
      if (addBtn) {
        const name = addBtn.dataset.settleAdd;
        const delta = Number(addBtn.dataset.delta) || 0;
        const cur = Number(state.session.endingChips[name]) || 0;
        state.session.endingChips[name] = Math.max(0, cur + delta);
        saveState();
        pushTableMeta(false);
        renderAll();
      }
    });

    document.getElementById('btnClearCounts').addEventListener('click', () => {
      state.session.endingChips = {};
      state.session.checkedTransfers = {};
      saveState();
      pushTableMeta(true);
      renderAll();
    });

    // Settle mode toggle
    document.querySelectorAll('[data-settle-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        currentSettleMode = btn.dataset.settleMode;
        document.querySelectorAll('[data-settle-mode]').forEach(b => {
          b.classList.toggle('active', b.dataset.settleMode === currentSettleMode);
        });
        renderSettlementPanels(computeLedger());
      });
    });

    // Checkable transfers
    document.getElementById('settlementResults').addEventListener('change', e => {
      const cb = e.target.closest('[data-check-transfer]');
      if (!cb) return;
      const key = cb.dataset.checkTransfer;
      state.session.checkedTransfers[key] = cb.checked;
      saveState();
      pushTableMeta(true);
      renderSettlementPanels(computeLedger());
    });

    // Copy summary
    document.getElementById('btnCopySummary').addEventListener('click', async () => {
      const text = buildSummaryText();
      try {
        await navigator.clipboard.writeText(text);
        showToast(t('toastCopied'));
      } catch {
        // Fallback for non-HTTPS
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        showToast(t('toastCopied'));
      }
    });

    // Finish & Save Game
    document.getElementById('btnFinishGame').addEventListener('click', () => {
      const ledger = computeLedger();
      const msg = ledger.discrepancy !== 0
        ? t('confirmFinishUnbalanced').replace('{diff}', fmt(Math.abs(ledger.discrepancy)))
        : t('confirmFinish');
      if (!confirm(msg)) return;

      const record = {
        id: 'hist_' + Date.now(),
        startedAt: state.session.startedAt,
        finishedAt: new Date().toISOString(),
        totalChips: ledger.totalChipsOnTable,
        totalCashPot: ledger.totalCashPot,
        results: ledger.players.map(n => ({
          name: n,
          profit: ledger.byPlayer[n].profit,
          endChips: ledger.byPlayer[n].endChips
        }))
      };

      const oldTxIds = state.session.transactions.map(tx => tx.id);
      state.history.unshift(record);
      state.session = createFreshSession(state.session.activePlayers);
      saveState();
      saveCloudHistory(record).catch((err) => console.warn('Cloud history save failed:', err));
      clearCloudTransactions(oldTxIds).catch((err) => console.warn('Cloud clear tx failed:', err));
      pushTableMeta(true);
      switchView('history');
      showToast(t('toastGameFinished'));
    });

    // History delete & export
    document.getElementById('historyList').addEventListener('click', e => {
      const btn = e.target.closest('[data-delete-history]');
      if (!btn) return;
      if (!confirm(t('confirmDeleteHistory'))) return;
      const histId = btn.dataset.deleteHistory;
      state.history = state.history.filter(g => g.id !== histId);
      saveState();
      deleteCloudHistory(histId).catch((err) => console.warn('Cloud history delete failed:', err));
      renderHistoryView();
      showToast(t('toastDeleted'));
    });

    document.getElementById('btnExportData').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kang-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(t('toastExported'));
    });
  }

  // Init
  bindEvents();
  renderAll();
  initCloudSync();
  startLineArtAnimation();
})();
