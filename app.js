(function () {
  'use strict';
  var d = document;
  d.documentElement.classList.add('js');

  /* 1. 無障礙分頁 */
  [].forEach.call(d.querySelectorAll('[data-tabs]'), function (box) {
    var tabs = [].slice.call(box.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = d.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (ev) {
        var n = null;
        if (ev.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
        else if (ev.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (ev.key === 'Home') n = tabs[0];
        else if (ev.key === 'End') n = tabs[tabs.length - 1];
        if (n) { ev.preventDefault(); select(n, true); }
      });
    });
    var first = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
    if (first) select(first);
  });

  /* 2. 抽屜對話框與 PDF 預覽器 */
  function openDialog(dlg, opener) {
    if (!dlg) return;
    dlg._opener = opener || null;
    if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); }
    else dlg.setAttribute('open', '');
    d.documentElement.classList.add('is-locked');
  }
  function openPdf(t) {
    var url = t.getAttribute('data-pdf');
    var dlg = d.getElementById('pdf-viewer');
    if (!dlg) { window.open(url, '_blank', 'noopener'); return; }
    d.getElementById('pdf-title').textContent = t.getAttribute('data-title') || '';
    d.getElementById('pdf-dl').href = url;
    d.getElementById('pdf-open').href = url;
    d.getElementById('pdf-frame').src = url + '#view=FitH';
    openDialog(dlg, t);
  }
  d.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-drawer]');
    if (t) { ev.preventDefault(); openDialog(d.getElementById(t.getAttribute('data-drawer')), t); return; }
    t = ev.target.closest('[data-pdf]');
    if (t) { ev.preventDefault(); openPdf(t); return; }
    t = ev.target.closest('[data-close]');
    if (t) { var dl = t.closest('dialog'); if (dl && dl.open) dl.close(); }
  });
  [].forEach.call(d.querySelectorAll('dialog'), function (dlg) {
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () {
      if (dlg.id === 'pdf-viewer') d.getElementById('pdf-frame').src = 'about:blank';
      if (!d.querySelector('dialog[open]')) d.documentElement.classList.remove('is-locked');
      if (dlg._opener && dlg._opener.isConnected) dlg._opener.focus();
    });
  });

  /* 3. 當代百子櫃單屏藥斗矩陣 + 右側／底部滑出式藥斗標本抽屜 */
  [].forEach.call(d.querySelectorAll('[data-bzg]'), function (root) {
    var cells = [].slice.call(root.querySelectorAll('[data-bzg-cell]'));
    var cards = [].slice.call(root.querySelectorAll('.bzg-card'));
    var filters = [].slice.call(root.querySelectorAll('[data-bzg-filter]'));
    var dlg = d.getElementById(root.getAttribute('data-bzg-drawer'));
    var dNum = dlg ? dlg.querySelector('[data-bzg-dnum]') : null;
    var dTitle = dlg ? dlg.querySelector('[data-bzg-dtitle]') : null;
    var prevBtn = dlg ? dlg.querySelector('[data-bzg-prev]') : null;
    var nextBtn = dlg ? dlg.querySelector('[data-bzg-next]') : null;
    var curBtn = null;

    function visibleCells() {
      return cells.filter(function (c) { return !c.hidden; });
    }
    function clearActive() {
      cells.forEach(function (c) {
        c.classList.remove('is-open', 'is-active');
        c.setAttribute('aria-expanded', 'false');
      });
      curBtn = null;
    }
    function openHerb(btn) {
      if (!btn) return;
      curBtn = btn;
      var targetId = btn.getAttribute('data-bzg-cell');
      cells.forEach(function (c) {
        var on = c === btn;
        c.classList.toggle('is-open', on);
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-expanded', on ? 'true' : 'false');
      });
      var activeCard = null;
      cards.forEach(function (card) {
        var on = card.id === targetId;
        card.classList.toggle('is-open', on);
        card.classList.toggle('is-active', on);
        if (on) activeCard = card;
      });
      if (activeCard) {
        if (dNum) dNum.textContent = activeCard.getAttribute('data-bzg-no') || '';
        if (dTitle) dTitle.textContent = activeCard.getAttribute('data-bzg-title') || '';
      }
      if (dlg) {
        var bbody = dlg.querySelector('.bzg-drawer__body');
        if (bbody) bbody.scrollTop = 0;
        openDialog(dlg, btn);
      }
    }
    function stepHerb(delta) {
      var vis = visibleCells();
      if (!vis.length) return;
      var idx = curBtn ? vis.indexOf(curBtn) : 0;
      if (idx === -1) idx = 0;
      var next = vis[(idx + delta + vis.length) % vis.length];
      openHerb(next);
    }
    cells.forEach(function (btn) {
      btn.addEventListener('click', function () { openHerb(btn); });
    });
    if (prevBtn) prevBtn.addEventListener('click', function () { stepHerb(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { stepHerb(1); });
    if (dlg) {
      dlg.addEventListener('close', function () { clearActive(); });
    }
    filters.forEach(function (fbtn) {
      fbtn.addEventListener('click', function () {
        var cat = fbtn.getAttribute('data-bzg-filter');
        filters.forEach(function (b) { b.classList.toggle('is-active', b === fbtn); });
        cells.forEach(function (c) {
          var show = (cat === 'all') || (c.getAttribute('data-bzg-cat') === cat);
          c.hidden = !show;
        });
      });
    });
  });

  /* 3B. 《港島本草養生誌》專欄分類篩選 */
  [].forEach.call(d.querySelectorAll('[data-journal-hub]'), function (hub) {
    var fbtns = [].slice.call(hub.querySelectorAll('[data-jfilter]'));
    var jcards = [].slice.call(hub.querySelectorAll('[data-jcat]'));
    fbtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-jfilter');
        fbtns.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        jcards.forEach(function (card) {
          card.hidden = !((cat === 'all') || (card.getAttribute('data-jcat') === cat));
        });
      });
    });
  });

  /* 4. LOT 批號、條碼與證書溯源履歷卡查詢系統 */
  var lform = d.getElementById('lookup');
  var lsrc = d.getElementById('lookup-index');
  if (lform && lsrc) {
    var lidx = JSON.parse(lsrc.textContent);
    var lout = d.getElementById('lookup-result');
    var linp = d.getElementById('lookup-q');
    function el(tag, cls, txt) {
      var n = d.createElement(tag);
      if (cls) n.className = cls;
      if (txt !== undefined) n.textContent = txt;
      return n;
    }
    function runLookup(raw) {
      var q = (raw || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
      lout.innerHTML = '';
      if (!q) {
        lout.appendChild(el('div', 'gcard gcard--miss', lform.getAttribute('data-empty')));
        return;
      }
      var hit = lidx[q];
      if (!hit) {
        lout.appendChild(el('div', 'gcard gcard--miss', lform.getAttribute('data-miss')));
        return;
      }
      var card = el('article', 'gcard');
      var head = el('div', 'gcard__head');
      var title = el('h3', 'gcard__title');
      var link = el('a', '', hit.product);
      link.href = hit.href;
      title.appendChild(link);
      head.appendChild(title);
      head.appendChild(el('span', 'gcard__badge', hit.badge));
      card.appendChild(head);

      var grid = el('div', 'gcard__grid');
      var fields = [
        [lform.getAttribute('data-k-lot'), hit.lot, false],
        [lform.getAttribute('data-k-made'), hit.made, false],
        [lform.getAttribute('data-k-spec'), hit.spec, false],
        [lform.getAttribute('data-k-rep'), hit.report_no, false],
        [lform.getAttribute('data-k-fac'), hit.facility, true],
        [lform.getAttribute('data-k-res'), hit.results, true]
      ];
      fields.forEach(function (f) {
        var row = el('div', 'gcard__row' + (f[2] ? ' gcard__row--wide' : ''));
        row.appendChild(el('span', 'gcard__k', f[0]));
        row.appendChild(el('span', 'gcard__v num', f[1]));
        grid.appendChild(row);
      });
      card.appendChild(grid);

      var acts = el('div', 'gcard__actions');
      if (hit.pdf) {
        var pbtn = el('button', 'btn btn--sm', lform.getAttribute('data-preview'));
        pbtn.type = 'button';
        pbtn.setAttribute('data-pdf', hit.pdf);
        pbtn.setAttribute('data-title', hit.pdf_title || hit.product);
        acts.appendChild(pbtn);
        var dl = el('a', 'textlink', lform.getAttribute('data-dl'));
        dl.href = hit.pdf;
        dl.setAttribute('download', '');
        acts.appendChild(dl);
      }
      var vlink = el('a', 'textlink', lform.getAttribute('data-view'));
      vlink.href = hit.href;
      acts.appendChild(vlink);
      if (hit.verify_url) {
        var ext = el('a', 'textlink', hit.verify_label);
        ext.href = hit.verify_url;
        ext.target = '_blank';
        ext.rel = 'noopener';
        acts.appendChild(ext);
      }
      card.appendChild(acts);
      lout.appendChild(card);
    }
    lform.addEventListener('submit', function (ev) {
      ev.preventDefault();
      runLookup(linp.value);
    });
    [].forEach.call(d.querySelectorAll('[data-lot-sample]'), function (chip) {
      chip.addEventListener('click', function () {
        linp.value = chip.getAttribute('data-lot-sample');
        runLookup(linp.value);
      });
    });
    var params = new URLSearchParams(window.location.search);
    var initQ = params.get('q') || params.get('lot');
    if (initQ) {
      linp.value = initQ;
      runLookup(initQ);
    }
  }

  /* 5. 港式藥局「按需選方」三步互動方箋嚮導 */
  var rform = d.getElementById('regimen-form');
  var rcfgEl = d.getElementById('finder-config');
  if (rform && rcfgEl) {
    var cfg = JSON.parse(rcfgEl.textContent);
    var isSc = d.documentElement.lang === 'zh-Hans';
    var T = isSc ? {
      alertAnticoagHx: ['抗凝血药物及凝血安全提示', '《活心通脑素 (KQT-01)》含纳豆激酶（20mg/粒）及水蛭素（15mg/粒）：凝血功能障碍人士不建议食用；正服用华法林（Warfarin）或其他抗凝血药物人士，食用前必须先咨询注册医生。'],
      alertAnticoagSg: ['外用膏抗凝血用药提示', '《舒关活络膏 (KQT-05)》：正在服用华法林（Warfarin）或其他抗凝血药物的人士，外用涂抹前请先咨询医生。'],
      alertAnticoagGen: ['服药人士一般安全提示', '阁下正服用抗凝血相关药物，开始任何日常草本补充品前，建议携带本方笺成分表先向主诊医生确认。'],
      alertEggJoint: ['致敏原拦截：已自动为您调整关节方笺', '《康泰骨宝 (KQT-04)》含有蛋壳膜提取物（蛋制品）及酪蛋白磷酸肽（CPP，乳制品），蛋／乳过敏者忌用；方笺已自动调整为单独外用《舒关活络膏 (KQT-05)》（如无坚果过敏）或咨询医生。'],
      alertEggOther: ['致敏原核对通过', '当前所选配方不含蛋类及乳制品（提醒：全系仅 KQT-04 康泰骨宝含蛋及乳制品）。'],
      alertNutJoint: ['致敏原拦截：舒关活络膏对坚果过敏者禁用', '《舒关活络膏 (KQT-05)》明确规定对坚果类过敏者禁用；方笺已自动为您剔除外用膏，保留内服《康泰骨宝 (KQT-04)》（如无蛋／乳过敏）或请咨询医生。'],
      alertNutBoth: ['双重致敏原提示：请咨询医生或药剂师', '阁下同时勾选蛋／乳过敏与坚果过敏，故《康泰骨宝》与《舒关活络膏》均不适用，请勿自行选购，建议直接咨询注册医生。'],
      alertPreg: ['孕哺期及儿童安全限制', '康庆堂内服硬胶囊系列不建议孕妇、哺乳期妇女、婴幼儿及儿童自行食用；《舒关活络膏》亦仅限成人外用。请务必先咨询注册医生。'],
      dtIntake: '建议日常用法', dtStarter: '初试单瓶／单支', dtMonthly: '月度连贯周期（推荐）',
      dtSgs: '批次检测与编码', dtStore: '香港有售药房', btnPdf: '预览 SGS 原件',
      comboNote: '内外联用参考合计：初试组合（1瓶骨宝＋1支活络膏）HK$1,297（约 ¥1,206） ｜ 完整月度组合（2瓶骨宝＋1支活络膏）HK$2,296（约 ¥2,135）',
      noneConsult: '基于阁下勾选之多重致敏原安全红线，当前分类下暂无可直接适用之成品，请先咨询注册医生。',
      ratJointSgOnly: '单独外用养护方案：因已排除含蛋及乳制品之内服胶囊，建议单独外用《舒关活络膏 (KQT-05)》（冰片、茶树油、迷迭香叶油配合软骨素硫酸钠及乙酰壳糖胺），于关节或肌肉紧绷处局部涂抹并轻按 1–2 分钟至吸收。',
      ratJointGbOnly: '单独内服养护方案：因已排除坚果过敏禁用之外用活络膏，建议单独内服《康泰骨宝 (KQT-04)》（乳香、骨碎补、补骨脂等九味传统草本，配伍非变性 II 型胶原蛋白 UC-II、HMB-Ca 及骨桥蛋白 OPN），每日 1 次每次 2 粒随餐或餐后温水送服。',
      ratJointNone: '药局安全用方建议：由于《康泰骨宝 (KQT-04)》含蛋及乳制品，而《舒关活络膏 (KQT-05)》对坚果类过敏者禁用，在双重致敏原限制下本分类暂不推荐任何成品，请直接咨询注册医生或药剂师。',
      sumHead: ' · 个性化本草养护方笺】', sumFocus: '养护重点：', sumAlert: '安全提示：',
      sumTest: '检测：', sumStore: '香港药房：', sumLink: '方笺链接：'
    } : {
      alertAnticoagHx: ['抗凝血藥物及凝血安全提示', '《活心通腦素 (KQT-01)》含納豆激酶（20mg/粒）及水蛭素（15mg/粒）：凝血功能障礙人士不建議食用；正服用華法林（Warfarin）或其他抗凝血藥物人士，食用前必須先諮詢註冊醫生。'],
      alertAnticoagSg: ['外用膏抗凝血用藥提示', '《舒關活絡膏 (KQT-05)》：正在服用華法林（Warfarin）或其他抗凝血藥物的人士，外用塗抹前請先諮詢醫生。'],
      alertAnticoagGen: ['服藥人士一般安全提示', '閣下正服用抗凝血相關藥物，開始任何日常草本補充品前，建議攜帶本方箋成分表先向主診醫生確認。'],
      alertEggJoint: ['致敏原攔截：已自動為您調整關節方箋', '《康泰骨寶 (KQT-04)》含有蛋殼膜提取物（蛋製品）及酪蛋白磷酸肽（CPP，乳製品），蛋／乳過敏者忌用；方箋已自動調整為單獨外用《舒關活絡膏 (KQT-05)》（如無堅果過敏）或諮詢醫生。'],
      alertEggOther: ['致敏原核對通過', '當前所選配方不含蛋類及乳製品（提醒：全系僅 KQT-04 康泰骨寶含蛋及乳製品）。'],
      alertNutJoint: ['致敏原攔截：舒關活絡膏對堅果過敏者禁用', '《舒關活絡膏 (KQT-05)》明確規定對堅果類過敏者禁用；方箋已自動為您剔除外用膏，保留內服《康泰骨寶 (KQT-04)》（如無蛋／乳過敏）或請諮詢醫生。'],
      alertNutBoth: ['雙重致敏原提示：請諮詢醫生或藥劑師', '閣下同時勾選蛋／乳過敏與堅果過敏，故《康泰骨寶》與《舒關活絡膏》均不適用，請勿自行選購，建議直接諮詢註冊醫生。'],
      alertPreg: ['孕哺期及兒童安全限制', '康慶堂內服硬膠囊系列不建議孕婦、哺乳期婦女、嬰幼兒及兒童自行食用；《舒關活絡膏》亦僅限成人外用。請務必先諮詢註冊醫生。'],
      dtIntake: '建議日常用法', dtStarter: '初試單瓶／單支', dtMonthly: '月度連貫週期（推薦）',
      dtSgs: '批次檢測與編碼', dtStore: '香港有售藥房', btnPdf: '預覽 SGS 原件',
      comboNote: '內外聯用參考合計：初試組合（1瓶骨寶＋1支活絡膏）HK$1,297（約 ¥1,206） ｜ 完整月度組合（2瓶骨寶＋1支活絡膏）HK$2,296（約 ¥2,135）',
      noneConsult: '基於閣下勾選之多重致敏原安全紅線，當前分類下暫無可直接適用之成品，請先諮詢註冊醫生。',
      ratJointSgOnly: '單獨外用養護方案：因已排除含蛋及乳製品之內服膠囊，建議單獨外用《舒關活絡膏 (KQT-05)》（冰片、茶樹油、迷迭香葉油配合軟骨素硫酸鈉及乙酰殼糖胺），於關節或肌肉緊繃處局部塗抹並輕按 1–2 分鐘至吸收。',
      ratJointGbOnly: '單獨內服養護方案：因已排除堅果過敏禁用之外用活絡膏，建議單獨內服《康泰骨寶 (KQT-04)》（乳香、骨碎補、補骨脂等九味傳統草本，配伍非變性 II 型膠原蛋白 UC-II、HMB-Ca 及骨橋蛋白 OPN），每日 1 次每次 2 粒隨餐或餐後溫水送服。',
      ratJointNone: '藥局安全用方建議：由於《康泰骨寶 (KQT-04)》含蛋及乳製品，而《舒關活絡膏 (KQT-05)》對堅果類過敏者禁用，在雙重致敏原限制下本分類暫不推薦任何成品，請直接諮詢註冊醫生或藥劑師。',
      sumHead: ' · 個人化本草養護方箋】', sumFocus: '養護重點：', sumAlert: '安全提示：',
      sumTest: '檢測：', sumStore: '香港藥房：', sumLink: '方箋連結：'
    };

    var focusRadios = [].slice.call(rform.querySelectorAll('input[name="focus"]'));
    var safetyChecks = [].slice.call(rform.querySelectorAll('input[name="safety"]'));
    var alertsBox = d.getElementById('rx-alerts');
    var itemsBox = d.getElementById('rx-items');
    var codeSpan = d.getElementById('rx-formula-code');
    var ratEl = d.getElementById('rx-rationale');
    var lastSummaryText = '';

    function syncSafetyMutex(changed) {
      var noneBox = safetyChecks.filter(function (c) { return c.value === 'none'; })[0];
      var others = safetyChecks.filter(function (c) { return c.value !== 'none'; });
      if (changed && changed.value === 'none' && changed.checked) {
        others.forEach(function (c) { c.checked = false; });
      } else if (changed && changed.value !== 'none' && changed.checked) {
        if (noneBox) noneBox.checked = false;
      }
      if (!safetyChecks.some(function (c) { return c.checked; }) && noneBox) {
        noneBox.checked = true;
      }
    }

    function renderFinder() {
      var focusVal = (focusRadios.filter(function (r) { return r.checked; })[0] || focusRadios[0]).value;
      var fdata = cfg.focuses[focusVal] || cfg.focuses.cardio;
      var flags = {};
      safetyChecks.forEach(function (c) { if (c.checked) flags[c.value] = true; });

      var pids = fdata.primary.slice();
      var alerts = [];
      var rationaleText = fdata.rationale;

      if (focusVal === 'joint') {
        if (flags.eggdairy && flags.nut) {
          pids = [];
          alerts.push(T.alertNutBoth);
          rationaleText = T.ratJointNone;
        } else if (flags.eggdairy) {
          pids = ['shuguan'];
          alerts.push(T.alertEggJoint);
          rationaleText = T.ratJointSgOnly;
        } else if (flags.nut) {
          pids = ['gubao'];
          alerts.push(T.alertNutJoint);
          rationaleText = T.ratJointGbOnly;
        }
      } else if (flags.eggdairy) {
        alerts.push(T.alertEggOther);
      }

      if (flags.anticoag) {
        if (pids.indexOf('huoxin') !== -1) alerts.push(T.alertAnticoagHx);
        if (pids.indexOf('shuguan') !== -1) alerts.push(T.alertAnticoagSg);
        if (pids.indexOf('huoxin') === -1 && pids.indexOf('shuguan') === -1) alerts.push(T.alertAnticoagGen);
      }
      if (flags.preg) {
        alerts.push(T.alertPreg);
      }

      alertsBox.innerHTML = '';
      alerts.forEach(function (al) {
        var div = d.createElement('div');
        div.className = 'rx-alert';
        var st = d.createElement('strong');
        st.textContent = al[0];
        div.appendChild(st);
        div.appendChild(d.createTextNode(al[1]));
        alertsBox.appendChild(div);
      });

      itemsBox.innerHTML = '';
      var codes = [];
      var summaryLines = ['【' + cfg.org + T.sumHead, T.sumFocus + fdata.title];
      alerts.forEach(function (al) { summaryLines.push('⚠️ ' + T.sumAlert + al[1]); });

      if (!pids.length) {
        codeSpan.textContent = 'CONSULT PHYSICIAN';
        var emptyP = d.createElement('p');
        emptyP.className = 'rx-alert';
        emptyP.textContent = T.noneConsult;
        itemsBox.appendChild(emptyP);
      } else {
        pids.forEach(function (pid) {
          var p = cfg.products[pid];
          codes.push(p.code);
          var art = d.createElement('div');
          art.className = 'rx-item';
          art.innerHTML =
            '<p class="rx-item__code num">' + p.code + ' · ' + p.type + '</p>' +
            '<h3 class="rx-item__name"><a href="' + p.href + '">' + p.name + '</a></h3>' +
            '<p class="rx-item__en">' + p.en + '</p>';
          var dl = d.createElement('dl');
          dl.className = 'rx-dl';
          function addRow(dtTxt, ddHtml, hi) {
            var w = d.createElement('div');
            if (hi) w.className = 'rx-dl__highlight';
            var dt = d.createElement('dt'); dt.textContent = dtTxt;
            var dd = d.createElement('dd'); dd.innerHTML = ddHtml;
            w.appendChild(dt); w.appendChild(dd); dl.appendChild(w);
          }
          addRow(T.dtIntake, p.intake, false);
          addRow(T.dtStarter, '<span class="num">' + p.starter + '</span>', false);
          addRow(T.dtMonthly, '<strong class="num">' + p.monthly + '</strong>', true);
          var sgsHtml = '<span class="num">' + p.sgs_no + '（' + p.sgs_lot + '）</span>';
          if (p.sgs_pdf) {
            sgsHtml += ' <button type="button" class="linkbtn" data-pdf="' + p.sgs_pdf + '" data-title="SGS ' + p.sgs_no + '">' + T.btnPdf + '</button>';
          }
          addRow(T.dtSgs, sgsHtml, false);
          addRow(T.dtStore, '<a href="' + p.stores_href + '">' + p.store_detail + '</a>', false);
          art.appendChild(dl);
          itemsBox.appendChild(art);

          summaryLines.push('・' + p.code + ' ' + p.name + '｜' + p.monthly + '｜' + T.sumTest + p.sgs_no + '｜' + T.sumStore + p.store_name);
        });
        codeSpan.textContent = 'FORMULA NO. ' + codes.join(' + ');
        if (pids.length === 2) {
          var cnote = d.createElement('p');
          cnote.className = 'fine num';
          cnote.textContent = T.comboNote;
          itemsBox.appendChild(cnote);
        }
      }
      ratEl.textContent = rationaleText;
      summaryLines.push(rationaleText);

      var qs = new URLSearchParams();
      qs.set('focus', focusVal);
      var activeFlags = Object.keys(flags).filter(function (k) { return k !== 'none'; });
      if (activeFlags.length) qs.set('safety', activeFlags.join(','));
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname + '?' + qs.toString());
      }
      summaryLines.push(T.sumLink + window.location.href);
      lastSummaryText = summaryLines.join('\n');
    }

    var up = new URLSearchParams(window.location.search);
    var uf = up.get('focus');
    if (uf) {
      focusRadios.forEach(function (r) { if (r.value === uf) r.checked = true; });
    }
    var us = up.get('safety');
    if (us) {
      var parts = us.split(',');
      safetyChecks.forEach(function (c) { c.checked = parts.indexOf(c.value) !== -1; });
      syncSafetyMutex(null);
    }

    focusRadios.forEach(function (r) { r.addEventListener('change', renderFinder); });
    safetyChecks.forEach(function (c) {
      c.addEventListener('change', function () { syncSafetyMutex(c); renderFinder(); });
    });
    renderFinder();

    var pbtn = d.getElementById('rx-print');
    if (pbtn) pbtn.addEventListener('click', function () { window.print(); });
    var cbtn = d.getElementById('rx-copy');
    if (cbtn) cbtn.addEventListener('click', function () {
      var orig = cbtn.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lastSummaryText).then(function () {
          cbtn.textContent = cbtn.getAttribute('data-copied');
          setTimeout(function () { cbtn.textContent = orig; }, 2200);
        });
      }
    });
  }

  /* 6. B2B 特約渠道合作意向函生成器 */
  var tform = d.getElementById('trade-form');
  var tletter = d.getElementById('trade-letter');
  if (tform && tletter) {
    var isScT = d.documentElement.lang === 'zh-Hans';
    function updateLetter() {
      var fd = new FormData(tform);
      var co = (fd.get('company') || '').trim() || (isScT ? '（待填写机构名称）' : '（待填寫機構名稱）');
      var reg = (fd.get('region') || '').trim() || (isScT ? '（待填写所在地区）' : '（待填寫所在地區）');
      var ch = fd.get('channel') || '';
      var ct = (fd.get('contact') || '').trim() || (isScT ? '（待填写联络代表）' : '（待填寫聯絡代表）');
      var rp = (fd.get('reply') || '').trim() || (isScT ? '（待填写回复方式）' : '（待填寫回覆方式）');
      var nt = (fd.get('notes') || '').trim();
      var skus = fd.getAll('sku');
      var skuLine = skus.length ? skus.join('、') : (isScT ? '全系列五款方剂' : '全系列五款方劑');
      var lines = isScT ? [
        '致：香港康庆堂药业有限公司 商务拓展部',
        '收件地址：香港上环干诺道中 125-126 号东宁大厦 16 楼 1603 室',
        '（Rm 1603, 16/F, Tung Ning Building, 125-126 Connaught Road Central, Sheung Wan, Hong Kong）',
        '',
        '主旨：洽询「康庆堂®」本草方剂系列特约进驻／渠道合作事宜',
        '',
        '敬启者：',
        '',
        '本机构拟洽询引进香港康庆堂药业有限公司出品之「康庆堂®」系列产品，基本资料如下：',
        '・机构名称：' + co,
        '・所在地区：' + reg,
        '・渠道类别：' + ch,
        '・联络代表：' + ct,
        '・回复方式：' + rp,
        '・意向系列：' + skuLine
      ] : [
        '致：香港康慶堂藥業有限公司 商務拓展部',
        '收件地址：香港上環干諾道中 125-126 號東寧大廈 16 樓 1603 室',
        '（Rm 1603, 16/F, Tung Ning Building, 125-126 Connaught Road Central, Sheung Wan, Hong Kong）',
        '',
        '主旨：洽詢「康慶堂®」本草方劑系列特約進駐／渠道合作事宜',
        '',
        '敬啟者：',
        '',
        '本機構擬洽詢引進香港康慶堂藥業有限公司出品之「康慶堂®」系列產品，基本資料如下：',
        '・機構名稱：' + co,
        '・所在地區：' + reg,
        '・渠道類別：' + ch,
        '・聯絡代表：' + ct,
        '・回覆方式：' + rp,
        '・意向系列：' + skuLine
      ];
      if (nt) lines.push((isScT ? '・补充说明：' : '・補充說明：') + nt);
      lines.push('', isScT
        ? '恳请贵司提供特约渠道供货条款、专柜陈列支援规范及相关批次资质备案文件。\n\n此致\n香港康庆堂药业有限公司'
        : '懇請貴司提供特約渠道供貨條款、專櫃陳列支援規範及相關批次資質備案文件。\n\n此致\n香港康慶堂藥業有限公司');
      tletter.textContent = lines.join('\n');
    }
    tform.addEventListener('input', updateLetter);
    tform.addEventListener('change', updateLetter);
    var tp = d.getElementById('trade-print');
    if (tp) tp.addEventListener('click', function () { window.print(); });
    var tc = d.getElementById('trade-copy');
    if (tc) tc.addEventListener('click', function () {
      var orig = tc.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(tletter.textContent).then(function () {
          tc.textContent = tc.getAttribute('data-copied');
          setTimeout(function () { tc.textContent = orig; }, 2200);
        });
      }
    });
  }
})();
