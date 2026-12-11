(async function () {
  const KB = window.KotobaBridge;
  KB.loadPrefs();
  KB.applyGlobalVisualPrefs();
  KB.registerServiceWorker();

  const el = {
    mapTitle: document.getElementById('mapTitle'),
    mapGuideText: document.getElementById('mapGuideText'),
    tapRoomHint: document.getElementById('tapRoomHint'),
    roomChipRow: document.getElementById('roomChipRow'),
    mapDiagramStage: document.getElementById('mapDiagramStage'),
    directionsKicker: document.getElementById('directionsKicker'),
    directionsRoomName: document.getElementById('directionsRoomName'),
    directionsBody: document.getElementById('directionsBody'),
    speakOverallBtn: document.getElementById('speakOverallBtn'),
    speakDirectionsBtn: document.getElementById('speakDirectionsBtn'),
  };

  let allRooms = [];
  let selectedRoomId = null;

  function flattenRooms(mapData) {
    const rooms = [];
    (mapData?.zones || []).forEach((z) => {
      (z.rooms || []).forEach((r, idx) => {
        rooms.push({
          ...r,
          id: r.id || `room-${rooms.length}-${idx}`,
          zoneTitle: z.title,
        });
      });
    });
    return rooms;
  }

  function renderDirections(shouldSpeak = false) {
    const lang = KB.prefs.lang;
    const ui = KB.UI_TEXT[lang] || KB.UI_TEXT.ja;
    const room = allRooms.find((r) => r.id === selectedRoomId) || allRooms[0];
    if (!room) return;

    const roomLabel = room.label?.[lang] || room.label?.ja || '';
    const dirText = room.directions?.[lang] || room.directions?.ja || room.sub?.[lang] || '';

    el.directionsKicker.textContent = room.isCurrent ? ui.currentBadge : ui.directionsTitle;
    el.directionsRoomName.textContent = roomLabel;
    el.directionsBody.textContent = dirText;

    if (shouldSpeak && dirText) {
      KB.speakText(`${roomLabel}。${dirText}`, lang, { force: true });
    }
  }

  function selectRoom(roomId, shouldSpeak = false) {
    selectedRoomId = roomId;

    document.querySelectorAll('#roomChipRow .room-chip').forEach((chip) => {
      const active = chip.dataset.roomId === roomId;
      chip.classList.toggle('active', active);
      chip.setAttribute('aria-pressed', String(active));
    });

    document.querySelectorAll('#mapDiagramStage .svg-room-group').forEach((g) => {
      g.classList.toggle('selected', g.dataset.roomId === roomId);
    });

    renderDirections(shouldSpeak);
  }

  function renderMapPage() {
    const lang = KB.prefs.lang;
    const ui = KB.UI_TEXT[lang] || KB.UI_TEXT.ja;
    const mapData = KB.presetData?.map;
    if (!mapData) return;

    allRooms = flattenRooms(mapData);
    if (!selectedRoomId || !allRooms.some((r) => r.id === selectedRoomId)) {
      const firstDestination = allRooms.find((r) => !r.isCurrent) || allRooms[0];
      selectedRoomId = firstDestination ? firstDestination.id : null;
    }

    el.mapTitle.textContent = mapData.title?.[lang] || mapData.title?.ja || '🗺️ 施設案内マップ';
    el.mapGuideText.textContent = mapData.guideText?.[lang] || mapData.guideText?.ja || '';
    el.tapRoomHint.textContent = ui.tapRoomHint;

    // 行き先チップ描画
    el.roomChipRow.innerHTML = '';
    allRooms.forEach((r) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'room-chip';
      btn.dataset.roomId = r.id;
      btn.textContent = r.label?.[lang] || r.label?.ja || '';
      btn.addEventListener('click', () => selectRoom(r.id, true));
      el.roomChipRow.appendChild(btn);
    });

    // インタラクティブSVG描画
    const zones = mapData.zones || [];
    let svgInner = `<rect x="10" y="10" width="620" height="260" rx="14" fill="#f8fafc" stroke="#94a3b8" stroke-width="2" />`;

    zones.forEach((z, zIdx) => {
      const zTitle = KB.escapeHtml(z.title?.[lang] || z.title?.ja || '');
      svgInner += `
        <rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="10" fill="${z.fill}" stroke="${z.stroke}" stroke-width="2.5" />
        <text x="${z.x + 18}" y="${z.y + 30}" font-size="16" font-weight="bold" fill="${z.titleColor}">${zTitle}</text>
      `;

      (z.rooms || []).forEach((r, rIdx) => {
        const rid = r.id || `room-${zIdx}-${rIdx}`;
        const rLabel = KB.escapeHtml(r.label?.[lang] || r.label?.ja || '');
        const rSub = KB.escapeHtml(r.sub?.[lang] || r.sub?.ja || '');
        svgInner += `
          <g class="svg-room-group" data-room-id="${KB.escapeHtml(rid)}" role="button" tabindex="0" aria-label="${rLabel}">
            <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="8" fill="${r.fill}" stroke="${r.stroke}" stroke-width="2" />
            <text x="${r.x + 12}" y="${r.y + 26}" font-size="13.5" font-weight="bold" fill="${r.textColor}">${rLabel}</text>
            <text x="${r.x + 12}" y="${r.y + 48}" font-size="11.5" fill="${r.subColor}">${rSub}</text>
          </g>
        `;
      });

      if (zIdx === 0 && zones.length > 1) {
        svgInner += `
          <line x1="315" y1="140" x2="365" y2="140" stroke="#0f172a" stroke-width="3" stroke-dasharray="6,4" />
          <polygon points="365,133 378,140 365,147" fill="#0f172a" />
        `;
      }
    });

    el.mapDiagramStage.innerHTML = `<svg viewBox="0 0 640 280" width="100%" height="auto" role="img" aria-label="${KB.escapeHtml(el.mapTitle.textContent)}">${svgInner}</svg>`;

    // SVG内の部屋クリック・キーボード選択
    el.mapDiagramStage.querySelectorAll('.svg-room-group').forEach((g) => {
      const handler = () => selectRoom(g.dataset.roomId, true);
      g.addEventListener('click', handler);
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handler();
        }
      });
    });

    if (selectedRoomId) {
      selectRoom(selectedRoomId, false);
    }
  }

  el.speakOverallBtn.addEventListener('click', () => {
    KB.speakText(el.mapGuideText.textContent, KB.prefs.lang, { force: true });
  });

  el.speakDirectionsBtn.addEventListener('click', () => {
    const text = `${el.directionsRoomName.textContent}。${el.directionsBody.textContent}`;
    KB.speakText(text, KB.prefs.lang, { force: true });
  });

  await KB.checkHealth();
  await KB.loadPreset(KB.prefs.presetId);
  renderMapPage();

  KB.bindSharedHeader({
    onLangChange: () => renderMapPage(),
  });
})();