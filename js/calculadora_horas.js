/**
 * js/calculadora_horas.js
 * Calculadora de Horas Trabalhadas, Horas Extras e Adicional Noturno (CLT)
 * Isolada para simulação/cálculo sem alterar registros ou banco de dados.
 */

(function (globalScope) {
    'use strict';

    const STORAGE_PREFIX = 'ponto_calc_horas_base';
    const NIGHT_FACTOR = 60 / 52.5; // Hora noturna reduzida: 52m30s = 1h (CLT Art. 73 §1º)
    const NIGHT_WINDOWS = [
        [0, 300],       // 00:00 - 05:00 (Dia 0)
        [1320, 1740],   // 22:00 - 05:00 (Dia 0 -> Dia 1)
        [2760, 3180],   // 22:00 - 05:00 (Dia 1 -> Dia 2)
        [4200, 4620]    // 22:00 - 05:00 (Dia 2 -> Dia 3)
    ];

    const SCALES = {
        '5x2_42':     { key: '5x2_42',     label: 'Escala 5×2 — 42h semanais (08:24/dia)',                  dailyMinutes: 504,  weeklyHours: 42, divisor: 210, isPlantao: false },
        '5x2_40':     { key: '5x2_40',     label: 'Escala 5×2 — 40h semanais (08:00/dia)',                  dailyMinutes: 480,  weeklyHours: 40, divisor: 200, isPlantao: false },
        '6x1_44':     { key: '6x1_44',     label: 'Escala 6×1 — 44h semanais (07:20/dia)',                  dailyMinutes: 440,  weeklyHours: 44, divisor: 220, isPlantao: false },
        '6x1_44_sab': { key: '6x1_44_sab', label: 'Escala 6×1 — 44h semanais (08:00 Seg–Sex + 04:00 Sáb)', dailyMinutes: 480,  sabadoMinutes: 240, weeklyHours: 44, divisor: 220, isPlantao: false, hasSabadoSplit: true },
        '6x1_42':     { key: '6x1_42',     label: 'Escala 6×1 — 42h semanais (07:00/dia)',                  dailyMinutes: 420,  weeklyHours: 42, divisor: 210, isPlantao: false },
        '6x1_36':     { key: '6x1_36',     label: 'Escala 6×1 — 36h semanais (06:00/dia)',                  dailyMinutes: 360,  weeklyHours: 36, divisor: 180, isPlantao: false },
        '12x36':      { key: '12x36',      label: 'Escala 12×36 — Turnos de 12h (12:00/dia)',               dailyMinutes: 720,  weeklyHours: 42, divisor: 210, isPlantao: true  },
        '5x1_42':     { key: '5x1_42',     label: 'Escala 5×1 — 42h semanais (08:24/dia)',                  dailyMinutes: 504,  weeklyHours: 42, divisor: 210, isPlantao: false },
        '6x2_42':     { key: '6x2_42',     label: 'Escala 6×2 — Turnos de 8h (08:00/dia)',                  dailyMinutes: 480,  weeklyHours: 42, divisor: 210, isPlantao: false },
        '4x2_36':     { key: '4x2_36',     label: 'Escala 4×2 — Turnos de 6h (06:00/dia)',                  dailyMinutes: 360,  weeklyHours: 36, divisor: 180, isPlantao: false },
        '4x3_40':     { key: '4x3_40',     label: 'Escala 4×3 — 40h semanais (10:00/dia)',                  dailyMinutes: 600,  weeklyHours: 40, divisor: 200, isPlantao: false },
        '3x1_42':     { key: '3x1_42',     label: 'Escala 3×1 — Turnos de 8h (08:00/dia)',                  dailyMinutes: 480,  weeklyHours: 42, divisor: 210, isPlantao: false },
        '24x48':      { key: '24x48',      label: 'Escala 24×48 — Plantão 24h',                             dailyMinutes: 1440, weeklyHours: 42, divisor: 210, isPlantao: true  },
        'parcial_30': { key: 'parcial_30', label: 'Jornada Parcial — 30h semanais (06:00/dia)',             dailyMinutes: 360,  weeklyHours: 30, divisor: 150, isPlantao: false },
        'parcial_26': { key: 'parcial_26', label: 'Jornada Parcial — 26h semanais (05:12/dia)',             dailyMinutes: 312,  weeklyHours: 26, divisor: 130, isPlantao: false },
        'parcial_25': { key: 'parcial_25', label: 'Jornada Parcial — 25h semanais (05:00/dia)',             dailyMinutes: 300,  weeklyHours: 25, divisor: 125, isPlantao: false }
    };

    const LEGACY_SCALE_MAP = {
        '5x2_44': '5x2_42',
        '5x1_44': '5x1_42',
        '6x2_44': '6x2_42',
        '3x1_44': '3x1_42'
    };

    function getScaleDailyMinutes(scale, dayType) {
        if (!scale) return 504;
        if (scale.hasSabadoSplit && dayType === 'sabado') {
            return scale.sabadoMinutes || 240;
        }
        return scale.dailyMinutes;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // FUNÇÕES PURAS DE FORMATAÇÃO E CÁLCULO CLT
    // ─────────────────────────────────────────────────────────────────────────

    function parseMoney(raw) {
        if (typeof raw === 'number') return isFinite(raw) && raw > 0 ? raw : 0;
        if (!raw) return 0;
        let s = String(raw).trim().replace(/[R$\s]/g, '');
        if (!s) return 0;
        if (s.includes(',') && s.includes('.')) {
            s = s.replace(/\./g, '').replace(',', '.');
        } else if (s.includes(',')) {
            s = s.replace(',', '.');
        }
        const n = parseFloat(s);
        return isFinite(n) && n > 0 ? n : 0;
    }

    function formatCurrencyBR(value) {
        const n = Number(value) || 0;
        return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    function parseTimeStr(str) {
        if (!str || !/^\d{1,2}:\d{2}$/.test(String(str).trim())) return null;
        const [h, m] = String(str).trim().split(':').map(Number);
        if (h < 0 || h > 23 || m < 0 || m > 59) return null;
        return (h * 60) + m;
    }

    function formatMinutesToHHMM(mins) {
        const total = Math.max(0, Math.round(Number(mins) || 0));
        const h = Math.floor(total / 60);
        const m = total % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }

    function calculateHourlyRates(salary, scaleKey, customDivisor) {
        const resolvedKey = LEGACY_SCALE_MAP[scaleKey] || scaleKey;
        const scale = SCALES[resolvedKey] || SCALES['5x2_42'];
        const div = (Number(customDivisor) > 0) ? Math.round(Number(customDivisor)) : scale.divisor;
        const sal = Math.max(0, Number(salary) || 0);
        const hourlyNormal = div > 0 ? sal / div : 0;
        return {
            salary: sal,
            scale: scale,
            divisor: div,
            hourlyNormal: hourlyNormal,
            hourly50: hourlyNormal * 1.5,
            hourly100: hourlyNormal * 2.0
        };
    }

    function overlapWithNight(startMin, endMin) {
        if (endMin <= startMin) return 0;
        let overlap = 0;
        for (let i = 0; i < NIGHT_WINDOWS.length; i++) {
            const wStart = NIGHT_WINDOWS[i][0];
            const wEnd = NIGHT_WINDOWS[i][1];
            const a = Math.max(startMin, wStart);
            const b = Math.min(endMin, wEnd);
            if (b > a) overlap += (b - a);
        }
        return overlap;
    }

    function calculateWorkday(input) {
        const inicioMin = parseTimeStr(input.inicio);
        const fimMinRaw = parseTimeStr(input.fim);

        if (inicioMin === null || fimMinRaw === null) {
            return { valid: false };
        }

        const resolvedKey = LEGACY_SCALE_MAP[input.scaleKey] || input.scaleKey;
        const scale = SCALES[resolvedKey] || SCALES['5x2_42'];
        const rates = calculateHourlyRates(input.salary, scale.key, input.divisor);
        const extraPct = input.extraType === '100' ? 100 : 50;
        const extraFactor = extraPct === 100 ? 2.0 : 1.5;
        const noturnoEnabled = !!input.noturnoEnabled;

        // 1. Ordenar pausas cronologicamente (suportando virada de dia)
        const pausesRaw = Array.isArray(input.pauses) ? input.pauses : [];
        const validPauses = [];
        let hasIncompletePause = false;
        let cursor = inicioMin;

        for (let i = 0; i < pausesRaw.length; i++) {
            const pStr = (pausesRaw[i]?.pausa || '').trim();
            const rStr = (pausesRaw[i]?.retorno || '').trim();

            if (!pStr && !rStr) continue;

            const pMinRaw = parseTimeStr(pStr);
            const rMinRaw = parseTimeStr(rStr);

            if (pMinRaw === null || rMinRaw === null) {
                hasIncompletePause = true;
                continue;
            }

            let pStart = pMinRaw;
            while (pStart < cursor) pStart += 1440;

            let pEnd = rMinRaw;
            while (pEnd < pStart) pEnd += 1440;

            validPauses.push({ start: pStart, end: pEnd });
            cursor = pEnd;
        }

        // 2. Ajustar horário de fim considerando virada de noite
        let fimMin = fimMinRaw;
        while (fimMin <= cursor) {
            fimMin += 1440;
        }

        // 3. Construir segmentos efetivos trabalhados
        const workSegments = [];
        let segCursor = inicioMin;

        for (let i = 0; i < validPauses.length; i++) {
            const p = validPauses[i];
            if (p.start > segCursor) {
                workSegments.push([segCursor, p.start]);
            }
            if (p.end > segCursor) {
                segCursor = p.end;
            }
        }
        if (fimMin > segCursor) {
            workSegments.push([segCursor, fimMin]);
        }

        const workedMinutes = workSegments.reduce((acc, s) => acc + (s[1] - s[0]), 0);
        const totalPauseMinutes = validPauses.reduce((acc, p) => acc + (p.end - p.start), 0);
        const crossedMidnight = fimMin >= 1440;

        // 4. Apuração de Horas Normais vs Extras (CLT Art. 58 §1º — Tolerância de 10 min)
        const targetMinutes = getScaleDailyMinutes(scale, input.dayType);
        const rawOvertime = Math.max(0, workedMinutes - targetMinutes);
        const withinTolerance = rawOvertime > 0 && rawOvertime <= 10;

        let normalMinutes = workedMinutes;
        let extraMinutes = 0;

        if (!withinTolerance && rawOvertime > 10) {
            normalMinutes = targetMinutes;
            extraMinutes = rawOvertime;
        }

        // 5. Separação exata dos minutos noturnos (22h–05h) entre normais e extras
        let normalNightRealMin = 0;
        let extraNightRealMin = 0;
        let consumed = 0;

        for (let i = 0; i < workSegments.length; i++) {
            const segStart = workSegments[i][0];
            const segEnd = workSegments[i][1];
            const segLen = segEnd - segStart;

            if (consumed < normalMinutes) {
                const takeNormal = Math.min(segLen, normalMinutes - consumed);
                normalNightRealMin += overlapWithNight(segStart, segStart + takeNormal);
                if (takeNormal < segLen) {
                    extraNightRealMin += overlapWithNight(segStart + takeNormal, segEnd);
                }
            } else {
                extraNightRealMin += overlapWithNight(segStart, segEnd);
            }
            consumed += segLen;
        }

        const totalNightRealMin = normalNightRealMin + extraNightRealMin;
        const normalNightComputedMin = normalNightRealMin * NIGHT_FACTOR;
        const extraNightComputedMin = extraNightRealMin * NIGHT_FACTOR;
        const totalNightComputedMin = totalNightRealMin * NIGHT_FACTOR;

        // 6. Cálculos financeiros (CLT Art. 73 + Súmula 60, II TST)
        const normalPay = (normalMinutes / 60) * rates.hourlyNormal;
        const extraBasePay = (extraMinutes / 60) * rates.hourlyNormal * extraFactor;

        let nightPayNormal = 0;
        let nightPayExtra = 0;

        if (noturnoEnabled && totalNightRealMin > 0) {
            nightPayNormal = (normalNightComputedMin / 60) * rates.hourlyNormal * 0.20;
            nightPayExtra = (extraNightComputedMin / 60) * (rates.hourlyNormal * extraFactor) * 0.20;
        }

        const nightPayTotal = nightPayNormal + nightPayExtra;
        const totalDayPay = normalPay + extraBasePay + nightPayTotal;

        // 7. Avisos informativos de conformidade CLT (não bloqueiam cálculo)
        const alerts = [];

        if (hasIncompletePause) {
            alerts.push({
                type: 'warn',
                icon: 'fa-clock',
                text: 'Há uma pausa com apenas um horário preenchido (Pausa ou Retorno). Preencha ambos os campos daquela pausa para descontá-la.'
            });
        }

        if (crossedMidnight) {
            alerts.push({
                type: 'info',
                icon: 'fa-calendar-day',
                text: 'Virada de dia detectada automaticamente: horário de saída e/ou retorno após 00:00 computados no dia seguinte.'
            });
        }

        if (withinTolerance) {
            alerts.push({
                type: 'info',
                icon: 'fa-scale-balanced',
                text: `Tolerância CLT (Art. 58 §1º): excedente de ${rawOvertime} min está dentro do limite de 10 minutos e não gera hora extra.`
            });
        }

        if (workedMinutes > 360 && totalPauseMinutes < 60) {
            alerts.push({
                type: 'warn',
                icon: 'fa-triangle-exclamation',
                text: `Intervalo (Art. 71 CLT): jornadas acima de 6h exigem repouso mínimo de 01:00h (pausas informadas: ${formatMinutesToHHMM(totalPauseMinutes)}).`
            });
        } else if (workedMinutes > 240 && workedMinutes <= 360 && totalPauseMinutes < 15) {
            alerts.push({
                type: 'warn',
                icon: 'fa-triangle-exclamation',
                text: `Intervalo (Art. 71 §1º CLT): jornadas entre 4h e 6h exigem repouso mínimo de 15 min (pausas informadas: ${formatMinutesToHHMM(totalPauseMinutes)}).`
            });
        }

        if (workedMinutes > 600 && !scale.isPlantao) {
            alerts.push({
                type: 'warn',
                icon: 'fa-hourglass-end',
                text: 'Limite diário (Art. 59 CLT): jornada trabalhada ultrapassou 10 horas no dia (8h padrão + 2h extras máximas previstas em regra geral).'
            });
        }

        if (noturnoEnabled && totalNightRealMin > 0) {
            const sumulaTxt = extraNightRealMin > 0
                ? ` Inclui reflexo de 20% sobre ${formatMinutesToHHMM(extraNightComputedMin)} extras noturnas (Súmula 60, II TST).`
                : '';
            alerts.push({
                type: 'purple',
                icon: 'fa-moon',
                text: `Adicional Noturno (Art. 73 CLT): ${formatMinutesToHHMM(totalNightRealMin)} reais entre 22h–05h equivalem a ${formatMinutesToHHMM(totalNightComputedMin)} com hora reduzida de 52m30s.${sumulaTxt}`
            });
        } else if (!noturnoEnabled && totalNightRealMin > 0) {
            alerts.push({
                type: 'info',
                icon: 'fa-moon',
                text: `Foram detectadas ${formatMinutesToHHMM(totalNightRealMin)} trabalhadas entre 22h e 05h. Ative o botão "Adicional Noturno" para incluir o cálculo de 20% + hora reduzida.`
            });
        }

        return {
            valid: true,
            rates,
            extraPct,
            noturnoEnabled,
            workedMinutes,
            totalPauseMinutes,
            targetMinutes,
            normalMinutes,
            extraMinutes,
            rawOvertime,
            withinTolerance,
            normalNightRealMin,
            extraNightRealMin,
            totalNightRealMin,
            normalNightComputedMin,
            extraNightComputedMin,
            totalNightComputedMin,
            normalPay,
            extraBasePay,
            nightPayNormal,
            nightPayExtra,
            nightPayTotal,
            totalDayPay,
            alerts
        };
    }

    // Exportar para testes automatizados / reutilização
    globalScope.CLTCalculator = {
        SCALES,
        NIGHT_FACTOR,
        parseMoney,
        parseTimeStr,
        formatMinutesToHHMM,
        formatCurrencyBR,
        calculateHourlyRates,
        calculateWorkday
    };

    // ─────────────────────────────────────────────────────────────────────────
    // CONTROLADOR DA INTERFACE (BROWSER)
    // ─────────────────────────────────────────────────────────────────────────
    if (typeof document === 'undefined') return;

    let _listenersBound = false;
    let _extraPauseCounter = 0;
    let _confirmedState = null;
    let _selectedDayType = 'segsex';

    function getCurrentUserId() {
        const u = globalScope.currentUser || (typeof currentUser !== 'undefined' ? currentUser : null);
        return (u && u.id) ? String(u.id) : null;
    }

    function getBaseStorageKey() {
        const uid = getCurrentUserId();
        return uid ? `${STORAGE_PREFIX}_${uid}` : null;
    }

    function loadSavedBaseConfig() {
        const key = getBaseStorageKey();
        if (!key) return null;
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function saveBaseConfig(cfg) {
        const key = getBaseStorageKey();
        if (!key) return;
        try {
            localStorage.setItem(key, JSON.stringify(cfg));
        } catch (e) {
            console.warn('[Calculadora] Falha ao salvar base salarial:', e);
        }
    }

    function getBaseInputs() {
        const salEl = document.getElementById('calc-salario');
        const escEl = document.getElementById('calc-escala');
        const divEl = document.getElementById('calc-divisor');
        const notEl = document.getElementById('calc-noturno-switch');

        const scaleKey = escEl && SCALES[escEl.value] ? escEl.value : '5x2_42';
        const scale = SCALES[scaleKey];
        const salary = parseMoney(salEl ? salEl.value : 0);
        const divVal = divEl ? parseInt(divEl.value, 10) : scale.divisor;
        const divisor = (divVal > 0 && divVal <= 360) ? divVal : scale.divisor;
        const noturnoEnabled = notEl ? !!notEl.checked : false;

        return { salary, scaleKey, divisor, noturnoEnabled };
    }

    function renderBaseCard() {
        const base = getBaseInputs();
        const rates = calculateHourlyRates(base.salary, base.scaleKey, base.divisor);

        const elNormal = document.getElementById('res-valor-normal');
        const el50     = document.getElementById('res-valor-50');
        const el100    = document.getElementById('res-valor-100');
        const elDiaria = document.getElementById('sum-carga-diaria');
        const elSem    = document.getElementById('sum-carga-semanal');
        const elDiv    = document.getElementById('sum-divisor');
        const warnBox  = document.getElementById('calc-salary-warning');

        if (elNormal) elNormal.textContent = formatCurrencyBR(rates.hourlyNormal);
        if (el50)     el50.textContent     = formatCurrencyBR(rates.hourly50);
        if (el100)    el100.textContent    = formatCurrencyBR(rates.hourly100);

        if (elDiaria) {
            elDiaria.textContent = rates.scale.hasSabadoSplit
                ? '08:00 (Seg–Sex) / 04:00 (Sáb)'
                : formatMinutesToHHMM(rates.scale.dailyMinutes);
        }
        if (elSem)    elSem.textContent    = `${rates.scale.weeklyHours}h/sem`;
        if (elDiv)    elDiv.textContent    = `${rates.divisor}h/mês`;

        const dayBox = document.getElementById('calc-6x1-day-box');
        if (dayBox) {
            dayBox.style.display = rates.scale.hasSabadoSplit ? 'flex' : 'none';
        }

        if (warnBox) {
            warnBox.style.display = rates.salary <= 0 ? 'flex' : 'none';
        }

        saveBaseConfig(base);
    }

    function collectPausesFromDOM() {
        const pauses = [];
        const p1 = document.getElementById('calc-pausa')?.value || '';
        const r1 = document.getElementById('calc-retorno')?.value || '';
        if (p1 || r1) {
            pauses.push({ pausa: p1, retorno: r1 });
        }

        document.querySelectorAll('.calc-extra-pause-row').forEach(row => {
            const p = row.querySelector('.extra-pausa-in')?.value || '';
            const r = row.querySelector('.extra-retorno-in')?.value || '';
            if (p || r) {
                pauses.push({ pausa: p, retorno: r });
            }
        });
        return pauses;
    }

    function addExtraPauseRow(pausaVal = '', retornoVal = '') {
        const container = document.getElementById('calc-extra-pauses');
        if (!container) return;
        _extraPauseCounter++;
        const idx = container.children.length + 2;

        const row = document.createElement('div');
        row.className = 'calc-extra-pause-row';
        row.dataset.pauseIndex = String(_extraPauseCounter);
        row.innerHTML = `
            <span class="calc-pause-badge"><i class="fa-solid fa-mug-hot"></i> Pausa ${idx}</span>
            <div class="calc-pause-pair">
                <label>Pausa</label>
                <input type="time" class="calc-time-input t-pausa extra-pausa-in" value="${pausaVal}">
            </div>
            <div class="calc-pause-pair">
                <label>Retorno</label>
                <input type="time" class="calc-time-input t-retorno extra-retorno-in" value="${retornoVal}">
            </div>
            <button type="button" class="calc-btn-remove-pause" title="Remover esta pausa">
                <i class="fa-solid fa-trash-can"></i>
            </button>
        `;

        row.querySelector('.extra-pausa-in').addEventListener('input', handleLiveCalculation);
        row.querySelector('.extra-retorno-in').addEventListener('input', handleLiveCalculation);
        row.querySelector('.calc-btn-remove-pause').addEventListener('click', () => {
            row.remove();
            renumberExtraPauses();
            handleLiveCalculation();
        });

        container.appendChild(row);
    }

    function renumberExtraPauses() {
        const rows = document.querySelectorAll('#calc-extra-pauses .calc-extra-pause-row');
        rows.forEach((row, i) => {
            const badge = row.querySelector('.calc-pause-badge');
            if (badge) {
                badge.innerHTML = `<i class="fa-solid fa-mug-hot"></i> Pausa ${i + 2}`;
            }
        });
    }

    function renderWorkdayResult(res, modeLabel, isConfirmed) {
        const statusEl = document.getElementById('calc-result-status');
        const outTrab  = document.getElementById('out-horas-trabalhadas');
        const outTrabS = document.getElementById('out-horas-trabalhadas-sub');
        const outExt   = document.getElementById('out-horas-extras');
        const outExtS  = document.getElementById('out-horas-extras-sub');
        const outValE  = document.getElementById('out-valor-extra');
        const outValES = document.getElementById('out-valor-extra-sub');
        const outValN  = document.getElementById('out-valor-noturno');
        const outValNS = document.getElementById('out-valor-noturno-sub');
        const outTotD  = document.getElementById('out-total-detalhe');
        const outTotG  = document.getElementById('out-total-geral');
        const alertsEl = document.getElementById('calc-alerts-list');

        if (!res || !res.valid) {
            const base = getBaseInputs();
            const scale = SCALES[base.scaleKey] || SCALES['5x2_42'];
            const targetMin = getScaleDailyMinutes(scale, _selectedDayType);
            if (statusEl) {
                statusEl.textContent = 'Aguardando horários';
                statusEl.className = 'calc-status-chip';
            }
            if (outTrab)  outTrab.textContent = '00:00';
            if (outTrabS) outTrabS.textContent = 'Pausas descontadas: 00:00';
            if (outExt)   outExt.textContent = '00:00';
            if (outExtS)  outExtS.textContent = `Meta da escala: ${formatMinutesToHHMM(targetMin)}`;
            if (outValE)  outValE.textContent = 'R$ 0,00';
            if (outValES) outValES.textContent = `Alíquota: ${document.getElementById('calc-tipo-extra')?.value || '50'}%`;
            if (outValN)  outValN.textContent = 'R$ 0,00';
            if (outValNS) outValNS.textContent = base.noturnoEnabled ? 'Ativado (00:00 noturnas)' : 'Desativado';
            if (outTotD)  outTotD.textContent = 'Informe Início e Fim para apurar os valores proporcionais do dia.';
            if (outTotG)  outTotG.textContent = 'R$ 0,00';
            if (alertsEl) alertsEl.innerHTML = '';
            return;
        }

        if (statusEl) {
            statusEl.textContent = modeLabel;
            statusEl.className = `calc-status-chip ${isConfirmed ? 'is-confirmed' : 'is-live'}`;
        }

        if (outTrab)  outTrab.textContent = formatMinutesToHHMM(res.workedMinutes);
        if (outTrabS) {
            outTrabS.textContent = `Normais: ${formatMinutesToHHMM(res.normalMinutes)} • Pausas: ${formatMinutesToHHMM(res.totalPauseMinutes)}`;
        }

        if (outExt)  outExt.textContent = formatMinutesToHHMM(res.extraMinutes);
        if (outExtS) {
            outExtS.textContent = res.withinTolerance
                ? `Meta: ${formatMinutesToHHMM(res.targetMinutes)} (tolerância ≤10 min)`
                : `Meta da escala: ${formatMinutesToHHMM(res.targetMinutes)}`;
        }

        if (outValE)  outValE.textContent = formatCurrencyBR(res.extraBasePay);
        if (outValES) {
            const unitExtra = res.extraPct === 100 ? res.rates.hourly100 : res.rates.hourly50;
            outValES.textContent = `${res.extraPct}% • Hora extra: ${formatCurrencyBR(unitExtra)}`;
        }

        if (outValN)  outValN.textContent = formatCurrencyBR(res.nightPayTotal);
        if (outValNS) {
            if (!res.noturnoEnabled) {
                outValNS.textContent = 'Desativado';
            } else if (res.totalNightRealMin > 0) {
                outValNS.textContent = `${formatMinutesToHHMM(res.totalNightRealMin)} reais → ${formatMinutesToHHMM(res.totalNightComputedMin)} comp.`;
            } else {
                outValNS.textContent = 'Ativado (00:00 entre 22h–05h)';
            }
        }

        if (outTotD) {
            outTotD.textContent = `Normais (${formatCurrencyBR(res.normalPay)}) + Extras (${formatCurrencyBR(res.extraBasePay)}) + Noturno (${formatCurrencyBR(res.nightPayTotal)})`;
        }
        if (outTotG) outTotG.textContent = formatCurrencyBR(res.totalDayPay);

        if (alertsEl) {
            alertsEl.innerHTML = res.alerts.map(a => `
                <div class="calc-alert-item alert-${a.type}">
                    <i class="fa-solid ${a.icon}"></i>
                    <span>${a.text}</span>
                </div>
            `).join('');
        }
    }

    function readWorkdayPayloadFromDOM() {
        const base = getBaseInputs();
        return {
            salary: base.salary,
            scaleKey: base.scaleKey,
            divisor: base.divisor,
            dayType: _selectedDayType,
            noturnoEnabled: base.noturnoEnabled,
            inicio: document.getElementById('calc-inicio')?.value || '',
            fim: document.getElementById('calc-fim')?.value || '',
            extraType: document.getElementById('calc-tipo-extra')?.value || '50',
            pauses: collectPausesFromDOM()
        };
    }

    function handleLiveCalculation() {
        const payload = readWorkdayPayloadFromDOM();
        const res = calculateWorkday(payload);

        if (res.valid) {
            renderWorkdayResult(res, 'Cálculo automático ao vivo', false);
        } else if (_confirmedState) {
            // Mantém o resultado confirmado fixo enquanto o usuário ainda não preencheu o próximo par Início+Fim
            const base = getBaseInputs();
            const updatedConfirmed = calculateWorkday({
                ..._confirmedState,
                salary: base.salary,
                scaleKey: base.scaleKey,
                divisor: base.divisor,
                dayType: _selectedDayType,
                noturnoEnabled: base.noturnoEnabled,
                extraType: document.getElementById('calc-tipo-extra')?.value || _confirmedState.extraType
            });
            renderWorkdayResult(updatedConfirmed, _confirmedState.badgeText, true);
        } else {
            renderWorkdayResult(null);
        }
    }

    function clearWorkdayInputsOnly() {
        const ids = ['calc-inicio', 'calc-pausa', 'calc-retorno', 'calc-fim'];
        ids.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        const extraContainer = document.getElementById('calc-extra-pauses');
        if (extraContainer) extraContainer.innerHTML = '';
    }

    function confirmAndClearInputs() {
        const payload = readWorkdayPayloadFromDOM();
        if (!payload.inicio || !payload.fim) {
            if (typeof globalScope.showToast === 'function') {
                globalScope.showToast('Informe os horários de Início e Fim para calcular.', 'warning');
            }
            const targetFocus = !payload.inicio
                ? document.getElementById('calc-inicio')
                : document.getElementById('calc-fim');
            if (targetFocus) targetFocus.focus();
            return;
        }

        const res = calculateWorkday(payload);
        if (!res.valid) return;

        const nowTime = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        const badgeText = `Calculado às ${nowTime} • Campos limpos`;

        _confirmedState = {
            ...payload,
            badgeText
        };

        renderWorkdayResult(res, badgeText, true);
        clearWorkdayInputsOnly();

        if (typeof globalScope.showToast === 'function') {
            globalScope.showToast('Cálculo concluído e campos limpos para nova simulação!', 'success');
        }
    }

    function clearAllWorkdayAndResult() {
        _confirmedState = null;
        clearWorkdayInputsOnly();
        renderWorkdayResult(null);
        if (typeof globalScope.showToast === 'function') {
            globalScope.showToast('Resultado zerado.', 'info');
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // EXPORTAÇÃO DE RELATÓRIOS (PDF E EXCEL)
    // ─────────────────────────────────────────────────────────────────────────

    function getExportFileStamp() {
        const d = new Date();
        const pad = n => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
    }

    function getActiveExportSnapshot() {
        const base = getBaseInputs();
        const livePayload = readWorkdayPayloadFromDOM();
        const liveRes = calculateWorkday(livePayload);

        let workdayPayload = null;
        let workdayResult = null;
        let originLabel = 'Apenas Base Salarial (nenhuma jornada informada)';

        if (liveRes.valid) {
            workdayPayload = livePayload;
            workdayResult = liveRes;
            originLabel = 'Cálculo automático ao vivo';
        } else if (_confirmedState) {
            workdayPayload = {
                ..._confirmedState,
                salary: base.salary,
                scaleKey: base.scaleKey,
                divisor: base.divisor,
                dayType: _selectedDayType,
                noturnoEnabled: base.noturnoEnabled,
                extraType: document.getElementById('calc-tipo-extra')?.value || _confirmedState.extraType
            };
            const confRes = calculateWorkday(workdayPayload);
            if (confRes.valid) {
                workdayResult = confRes;
                originLabel = _confirmedState.badgeText || 'Cálculo confirmado';
            }
        }

        const rates = calculateHourlyRates(base.salary, base.scaleKey, base.divisor);
        const u = globalScope.currentUser || (typeof currentUser !== 'undefined' ? currentUser : null);
        const emittedAt = new Date().toLocaleString('pt-BR');

        const pausesList = workdayPayload && Array.isArray(workdayPayload.pauses)
            ? workdayPayload.pauses.filter(p => (p.pausa || '').trim() && (p.retorno || '').trim())
            : [];

        const dayTypeLabel = rates.scale.hasSabadoSplit
            ? ((workdayPayload?.dayType || _selectedDayType) === 'sabado' ? 'Sábado (04:00)' : 'Segunda a Sexta (08:00)')
            : '-';

        const dailyLoadLabel = rates.scale.hasSabadoSplit
            ? '08:00 (Seg–Sex) / 04:00 (Sáb)'
            : formatMinutesToHHMM(rates.scale.dailyMinutes);

        return {
            emittedAt,
            originLabel,
            user: {
                name: u?.name || 'Usuário',
                email: u?.email || '-',
                role: u?.role === 'admin' ? 'Administrador' : (u?.role || 'Funcionário')
            },
            base,
            rates,
            dailyLoadLabel,
            dayTypeLabel,
            pausesList,
            workdayPayload,
            workdayResult
        };
    }

    function buildExportSections(snap) {
        const { emittedAt, originLabel, user, base, rates, dailyLoadLabel, dayTypeLabel, pausesList, workdayPayload, workdayResult } = snap;

        const baseRows = [
            ['Salário Mensal Bruto', formatCurrencyBR(rates.salary)],
            ['Escala de Trabalho', rates.scale.label],
            ['Carga Horária Diária', dailyLoadLabel],
            ['Carga Horária Semanal', `${rates.scale.weeklyHours}h/semana`],
            ['Divisor Mensal Utilizado', `${rates.divisor}h/mês`],
            ['Valor da Hora Normal', formatCurrencyBR(rates.hourlyNormal)],
            ['Valor da Hora Extra 50%', formatCurrencyBR(rates.hourly50)],
            ['Valor da Hora Extra 100%', formatCurrencyBR(rates.hourly100)]
        ];

        const paramRows = [];
        const resultRows = [];
        const alertRows = [];

        if (workdayResult && workdayPayload) {
            const pausesSummary = pausesList.length > 0
                ? pausesList.map((p, i) => `Pausa ${i + 1}: ${p.pausa} às ${p.retorno}`).join(' | ')
                : 'Sem pausas registradas';

            paramRows.push(
                ['Origem da Apuração', originLabel],
                ['Horário de Início', workdayPayload.inicio || '-'],
                ['Horário de Fim', workdayPayload.fim || '-'],
                ['Pausas Informadas', pausesSummary],
                ['Total de Pausas Descontadas', formatMinutesToHHMM(workdayResult.totalPauseMinutes)],
                ['Alíquota de Hora Extra', `${workdayResult.extraPct}%`],
                ['Adicional Noturno (22h–05h)', workdayResult.noturnoEnabled ? 'Ativado (+20% e hora 52m30s)' : 'Desativado']
            );
            if (rates.scale.hasSabadoSplit) {
                paramRows.push(['Dia da Semana (6×1 — 44h)', dayTypeLabel]);
            }

            const unitExtra = workdayResult.extraPct === 100 ? workdayResult.rates.hourly100 : workdayResult.rates.hourly50;
            const tolLabel = workdayResult.withinTolerance
                ? `Sim (excedente de ${workdayResult.rawOvertime} min ≤ 10 min)`
                : 'Não';

            resultRows.push(
                ['Horas Trabalhadas (Líquidas)', formatMinutesToHHMM(workdayResult.workedMinutes)],
                ['Horas Normais Apuradas', formatMinutesToHHMM(workdayResult.normalMinutes)],
                ['Meta Diária da Escala', formatMinutesToHHMM(workdayResult.targetMinutes)],
                ['Horas Extras Apuradas', formatMinutesToHHMM(workdayResult.extraMinutes)],
                ['Tolerância CLT (Art. 58 §1º)', tolLabel],
                ['Valor Unitário da Hora Extra', formatCurrencyBR(unitExtra)],
                ['Valor das Horas Normais', formatCurrencyBR(workdayResult.normalPay)],
                ['Valor das Horas Extras', formatCurrencyBR(workdayResult.extraBasePay)],
                ['Horas Noturnas Reais (22h–05h)', formatMinutesToHHMM(workdayResult.totalNightRealMin)],
                ['Horas Noturnas Computadas (52m30s)', formatMinutesToHHMM(workdayResult.totalNightComputedMin)],
                ['Adicional Noturno — Horas Normais (20%)', formatCurrencyBR(workdayResult.nightPayNormal)],
                ['Adicional Noturno — Horas Extras (20% / Súmula 60 II)', formatCurrencyBR(workdayResult.nightPayExtra)],
                ['Total Adicional Noturno', formatCurrencyBR(workdayResult.nightPayTotal)],
                ['TOTAL A RECEBER NO DIA (Normais + Extras + Noturno)', formatCurrencyBR(workdayResult.totalDayPay)]
            );

            if (workdayResult.alerts && workdayResult.alerts.length > 0) {
                workdayResult.alerts.forEach(a => alertRows.push([a.text]));
            } else {
                alertRows.push(['Nenhum aviso ou pendência de conformidade CLT para esta simulação.']);
            }
        }

        const scaleComparisonRows = Object.values(SCALES).map(sc => {
            const r = calculateHourlyRates(base.salary, sc.key, sc.divisor);
            const dailyStr = sc.hasSabadoSplit ? '08:00 / 04:00 (Sáb)' : formatMinutesToHHMM(sc.dailyMinutes);
            return [
                sc.label,
                dailyStr,
                `${sc.weeklyHours}h/sem`,
                sc.divisor,
                Number(r.hourlyNormal.toFixed(2)),
                Number(r.hourly50.toFixed(2)),
                Number(r.hourly100.toFixed(2))
            ];
        });

        return {
            emittedAt,
            user,
            baseRows,
            paramRows,
            resultRows,
            alertRows,
            scaleComparisonRows
        };
    }

    function notifyExport(msg, type) {
        if (typeof globalScope.showToast === 'function') {
            globalScope.showToast(msg, type);
        }
    }

    function exportCalcToPDF() {
        const jsPDFCtor = globalScope.jspdf && globalScope.jspdf.jsPDF;
        if (!jsPDFCtor) {
            notifyExport('Biblioteca de PDF não carregada. Recarregue a página com internet.', 'error');
            return;
        }

        const snap = getActiveExportSnapshot();
        if (snap.rates.salary <= 0 && !snap.workdayResult) {
            notifyExport('Informe um salário ou horários antes de exportar o relatório.', 'warning');
            return;
        }

        const sections = buildExportSections(snap);
        const doc = new jsPDFCtor({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 14;

        // Cabeçalho visual
        doc.setFillColor(0, 102, 204);
        doc.rect(0, 0, pageWidth, 28, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(15);
        doc.text('Relatório — Calculadora de Horas (CLT)', margin, 12);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.text('Simulação de horas trabalhadas, extras, adicional noturno e comparativo de escala', margin, 19);
        doc.text(`Emitido em: ${sections.emittedAt}`, pageWidth - margin, 12, { align: 'right' });
        doc.text(`Usuário: ${sections.user.name} (${sections.user.role})`, pageWidth - margin, 19, { align: 'right' });

        let y = 35;

        const addSectionTable = (title, head, body, headerColor, opts = {}) => {
            if (y > pageHeight - 40) {
                doc.addPage();
                y = 18;
            }
            doc.setTextColor(30, 41, 59);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.text(title, margin, y);
            y += 3;

            doc.autoTable({
                startY: y,
                margin: { left: margin, right: margin },
                head: [head],
                body: body,
                theme: 'grid',
                styles: {
                    fontSize: 9,
                    cellPadding: 2.8,
                    textColor: [30, 41, 59],
                    lineColor: [203, 213, 225],
                    lineWidth: 0.2
                },
                headStyles: {
                    fillColor: headerColor,
                    textColor: [255, 255, 255],
                    fontStyle: 'bold'
                },
                columnStyles: opts.columnStyles || {
                    0: { cellWidth: 85, fontStyle: 'bold' },
                    1: { cellWidth: 'auto' }
                },
                didParseCell: opts.didParseCell || undefined
            });
            y = doc.lastAutoTable.finalY + 9;
        };

        // 1. Base Salarial
        addSectionTable(
            '1. Base Salarial e Escala de Trabalho',
            ['Informação', 'Valor'],
            sections.baseRows,
            [0, 102, 204]
        );

        // 2 e 3. Jornada Apurada (quando disponível)
        if (sections.paramRows.length > 0 && sections.resultRows.length > 0) {
            addSectionTable(
                '2. Parâmetros da Jornada e Pausas',
                ['Parâmetro', 'Detalhe'],
                sections.paramRows,
                [51, 65, 85]
            );

            addSectionTable(
                '3. Resultado Apurado (CLT)',
                ['Indicador', 'Apuração'],
                sections.resultRows,
                [22, 163, 74],
                {
                    didParseCell: (data) => {
                        if (data.section === 'body' && data.row.index === sections.resultRows.length - 1) {
                            data.cell.styles.fillColor = [220, 252, 231];
                            data.cell.styles.textColor = [20, 83, 45];
                            data.cell.styles.fontStyle = 'bold';
                            data.cell.styles.fontSize = 10;
                        }
                    }
                }
            );

            addSectionTable(
                '4. Avisos e Conformidade CLT',
                ['Observação'],
                sections.alertRows,
                [124, 58, 237],
                {
                    columnStyles: { 0: { cellWidth: 'auto', fontStyle: 'normal' } }
                }
            );
        } else {
            doc.setTextColor(100, 116, 139);
            doc.setFont('helvetica', 'italic');
            doc.setFontSize(9.5);
            doc.text('Observação: nenhuma jornada (Início e Fim) foi informada até o momento. Apenas a base salarial e valores por hora foram exportados.', margin, y, { maxWidth: pageWidth - margin * 2 });
        }

        // Rodapé em todas as páginas
        const totalPages = doc.internal.getNumberOfPages();
        for (let p = 1; p <= totalPages; p++) {
            doc.setPage(p);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.5);
            doc.setTextColor(100, 116, 139);
            doc.text(
                'Simulação informativa baseada na CLT, EC 141/2026, Decreto 13.173/2026 e Súmula 60, II do TST.',
                margin,
                pageHeight - 8
            );
            doc.text(`Página ${p} de ${totalPages}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
        }

        const filename = `relatorio_calculadora_horas_${getExportFileStamp()}.pdf`;
        doc.save(filename);
        notifyExport('Relatório em PDF exportado com sucesso!', 'success');
    }

    function exportCalcToExcel() {
        const XLSXLib = globalScope.XLSX;
        if (!XLSXLib || !XLSXLib.utils) {
            notifyExport('Biblioteca de Excel não carregada. Recarregue a página com internet.', 'error');
            return;
        }

        const snap = getActiveExportSnapshot();
        if (snap.rates.salary <= 0 && !snap.workdayResult) {
            notifyExport('Informe um salário ou horários antes de exportar o relatório.', 'warning');
            return;
        }

        const sections = buildExportSections(snap);
        const wb = XLSXLib.utils.book_new();

        // Aba 1: Relatório Completo
        const sheetRows = [
            ['RELATÓRIO — CALCULADORA DE HORAS E EXTRAS (CLT)'],
            ['Emitido em:', sections.emittedAt],
            ['Usuário:', `${sections.user.name} (${sections.user.role})`],
            ['E-mail:', sections.user.email],
            [],
            ['1. BASE SALARIAL E ESCALA DE TRABALHO'],
            ['Informação', 'Valor'],
            ...sections.baseRows
        ];

        if (sections.paramRows.length > 0 && sections.resultRows.length > 0) {
            sheetRows.push(
                [],
                ['2. PARÂMETROS DA JORNADA E PAUSAS'],
                ['Parâmetro', 'Detalhe'],
                ...sections.paramRows,
                [],
                ['3. RESULTADO APURADO (CLT)'],
                ['Indicador', 'Apuração'],
                ...sections.resultRows,
                [],
                ['4. AVISOS E CONFORMIDADE CLT'],
                ['Observação'],
                ...sections.alertRows
            );
        } else {
            sheetRows.push(
                [],
                ['Observação: nenhuma jornada (Início e Fim) foi informada até o momento. Apenas a base salarial e valores por hora foram exportados.']
            );
        }

        const ws1 = XLSXLib.utils.aoa_to_sheet(sheetRows);
        ws1['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 1 } }];
        ws1['!cols'] = [{ wch: 46 }, { wch: 62 }];
        XLSXLib.utils.book_append_sheet(wb, ws1, 'Relatório Completo');

        // Aba 2: Comparativo de Valores por Hora em todas as escalas
        const compRows = [
            ['COMPARATIVO DE VALORES POR HORA — TODAS AS ESCALAS'],
            ['Salário Mensal Base:', formatCurrencyBR(snap.rates.salary)],
            [],
            ['Escala de Trabalho', 'Carga Diária', 'Carga Semanal', 'Divisor (h)', 'Hora Normal (R$)', 'Hora Extra 50% (R$)', 'Hora Extra 100% (R$)'],
            ...sections.scaleComparisonRows
        ];
        const ws2 = XLSXLib.utils.aoa_to_sheet(compRows);
        ws2['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 6 } }];
        ws2['!cols'] = [
            { wch: 52 },
            { wch: 20 },
            { wch: 15 },
            { wch: 12 },
            { wch: 18 },
            { wch: 20 },
            { wch: 21 }
        ];
        XLSXLib.utils.book_append_sheet(wb, ws2, 'Valores por Hora');

        const filename = `relatorio_calculadora_horas_${getExportFileStamp()}.xlsx`;
        XLSXLib.writeFile(wb, filename);
        notifyExport('Relatório em Excel exportado com sucesso!', 'success');
    }

    function bindEvents() {
        if (_listenersBound) return;
        _listenersBound = true;

        const salEl  = document.getElementById('calc-salario');
        const escEl  = document.getElementById('calc-escala');
        const divEl  = document.getElementById('calc-divisor');
        const btnRst = document.getElementById('btn-reset-divisor');

        if (salEl) {
            salEl.addEventListener('input', () => {
                renderBaseCard();
                handleLiveCalculation();
            });
        }

        if (escEl) {
            escEl.addEventListener('change', () => {
                const scale = SCALES[escEl.value] || SCALES['5x2_42'];
                if (divEl) divEl.value = scale.divisor;
                renderBaseCard();
                handleLiveCalculation();
            });
        }

        if (divEl) {
            divEl.addEventListener('input', () => {
                renderBaseCard();
                handleLiveCalculation();
            });
        }

        if (btnRst) {
            btnRst.addEventListener('click', () => {
                const scale = SCALES[escEl?.value] || SCALES['5x2_42'];
                if (divEl) divEl.value = scale.divisor;
                renderBaseCard();
                handleLiveCalculation();
                if (typeof globalScope.showToast === 'function') {
                    globalScope.showToast(`Divisor restaurado para ${scale.divisor}h (padrão da escala).`, 'info');
                }
            });
        }

        ['calc-inicio', 'calc-pausa', 'calc-retorno', 'calc-fim'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('input', handleLiveCalculation);
        });

        const tipoExtraEl = document.getElementById('calc-tipo-extra');
        if (tipoExtraEl) tipoExtraEl.addEventListener('change', handleLiveCalculation);

        const noturnoEl = document.getElementById('calc-noturno-switch');
        if (noturnoEl) {
            noturnoEl.addEventListener('change', () => {
                renderBaseCard();
                handleLiveCalculation();
            });
        }

        const btnAddPause = document.getElementById('btn-add-extra-pause');
        if (btnAddPause) {
            btnAddPause.addEventListener('click', () => addExtraPauseRow());
        }

        const btnConfirm = document.getElementById('btn-calc-confirmar');
        if (btnConfirm) {
            btnConfirm.addEventListener('click', confirmAndClearInputs);
        }

        const btnClearAll = document.getElementById('btn-calc-limpar-tudo');
        if (btnClearAll) {
            btnClearAll.addEventListener('click', clearAllWorkdayAndResult);
        }

        const btnExportPdf = document.getElementById('btn-calc-export-pdf');
        if (btnExportPdf) {
            btnExportPdf.addEventListener('click', exportCalcToPDF);
        }

        const btnExportExcel = document.getElementById('btn-calc-export-excel');
        if (btnExportExcel) {
            btnExportExcel.addEventListener('click', exportCalcToExcel);
        }

        document.querySelectorAll('.calc-day-pill').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.calc-day-pill').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                _selectedDayType = btn.dataset.daytype || 'segsex';
                handleLiveCalculation();
            });
        });
    }

    globalScope.initCalculadoraHorasScreen = function () {
        if (!getCurrentUserId()) {
            globalScope.location.href = 'login.html';
            return;
        }

        const saved = loadSavedBaseConfig();
        const salEl = document.getElementById('calc-salario');
        const escEl = document.getElementById('calc-escala');
        const divEl = document.getElementById('calc-divisor');
        const notEl = document.getElementById('calc-noturno-switch');

        if (saved) {
            // Migração automática das escalas legadas que foram substituídas (5x2_44 -> 5x2_42, etc.)
            const migratedKey = LEGACY_SCALE_MAP[saved.scaleKey] || saved.scaleKey;
            const scaleObj = SCALES[migratedKey] || SCALES['5x2_42'];
            const wasMigrated = Boolean(LEGACY_SCALE_MAP[saved.scaleKey]);

            if (salEl && saved.salary > 0) {
                salEl.value = Number(saved.salary).toFixed(2).replace('.', ',');
            }
            if (escEl && migratedKey && SCALES[migratedKey]) {
                escEl.value = migratedKey;
            }
            if (divEl) {
                if (wasMigrated || !(saved.divisor > 0)) {
                    divEl.value = scaleObj.divisor;
                } else {
                    divEl.value = saved.divisor;
                }
            }
            if (notEl && saved.noturnoEnabled !== undefined) {
                notEl.checked = !!saved.noturnoEnabled;
            }
        } else if (escEl && divEl) {
            const scale = SCALES[escEl.value] || SCALES['5x2_42'];
            divEl.value = scale.divisor;
        }

        bindEvents();
        renderBaseCard();
        renderWorkdayResult(null);
    };
})(typeof window !== 'undefined' ? window : globalThis);
