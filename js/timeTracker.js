// js/timeTracker.js

let editingRecordId           = null;
let currentDayRecordId        = null;
let currentDayCompletedRecord = null;
let currentDayPartialRecord   = null;
let flexPausaCount            = 0; // counter for unique IDs in flex mode
let simpleExtraPausaCount     = 0; // counter for extra pauses in standard mode
let _isSavingPonto            = false;
let _lastAutoSaveTimestamp    = 0;
let _saidaBlurTimer           = null;

// Helper to clear time inputs automatically
function clearTimeInputs(keepSummary = false) {
    if (editingRecordId) return; // Não limpa em modo de edição
    ['ponto-entrada', 'ponto-pausa', 'ponto-retorno', 'ponto-saida'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.value = '';
            delete el.dataset.lastManualAutoSaved;
        }
    });
    // Limpa pausas flexíveis
    const container = document.getElementById('pausas-flexiveis-container');
    if (container) {
        container.innerHTML = '';
        flexPausaCount = 0;
    }
    // Limpa pausas extras do bloco padrão
    const extraContainer = document.getElementById('pausas-extras-container');
    if (extraContainer) {
        extraContainer.innerHTML = '';
        simpleExtraPausaCount = 0;
    }
    if (!keepSummary) {
        updateDayStatusBanner(null, null);
        const cards = document.getElementById('resultados-dia-cards');
        if (cards) cards.style.display = 'none';
    }
}

function resetInputsReadyForNextRecord(keepSummary = true) {
    if (editingRecordId) return;
    clearTimeInputs(keepSummary);
    const jornadaAtual = document.getElementById('ponto-jornada')?.value;
    if (jornadaAtual === '7h20flex' && typeof addFlexPausa === 'function') {
        addFlexPausa('', '');
    }
}

function notifyExistingCompletedDay(completedRec) {
    const rec = completedRec || currentDayCompletedRecord;
    resetInputsReadyForNextRecord(true);
    if (rec) {
        const calc = calculateDay(rec);
        updateDayStatusBanner(rec, calc, { alreadyExistsNotice: true });
        showDayResultCards(calc);
    }
    showToast('Já existe registro finalizado neste dia. Só é possível editar o registro existente.', 'warning');
}

function getTodayLocalDateStr() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function fillPontoDataToday(pontoData) {
    if (!pontoData) return;
    pontoData.value = getTodayLocalDateStr();
    if (typeof pontoData.__pontoSyncDisplay === 'function') {
        pontoData.__pontoSyncDisplay();
    }
}

// Pre-fill Date
document.addEventListener('DOMContentLoaded', () => {
    const pontoData = document.getElementById('ponto-data');
    if (pontoData) {
        fillPontoDataToday(pontoData);
        pontoData.addEventListener('change', async (e) => {
            if (editingRecordId) return;
            await loadDayRecordForDate(e.target.value);
        });
    }
});

const SELECTED_JORNADA_KEY_PREFIX = 'ponto_selected_jornada_';

function getSavedJornadaKey() {
    const uid = (currentUser && currentUser.id) ? String(currentUser.id) : null;
    return uid ? `${SELECTED_JORNADA_KEY_PREFIX}${uid}` : null;
}

function getPersistedJornada() {
    const key = getSavedJornadaKey();
    if (!key) return null;
    try {
        return localStorage.getItem(key) || null;
    } catch (_) {
        return null;
    }
}

function savePersistedJornada(jornadaValue) {
    const key = getSavedJornadaKey();
    if (!key || !jornadaValue) return;
    try {
        localStorage.setItem(key, String(jornadaValue));
    } catch (_) {}
}

window.initTimeTrackerDefaults = async function() {
    if (!currentUser) return;
    if (typeof window.applyJornadaLabelsToDOM === 'function') {
        window.applyJornadaLabelsToDOM();
    }
    const pontoJornada = document.getElementById('ponto-jornada');
    const pontoTipoExtra = document.getElementById('ponto-tipo-extra');
    
    if (pontoJornada) {
        const saved = getPersistedJornada();
        const hasOption = (val) => val && Array.from(pontoJornada.options).some(opt => opt.value === val);
        const preferred = hasOption(saved)
            ? saved
            : (hasOption(currentUser.hourType) ? currentUser.hourType : pontoJornada.value);

        if (preferred) {
            pontoJornada.value = preferred;
            pontoJornada.dispatchEvent(new Event('change'));
        }
    }
    if (pontoTipoExtra && currentUser.overtimeType) {
        pontoTipoExtra.value = currentUser.overtimeType;
    }

    // Verificar se estamos em modo de edição via URL ?editId=UUID
    const params = new URLSearchParams(window.location.search);
    const editId = params.get('editId');
    if (editId) {
        // UUID é string — NÃO usar parseInt
        await loadRecordForEdit(editId);
    } else {
        const pontoData = document.getElementById('ponto-data');
        if (pontoData && !pontoData.value) {
            fillPontoDataToday(pontoData);
        }
        if (pontoData && pontoData.value) {
            await loadDayRecordForDate(pontoData.value);
        }
    }
};

function populatePausesInDOM(record) {
    const jornada = record.jornada || '8h';
    const rawList = (Array.isArray(record.pausas) && record.pausas.length > 0)
        ? record.pausas
        : ((record.pausa || record.retorno) ? [{ pausa: record.pausa || '', retorno: record.retorno || '' }] : []);

    if (jornada === '7h20flex') {
        const container = document.getElementById('pausas-flexiveis-container');
        if (container) {
            container.innerHTML = '';
            flexPausaCount = 0;
        }
        if (rawList.length > 0) {
            rawList.forEach(p => addFlexPausa(p.pausa || '', p.retorno || ''));
        } else {
            addFlexPausa('', '');
        }
    } else {
        const pausaEl   = document.getElementById('ponto-pausa');
        const retornoEl = document.getElementById('ponto-retorno');
        const extraContainer = document.getElementById('pausas-extras-container');
        if (extraContainer) {
            extraContainer.innerHTML = '';
            simpleExtraPausaCount = 0;
        }

        const first = rawList[0] || {};
        if (pausaEl)   pausaEl.value   = first.pausa   || record.pausa   || '';
        if (retornoEl) retornoEl.value = first.retorno || record.retorno || '';

        if (rawList.length > 1) {
            for (let i = 1; i < rawList.length; i++) {
                addSimpleExtraPausa(rawList[i].pausa || '', rawList[i].retorno || '');
            }
        }
    }
}

async function loadDayRecordForDate(dateStr) {
    if (!currentUser || !dateStr || editingRecordId) return;
    try {
        const dayRecords = await db.timeRecords
            .where({ userId: currentUser.id, date: dateStr })
            .toArray();

        const completed = Array.isArray(dayRecords)
            ? dayRecords.find(r => r && r.entrada && r.saida)
            : null;
        const existing = completed || (Array.isArray(dayRecords) ? dayRecords[0] : null);

        if (!existing) {
            currentDayRecordId = null;
            currentDayCompletedRecord = null;
            currentDayPartialRecord = null;
            clearTimeInputs(false);
            const jornadaAtual = document.getElementById('ponto-jornada')?.value;
            if (jornadaAtual === '7h20flex' && typeof addFlexPausa === 'function') {
                addFlexPausa('', '');
            }
            return;
        }

        const jornadaEl   = document.getElementById('ponto-jornada');
        const tipoExtraEl = document.getElementById('ponto-tipo-extra');
        const entradaEl   = document.getElementById('ponto-entrada');
        const saidaEl     = document.getElementById('ponto-saida');

        if (jornadaEl && existing.jornada) {
            jornadaEl.value = existing.jornada;
            jornadaEl.dispatchEvent(new Event('change'));
        }
        if (tipoExtraEl && existing.tipoExtra) tipoExtraEl.value = existing.tipoExtra;

        const calc = calculateDay(existing);

        // Se o dia já está finalizado (Entrada + Saída), mantém todos os inputs limpos e bloqueia novo registro duplicado
        if (existing.entrada && existing.saida) {
            currentDayRecordId = null;
            currentDayCompletedRecord = existing;
            currentDayPartialRecord = null;
            resetInputsReadyForNextRecord(true);
            updateDayStatusBanner(existing, calc, { alreadyExistsNotice: true });
            showDayResultCards(calc);
            return;
        }

        // Registro parcial em andamento: carrega os horários parciais para permitir concluir o dia
        currentDayRecordId = existing.id;
        currentDayCompletedRecord = null;
        currentDayPartialRecord = existing;

        if (entradaEl) entradaEl.value = existing.entrada || '';
        if (saidaEl)   saidaEl.value   = existing.saida   || '';

        populatePausesInDOM(existing);
        updateDayStatusBanner(existing, calc);

        const cards = document.getElementById('resultados-dia-cards');
        if (cards) cards.style.display = 'none';
    } catch (e) {
        console.warn('[Ponto] Aviso ao carregar registro do dia:', e);
    }
}

async function loadRecordForEdit(id) {
    try {
        const record = await db.timeRecords.get(id);
        if (!record) {
            showToast('Registro não encontrado.', 'error');
            return;
        }
        editingRecordId = id;

        // Preencher os campos
        const dataEl      = document.getElementById('ponto-data');
        const jornadaEl   = document.getElementById('ponto-jornada');
        const tipoExtraEl = document.getElementById('ponto-tipo-extra');
        const entradaEl   = document.getElementById('ponto-entrada');
        const pausaEl     = document.getElementById('ponto-pausa');
        const retornoEl   = document.getElementById('ponto-retorno');
        const saidaEl     = document.getElementById('ponto-saida');

        if (dataEl)      dataEl.value      = record.date  || '';
        if (jornadaEl && record.jornada) {
            jornadaEl.value = record.jornada;
            jornadaEl.dispatchEvent(new Event('change'));
        }
        if (tipoExtraEl && record.tipoExtra) tipoExtraEl.value = record.tipoExtra;
        if (entradaEl)   entradaEl.value   = record.entrada  || '';
        if (saidaEl)     saidaEl.value     = record.saida    || '';

        // Restaurar pausas: flex ou padrão com pausas extras
        populatePausesInDOM(record);
        const calcEdit = calculateDay(record);
        updateDayStatusBanner(record, calcEdit);
        if (record.entrada && record.saida) {
            showDayResultCards(calcEdit);
        }

        // Atualizar o título e o botão para modo edição
        const header = document.querySelector('#registro-content .page-header h2');
        if (header) header.textContent = 'Editar Registro de Ponto';

        const saveBtn = document.getElementById('btn-save-ponto');
        if (saveBtn) {
            saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Atualizar Registro';
            saveBtn.style.backgroundColor = 'var(--warning-color, #f59e0b)';
        }

        // Banner de aviso
        const panel = document.querySelector('#registro-content .panel');
        if (panel) {
            const banner = document.createElement('div');
            banner.style.cssText = 'background: #fff3cd; border-left: 4px solid #ffc107; padding: 10px 15px; margin-bottom: 15px; border-radius: 4px; font-size: 0.9rem; color: #856404;';
            banner.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> <strong>Modo Edição:</strong> Você está editando o registro do dia <strong>' + record.date + '</strong>. Após salvar, você será redirecionado de volta para Relatórios.';
            panel.insertAdjacentElement('beforebegin', banner);
        }

        showToast('Registro carregado para edição.', 'info');
    } catch (e) {
        console.error('Erro ao carregar registro para edição', e);
        showToast('Erro ao carregar registro para edição.', 'error');
    }
}


// UI Logic for Jornada Type
const pontoJornada = document.getElementById('ponto-jornada');
const containerTipoExtra = document.getElementById('container-tipo-extra');
const inputPausa = document.getElementById('ponto-pausa');
const inputRetorno = document.getElementById('ponto-retorno');
const btnPausa = document.getElementById('btn-reg-pausa');
const btnRetorno = document.getElementById('btn-reg-retorno');

if(pontoJornada) {
    pontoJornada.addEventListener('change', (e) => {
        const type = e.target.value;
        const isUserAction = !!(e.isTrusted || (e.detail && e.detail.userInitiated));
        // Persistir escolha apenas quando alterada pelo usuário (não ao carregar registro em edição)
        if (isUserAction && !editingRecordId) {
            savePersistedJornada(type);
        }
        const blocoPauseSimples   = document.getElementById('bloco-pausa-simples');
        const blocoPausasFlex     = document.getElementById('bloco-pausas-flexiveis');
        const inputPausa   = document.getElementById('ponto-pausa');
        const inputRetorno = document.getElementById('ponto-retorno');
        const btnPausa     = document.getElementById('btn-reg-pausa');
        const btnRetorno   = document.getElementById('btn-reg-retorno');

        if (type === '7h20flex') {
            // Mostrar bloco flex, ocultar simples
            if (blocoPauseSimples) blocoPauseSimples.style.display = 'none';
            if (blocoPausasFlex)   blocoPausasFlex.style.display   = 'block';
            // Adicionar a primeira pausa automaticamente
            if (document.getElementById('pausas-flexiveis-container')?.children.length === 0) {
                addFlexPausa();
            }
        } else {
            // Mostrar bloco simples, ocultar flex
            if (blocoPauseSimples) blocoPauseSimples.style.display = 'flex';
            if (blocoPausasFlex)   blocoPausasFlex.style.display   = 'none';

            const disablePause = (type === '4h' || type === 'extra');
            if (inputPausa)   inputPausa.disabled   = disablePause;
            if (inputRetorno) inputRetorno.disabled = disablePause;
            if (btnPausa)     btnPausa.disabled     = disablePause;
            if (btnRetorno)   btnRetorno.disabled   = disablePause;

            const btnAddExtra = document.getElementById('btn-add-pausa-extra');
            if (btnAddExtra) {
                btnAddExtra.disabled = disablePause;
                btnAddExtra.style.opacity = disablePause ? '0.5' : '1';
                btnAddExtra.style.cursor  = disablePause ? 'not-allowed' : 'pointer';
            }
            document.querySelectorAll('#pausas-extras-container input, #pausas-extras-container button').forEach(el => {
                el.disabled = disablePause;
            });
        }

        if (containerTipoExtra) containerTipoExtra.style.display = 'block';

        // Recalcula imediatamente os cards de resultado se já houver horários preenchidos
        if (isUserAction) {
            previewCurrentDayCalc();
        }
    });
}

const pontoTipoExtraEl = document.getElementById('ponto-tipo-extra');
if (pontoTipoExtraEl) {
    pontoTipoExtraEl.addEventListener('change', previewCurrentDayCalc);
}

function previewCurrentDayCalc() {
    if (!editingRecordId && currentDayCompletedRecord) {
        const calcDone = calculateDay(currentDayCompletedRecord);
        updateDayStatusBanner(currentDayCompletedRecord, calcDone, { alreadyExistsNotice: true });
        showDayResultCards(calcDone);
        return;
    }

    const entrada = document.getElementById('ponto-entrada')?.value || '';
    const saida   = document.getElementById('ponto-saida')?.value   || '';
    const rec     = buildRecordFromDOM();
    if (!rec) return;

    if (!editingRecordId && !hasAnyTimeField(rec) && currentDayPartialRecord) {
        const calcPartial = calculateDay(currentDayPartialRecord);
        updateDayStatusBanner(currentDayPartialRecord, calcPartial);
        return;
    }

    const calc = calculateDay(rec);
    updateDayStatusBanner(rec, calc);
    if (entrada && saida) {
        showDayResultCards(calc);
    } else {
        const cards = document.getElementById('resultados-dia-cards');
        if (cards) cards.style.display = 'none';
    }
}

// ─────────────────────────────────────────────
// PAUSAS EXTRAS (Pausa 2, 3, ...) — modo padrão
// ─────────────────────────────────────────────

function addSimpleExtraPausa(pausaVal = '', retornoVal = '') {
    const container = document.getElementById('pausas-extras-container');
    if (!container) return;

    const jornada = document.getElementById('ponto-jornada')?.value || '8h';
    if (jornada === '4h' || jornada === 'extra') return;

    simpleExtraPausaCount++;
    const uid = simpleExtraPausaCount;
    const displayNum = container.children.length + 2;

    const wrapper = document.createElement('div');
    wrapper.className = 'simple-extra-pausa-pair';
    wrapper.id = `simple-extra-pausa-pair-${uid}`;
    wrapper.style.cssText = 'display: flex; flex-direction: column; gap: 10px; padding: 12px; background: var(--secondary-color); border-radius: 10px; border-left: 3px solid var(--warning-color, #f59e0b);';

    wrapper.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
            <span class="simple-extra-pausa-title" style="font-size: 0.8rem; font-weight: 700; color: var(--warning-color, #f59e0b); text-transform: uppercase; letter-spacing: 0.03em;">
                <i class="fa-solid fa-mug-hot"></i> Pausa ${displayNum}
            </span>
            <button type="button" class="btn-remove-simple-extra" title="Remover esta pausa"
                style="background: rgba(239, 68, 68, 0.14); color: var(--danger-color, #ef4444); border: none; border-radius: 6px; padding: 4px 8px; cursor: pointer; font-size: 0.8rem;">
                <i class="fa-solid fa-trash-can"></i>
            </button>
        </div>
        <div class="time-block" style="padding: 10px;">
            <label>Início da Pausa ${displayNum}</label>
            <input type="time" id="simple-pausa-${uid}" class="time-input extra-simple-pausa-in" value="${pausaVal}">
            <button class="btn btn-warning btn-reg-simple-pausa" type="button" data-target="simple-pausa-${uid}">Registrar Pausa</button>
        </div>
        <div class="time-block" style="padding: 10px;">
            <label>Retorno da Pausa ${displayNum}</label>
            <input type="time" id="simple-retorno-${uid}" class="time-input extra-simple-retorno-in" value="${retornoVal}">
            <button class="btn btn-info btn-reg-simple-retorno" type="button" data-target="simple-retorno-${uid}">Registrar Retorno</button>
        </div>
    `;

    wrapper.querySelector('.btn-reg-simple-pausa').addEventListener('click', () => {
        setCurrentTime(`simple-pausa-${uid}`, `Pausa ${getSimpleExtraPosition(wrapper)}`);
    });
    wrapper.querySelector('.btn-reg-simple-retorno').addEventListener('click', () => {
        setCurrentTime(`simple-retorno-${uid}`, `Retorno ${getSimpleExtraPosition(wrapper)}`);
    });
    wrapper.querySelector('.btn-remove-simple-extra').addEventListener('click', async () => {
        wrapper.remove();
        renumberSimpleExtraPausas();
        if (currentDayRecordId || editingRecordId) {
            await persistCurrentDayRecord('Remoção de pausa', { silentIfEmpty: true });
        } else {
            previewCurrentDayCalc();
        }
    });
    wrapper.querySelectorAll('input[type="time"]').forEach(inp => {
        inp.addEventListener('input', previewCurrentDayCalc);
        inp.addEventListener('change', (ev) => {
            if (!editingRecordId && currentDayCompletedRecord && ev.target.value) notifyExistingCompletedDay();
        });
        attachManualAutoSave(inp, inp.classList.contains('simple-extra-retorno') ? 'Retorno extra' : 'Pausa extra');
    });

    container.appendChild(wrapper);
}

function getSimpleExtraPosition(wrapper) {
    const container = document.getElementById('pausas-extras-container');
    if (!container) return 2;
    return Array.from(container.children).indexOf(wrapper) + 2;
}

function renumberSimpleExtraPausas() {
    const container = document.getElementById('pausas-extras-container');
    if (!container) return;
    Array.from(container.children).forEach((wrapper, idx) => {
        const num = idx + 2;
        const title = wrapper.querySelector('.simple-extra-pausa-title');
        if (title) title.innerHTML = `<i class="fa-solid fa-mug-hot"></i> Pausa ${num}`;
        const labels = wrapper.querySelectorAll('.time-block label');
        if (labels[0]) labels[0].textContent = `Início da Pausa ${num}`;
        if (labels[1]) labels[1].textContent = `Retorno da Pausa ${num}`;
    });
}

function getSimpleAllPauses() {
    const pairs = [];
    const p1 = document.getElementById('ponto-pausa')?.value || '';
    const r1 = document.getElementById('ponto-retorno')?.value || '';
    if (p1 || r1) {
        pairs.push({ pausa: p1 || null, retorno: r1 || null });
    }
    const container = document.getElementById('pausas-extras-container');
    if (container) {
        container.querySelectorAll('.simple-extra-pausa-pair').forEach(wrapper => {
            const p = wrapper.querySelector('.extra-simple-pausa-in')?.value || '';
            const r = wrapper.querySelector('.extra-simple-retorno-in')?.value || '';
            if (p || r) {
                pairs.push({ pausa: p || null, retorno: r || null });
            }
        });
    }
    return pairs;
}

document.getElementById('btn-add-pausa-extra')?.addEventListener('click', () => {
    if (!editingRecordId && currentDayCompletedRecord) {
        notifyExistingCompletedDay();
        return;
    }
    addSimpleExtraPausa();
});

// ─────────────────────────────────────────────
// PAUSAS FLEXÍVEIS — funções dinâmicas
// ─────────────────────────────────────────────

/**
 * Adiciona um novo par (Pausa / Retorno) ao container flexível.
 * @param {string} [pausaVal]   - valor pré-preenchido HH:MM
 * @param {string} [retornoVal] - valor pré-preenchido HH:MM
 */
function addFlexPausa(pausaVal = '', retornoVal = '') {
    const container = document.getElementById('pausas-flexiveis-container');
    if (!container) return;

    flexPausaCount++;
    const idx = flexPausaCount;

    const wrapper = document.createElement('div');
    wrapper.className  = 'flex-pausa-pair';
    wrapper.id         = `flex-pausa-pair-${idx}`;
    wrapper.style.cssText = 'display:flex; flex-wrap:wrap; gap:10px; align-items:flex-end; margin-bottom:12px; padding:12px; background:var(--secondary-color); border-radius:8px; border-left:3px solid var(--warning-color, #f59e0b);';

    wrapper.innerHTML = `
        <div class="time-block" style="flex:1; min-width:160px;">
            <label>Pausa ${idx}</label>
            <input type="time" id="flex-pausa-${idx}" class="time-input" value="${pausaVal}">
            <button class="btn btn-warning" type="button" onclick="setFlexTime('flex-pausa-${idx}')">
                <i class="fa-solid fa-clock"></i> Registrar
            </button>
        </div>
        <div class="time-block" style="flex:1; min-width:160px;">
            <label>Retorno ${idx}</label>
            <input type="time" id="flex-retorno-${idx}" class="time-input" value="${retornoVal}">
            <button class="btn btn-info" type="button" onclick="setFlexTime('flex-retorno-${idx}')">
                <i class="fa-solid fa-clock"></i> Registrar
            </button>
        </div>
    `;

    wrapper.querySelectorAll('input[type="time"]').forEach(inp => {
        inp.addEventListener('input', previewCurrentDayCalc);
        inp.addEventListener('change', (ev) => {
            if (!editingRecordId && currentDayCompletedRecord && ev.target.value) notifyExistingCompletedDay();
        });
        const isRetorno = inp.id && inp.id.startsWith('flex-retorno-');
        attachManualAutoSave(inp, isRetorno ? `Retorno ${idx}` : `Pausa ${idx}`);
    });

    container.appendChild(wrapper);
}

/** Remove um par de pausa/retorno pelo índice */
function removeFlexPausa(idx) {
    const el = document.getElementById(`flex-pausa-pair-${idx}`);
    if (el) el.remove();
}

/** Define a hora atual em um input flex e salva automaticamente no Supabase */
async function setFlexTime(inputId) {
    if (!editingRecordId && currentDayCompletedRecord) {
        notifyExistingCompletedDay();
        return;
    }
    const el = document.getElementById(inputId);
    if (el && !el.disabled) {
        const now = new Date();
        el.value  = now.toTimeString().substring(0, 5);
        await persistCurrentDayRecord('Pausa');
    }
}

/** Coleta todos os pares Pausa/Retorno do bloco flexível */
function getFlexPausas() {
    const pairs = [];
    const container = document.getElementById('pausas-flexiveis-container');
    if (!container) return pairs;
    container.querySelectorAll('.flex-pausa-pair').forEach(wrapper => {
        const pausaInput   = wrapper.querySelector('[id^="flex-pausa-"]');
        const retornoInput = wrapper.querySelector('[id^="flex-retorno-"]');
        if (pausaInput && retornoInput && (pausaInput.value || retornoInput.value)) {
            pairs.push({
                pausa:   pausaInput.value   || null,
                retorno: retornoInput.value || null
            });
        }
    });
    return pairs;
}

// Botao Adicionar Pausa (modo flex)
document.getElementById('btn-add-pausa')?.addEventListener('click', () => {
    if (!editingRecordId && currentDayCompletedRecord) {
        notifyExistingCompletedDay();
        return;
    }
    addFlexPausa();
});

// Botao Remover Última Pausa (modo flex)
document.getElementById('btn-remove-pausa')?.addEventListener('click', async () => {
    if (!editingRecordId && currentDayCompletedRecord) {
        notifyExistingCompletedDay();
        return;
    }
    const container = document.getElementById('pausas-flexiveis-container');
    if (container && container.lastElementChild) {
        container.lastElementChild.remove();
        if (flexPausaCount > 0) flexPausaCount--;
        if (currentDayRecordId || editingRecordId) {
            await persistCurrentDayRecord('Remoção de pausa', { silentIfEmpty: true });
        } else {
            previewCurrentDayCalc();
        }
    }
});

// Helpers para botões individuais de registro (preenchem hora atual e salvam imediatamente no Supabase)
async function setCurrentTime(inputId, label) {
    if (!editingRecordId && currentDayCompletedRecord) {
        notifyExistingCompletedDay();
        return;
    }
    const el = document.getElementById(inputId);
    if (el && !el.disabled) {
        const now = new Date();
        el.value = now.toTimeString().substring(0, 5);
        const isSaida = (inputId === 'ponto-saida');
        await persistCurrentDayRecord(label || 'Horário', {
            clearOnComplete: isSaida
        });
    }
}
document.getElementById('btn-reg-entrada')?.addEventListener('click',  () => setCurrentTime('ponto-entrada', 'Entrada'));
document.getElementById('btn-reg-pausa')?.addEventListener('click',    () => setCurrentTime('ponto-pausa',   'Pausa 1'));
document.getElementById('btn-reg-retorno')?.addEventListener('click',  () => setCurrentTime('ponto-retorno', 'Retorno 1'));
document.getElementById('btn-reg-saida')?.addEventListener('click',    () => setCurrentTime('ponto-saida',   'Saída'));

// Nova regra aditiva: auto-save ao digitar manualmente um horário válido (sem alterar regras existentes de Saída / Modo Edição / Botão Salvar)
function attachManualAutoSave(inputEl, label) {
    if (!inputEl || inputEl.id === 'ponto-saida' || inputEl.dataset.manualAutoSaveBound === '1') return;
    inputEl.dataset.manualAutoSaveBound = '1';

    let _manualSaveTimer = null;

    const triggerAutoSave = (ev) => {
        if (editingRecordId) return; // Modo Edição mantém salvamento apenas ao clicar em Atualizar Registro
        const rel = ev && ev.relatedTarget;
        if (rel && typeof rel.closest === 'function' && rel.closest('#btn-save-ponto, #btn-reg-entrada, #btn-reg-pausa, #btn-reg-retorno, #btn-reg-saida, .btn-reg-simple-pausa, .btn-reg-simple-retorno')) {
            return; // Deixa o clique do botão tratar o salvamento uma única vez
        }
        if (_manualSaveTimer) clearTimeout(_manualSaveTimer);
        _manualSaveTimer = setTimeout(async () => {
            _manualSaveTimer = null;
            if (editingRecordId || _isSavingPonto) return;
            const val = inputEl.value || '';
            if (!/^\d{2}:\d{2}$/.test(val)) return;
            if (currentDayCompletedRecord) {
                notifyExistingCompletedDay();
                return;
            }
            if (inputEl.dataset.lastManualAutoSaved === val) return;
            inputEl.dataset.lastManualAutoSaved = val;
            await persistCurrentDayRecord(label || 'Horário', {
                silentIfEmpty: true,
                fromManualAutoSave: true
            });
        }, 180);
    };

    inputEl.addEventListener('change', triggerAutoSave);
    inputEl.addEventListener('blur', triggerAutoSave);
}

// Preview ao vivo ao digitar manualmente nos inputs principais + bloqueio em dia já finalizado
const MANUAL_LABELS = {
    'ponto-entrada': 'Entrada',
    'ponto-pausa': 'Pausa 1',
    'ponto-retorno': 'Retorno 1'
};
['ponto-entrada', 'ponto-pausa', 'ponto-retorno', 'ponto-saida'].forEach(id => {
    const inputEl = document.getElementById(id);
    if (!inputEl) return;
    inputEl.addEventListener('input', previewCurrentDayCalc);
    if (id !== 'ponto-saida') {
        inputEl.addEventListener('change', (ev) => {
            if (!editingRecordId && currentDayCompletedRecord && ev.target.value) {
                notifyExistingCompletedDay();
            }
        });
        attachManualAutoSave(inputEl, MANUAL_LABELS[id] || 'Horário');
    }
});

// Auto-save + limpeza automática ao confirmar manualmente o campo de Saída
const pontoSaidaInput = document.getElementById('ponto-saida');
if (pontoSaidaInput) {
    pontoSaidaInput.addEventListener('blur', (ev) => {
        if (editingRecordId) return;
        const rel = ev && ev.relatedTarget;
        if (rel && typeof rel.closest === 'function' && rel.closest('#btn-save-ponto, #btn-reg-saida')) {
            return; // deixa o clique do botão tratar o salvamento uma única vez
        }
        if (_saidaBlurTimer) clearTimeout(_saidaBlurTimer);
        _saidaBlurTimer = setTimeout(async () => {
            _saidaBlurTimer = null;
            if (editingRecordId || _isSavingPonto) return;
            const saidaVal = document.getElementById('ponto-saida')?.value || '';
            if (!/^\d{2}:\d{2}$/.test(saidaVal)) return;

            if (currentDayCompletedRecord) {
                notifyExistingCompletedDay();
                return;
            }

            const entradaVal = document.getElementById('ponto-entrada')?.value
                || (currentDayPartialRecord && currentDayPartialRecord.entrada)
                || '';
            if (!/^\d{2}:\d{2}$/.test(entradaVal)) return;

            await persistCurrentDayRecord('Saída', {
                clearOnComplete: true,
                fromAutoBlur: true
            });
        }, 180);
    });
}


// Helper: Time to Minutes
function timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    const [hours, minutes] = timeStr.split(':').map(Number);
    return (hours * 60) + minutes;
}

// Helper: Minutes to HH:MM
function minutesToTime(totalMinutes) {
    const hours = Math.floor(Math.abs(totalMinutes) / 60);
    const mins  = Math.abs(totalMinutes) % 60;
    const sign  = totalMinutes < 0 ? '-' : '';
    return `${sign}${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

// Format Currency
function formatCurrency(value) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

/**
 * Calcula os minutos noturnos trabalhados (CLT art. 73).
 * Período noturno: 22:00 às 05:00 do dia seguinte.
 * Desconta a pausa/almoço caso ela ocorra dentro do período noturno.
 */
function calcNocturnalMinutes(entrada, saida, pausa, retorno) {
    if (!entrada || !saida) return 0;

    const toMin = (hhmm) => {
        const [h, m] = hhmm.split(':').map(Number);
        return h * 60 + m;
    };

    const minEntrada = toMin(entrada);
    let   minSaida   = toMin(saida);
    if (minSaida <= minEntrada) minSaida += 1440;

    let   minPausa   = pausa   ? toMin(pausa)   : null;
    let   minRetorno = retorno ? toMin(retorno) : null;
    
    if (minPausa !== null && minPausa < minEntrada) minPausa += 1440;
    if (minRetorno !== null && minRetorno < (minPausa !== null ? minPausa : minEntrada)) minRetorno += 1440;

    const segments = [];
    if (minPausa !== null && minRetorno !== null && minRetorno > minPausa) {
        segments.push([minEntrada, minPausa]);
        segments.push([minRetorno, minSaida]);
    } else {
        segments.push([minEntrada, minSaida]);
    }

    const nightWindows = [
        [1320, 1440],
        [1440, 1740]
    ];

    let nocturnal = 0;
    segments.forEach(([segStart, segEnd]) => {
        nightWindows.forEach(([nStart, nEnd]) => {
            const overlapStart = Math.max(segStart, nStart);
            const overlapEnd   = Math.min(segEnd,   nEnd);
            if (overlapEnd > overlapStart) {
                nocturnal += overlapEnd - overlapStart;
            }
        });
    });

    return nocturnal;
}

// Calculation Logic
function calculateDay(data) {
    if (typeof window.calculateRecordCLT === 'function') {
        return window.calculateRecordCLT(data);
    }
    const minEntrada = timeToMinutes(data.entrada);
    let minSaida = timeToMinutes(data.saida);
    let workedMinutes = 0;

    if (data.entrada && data.saida) {
        if (minSaida <= minEntrada) minSaida += 1440;
        workedMinutes = minSaida - minEntrada;

        // Jornada 7h20 Flexível: múltiplas pausas em array
        if (data.jornada === '7h20flex' && Array.isArray(data.pausas) && data.pausas.length > 0) {
            data.pausas.forEach(({ pausa, retorno }) => {
                if (pausa && retorno) {
                    let minP = timeToMinutes(pausa);
                    let minR = timeToMinutes(retorno);
                    if (minP < minEntrada) minP += 1440;
                    if (minR < minP)       minR += 1440;
                    if (minR > minP) workedMinutes -= (minR - minP);
                }
            });
        } else if (data.pausa && data.retorno) {
            // Pausa simples
            let minPausa   = timeToMinutes(data.pausa);
            let minRetorno = timeToMinutes(data.retorno);
            
            if (minPausa < minEntrada) minPausa += 1440;
            if (minRetorno < minPausa) minRetorno += 1440;

            if (minRetorno > minPausa) {
                workedMinutes -= (minRetorno - minPausa);
            }
        }
    }

    if (workedMinutes < 0) workedMinutes = 0;

    let targetMinutes = 0;
    if (typeof window.getJornadaTargetMinutes === 'function') {
        targetMinutes = window.getJornadaTargetMinutes(data.jornada);
    } else {
        if (data.jornada === '8h')        targetMinutes = 8 * 60;
        if (data.jornada === '8h24_2026') targetMinutes = (8 * 60) + 24;
        if (data.jornada === '8h_2027')   targetMinutes = 8 * 60;
        if (data.jornada === '7h20')      targetMinutes = (7 * 60) + 20;
        if (data.jornada === '7h20flex')  targetMinutes = (7 * 60) + 20; // mesma meta: 7h20
        if (data.jornada === '4h')        targetMinutes = 4 * 60;
        if (data.jornada === 'extra')     targetMinutes = 0;
    }

    let normalMinutes = 0;
    let extra50  = 0;
    let extra100 = 0;

    if (data.jornada === 'extra') {
        if (data.tipoExtra === '100') {
            extra100 = workedMinutes;
        } else {
            extra50 = workedMinutes;
        }
    } else {
        const overTime = workedMinutes - targetMinutes;
        if (overTime > 10) {
            normalMinutes = targetMinutes;
            if (data.tipoExtra === '100') {
                extra100 = overTime;
            } else {
                extra50 = overTime;
            }
        } else {
            normalMinutes = workedMinutes;
        }
    }

    // Para noturno, usa primeira pausa disponível (simples ou primeira do array flex)
    const pausaNoturno   = data.jornada === '7h20flex'
        ? (data.pausas?.[0]?.pausa   || null)
        : (data.pausa   || null);
    const retornoNoturno = data.jornada === '7h20flex'
        ? (data.pausas?.[0]?.retorno || null)
        : (data.retorno || null);

    const minutosNoturnos = calcNocturnalMinutes(
        data.entrada, data.saida, pausaNoturno, retornoNoturno
    );

    return {
        workedMinutes,
        normalMinutes,
        extra50,
        extra100,
        minutosNoturnos,
        horasTrab:     minutesToTime(workedMinutes),
        horasExtra50:  minutesToTime(extra50),
        horasExtra100: minutesToTime(extra100),
        horasNoturnas: minutesToTime(minutosNoturnos)
    };
}


function hasAnyTimeField(record) {
    if (!record) return false;
    if (record.entrada || record.saida || record.pausa || record.retorno) return true;
    if (Array.isArray(record.pausas) && record.pausas.some(p => p && (p.pausa || p.retorno))) return true;
    return false;
}

function buildRecordFromDOM() {
    const date = document.getElementById('ponto-data')?.value || '';
    if (!date || !currentUser) return null;

    const jornada   = document.getElementById('ponto-jornada')?.value    || '8h';
    const tipoExtra = document.getElementById('ponto-tipo-extra')?.value || '50';
    const entrada   = document.getElementById('ponto-entrada')?.value    || null;
    const saida     = document.getElementById('ponto-saida')?.value      || null;

    const allPausas = (jornada === '7h20flex')
        ? getFlexPausas()
        : ((jornada === '4h' || jornada === 'extra') ? [] : getSimpleAllPauses());

    return {
        userId:    currentUser.id,
        date:      date,
        month:     date.substring(0, 7), // YYYY-MM
        jornada:   jornada,
        tipoExtra: tipoExtra,
        entrada:   entrada,
        pausa:     allPausas[0]?.pausa   || null,
        retorno:   allPausas[0]?.retorno || null,
        saida:     saida,
        pausas:    allPausas.length > 0 ? allPausas : null
    };
}

function updateDayStatusBanner(record, calc, bannerOpts = {}) {
    const banner = document.getElementById('ponto-status-banner');
    if (!banner) return;

    if (!record || !hasAnyTimeField(record)) {
        banner.style.display = 'none';
        banner.innerHTML = '';
        return;
    }

    const isComplete = !!(record.entrada && record.saida);
    const pausesCount = Array.isArray(record.pausas)
        ? record.pausas.length
        : ((record.pausa || record.retorno) ? 1 : 0);

    const parts = [];
    if (record.entrada) parts.push(`Entrada: <strong>${record.entrada}</strong>`);
    if (pausesCount > 0) parts.push(`Pausas: <strong>${pausesCount}</strong>`);
    if (record.saida) parts.push(`Saída: <strong>${record.saida}</strong>`);
    const summaryHtml = parts.join(' • ');

    banner.style.display = 'flex';
    banner.style.justifyContent = 'space-between';
    if (isComplete) {
        banner.style.background = 'rgba(16, 185, 129, 0.12)';
        banner.style.borderLeft = '4px solid #10b981';
        banner.style.color      = 'var(--text-color)';
        const titleLabel = bannerOpts.alreadyExistsNotice
            ? 'Registro já cadastrado neste dia (somente edição)'
            : 'Dia completo e calculado';
        const editBtnHtml = (!editingRecordId && record.id)
            ? `<a href="registrar_ponto.html?editId=${encodeURIComponent(record.id)}" class="btn btn-warning" style="padding: 5px 12px; font-size: 0.8rem; border-radius: 6px; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; font-weight: 600;">
                   <i class="fa-solid fa-pen-to-square"></i> Editar Registro
               </a>`
            : '';
        banner.innerHTML = `
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <i class="fa-solid fa-circle-check" style="color:#10b981;"></i>
                <span><strong>${titleLabel}</strong> — ${summaryHtml} (${calc?.horasTrab || '00:00'} trab.)</span>
            </div>
            ${editBtnHtml}
        `;
    } else {
        banner.style.background = 'rgba(245, 158, 11, 0.14)';
        banner.style.borderLeft = '4px solid #f59e0b';
        banner.style.color      = 'var(--text-color)';
        banner.innerHTML = `<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;"><i class="fa-solid fa-clock" style="color:#f59e0b;"></i> <span><strong>Em andamento</strong> — ${summaryHtml || 'Registro parcial'} • Preencha Entrada e Saída para finalizar o cálculo.</span></div>`;
    }
}

function mergeWithPartialRecord(domRecord, partialRec) {
    if (!partialRec) return domRecord;
    const merged = { ...domRecord };
    if (!merged.entrada && partialRec.entrada) merged.entrada = partialRec.entrada;
    if (!merged.saida   && partialRec.saida)   merged.saida   = partialRec.saida;

    const domHasPauses = (Array.isArray(merged.pausas) && merged.pausas.length > 0) || merged.pausa || merged.retorno;
    if (!domHasPauses) {
        if (Array.isArray(partialRec.pausas) && partialRec.pausas.length > 0) {
            merged.pausas  = partialRec.pausas;
            merged.pausa   = partialRec.pausas[0]?.pausa   || partialRec.pausa   || null;
            merged.retorno = partialRec.pausas[0]?.retorno || partialRec.retorno || null;
        } else if (partialRec.pausa || partialRec.retorno) {
            merged.pausa   = partialRec.pausa   || null;
            merged.retorno = partialRec.retorno || null;
            merged.pausas  = [{ pausa: merged.pausa, retorno: merged.retorno }];
        }
    }
    return merged;
}

async function persistCurrentDayRecord(sourceLabel = 'Registro', opts = {}) {
    if (!currentUser) {
        showToast('Sessão expirada. Faça login novamente.', 'error');
        return;
    }

    if (_saidaBlurTimer && !opts.fromAutoBlur) {
        clearTimeout(_saidaBlurTimer);
        _saidaBlurTimer = null;
    }

    let record = buildRecordFromDOM();
    if (!record) {
        showToast('Selecione uma data.', 'warning');
        return;
    }

    // Se o clique no botão "Salvar Registro do Dia" ocorreu logo após o auto-save do campo Saída, não exibe falso aviso
    if (!editingRecordId && opts.fromSaveButton && !hasAnyTimeField(record) && (Date.now() - _lastAutoSaveTimestamp < 2000) && currentDayCompletedRecord) {
        return;
    }

    // Bloqueio imediato se a data selecionada já possui registro finalizado (fora do modo Edição)
    if (!editingRecordId && currentDayCompletedRecord && currentDayCompletedRecord.date === record.date) {
        notifyExistingCompletedDay(currentDayCompletedRecord);
        return;
    }

    if (!hasAnyTimeField(record)) {
        if (!opts.silentIfEmpty) {
            showToast('Informe ao menos um horário para salvar.', 'warning');
        }
        return;
    }

    if (_isSavingPonto) return;
    _isSavingPonto = true;

    const btnSavePontoEl = document.getElementById('btn-save-ponto');
    const originalText = btnSavePontoEl ? btnSavePontoEl.innerHTML : '';
    if (btnSavePontoEl && opts.showButtonSpinner) {
        btnSavePontoEl.disabled = true;
        btnSavePontoEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';
    }

    try {
        // Modo de edição via URL ?editId=UUID
        if (editingRecordId) {
            const calcEdit = calculateDay(record);
            record.calc = calcEdit;
            record.id = editingRecordId;
            await db.timeRecords.put(record);
            updateDayStatusBanner(record, calcEdit);
            if (record.entrada && record.saida) showDayResultCards(calcEdit);
            showToast('Registro atualizado com sucesso!', 'success');
            if (opts.forceRedirectIfEdit) {
                setTimeout(() => {
                    window.location.href = 'relatorios.html';
                }, 1000);
            }
            return;
        }

        // Consulta registros existentes da data no Supabase para garantir que não haja duplicação nem perda de batidas parciais
        const dayRecords = await db.timeRecords
            .where({ userId: currentUser.id, date: record.date })
            .toArray();
        const completedInDb = Array.isArray(dayRecords)
            ? dayRecords.find(r => r && r.entrada && r.saida)
            : null;

        if (completedInDb) {
            currentDayRecordId = null;
            currentDayCompletedRecord = completedInDb;
            currentDayPartialRecord = null;
            notifyExistingCompletedDay(completedInDb);
            return;
        }

        const partialInDb = Array.isArray(dayRecords)
            ? dayRecords.find(r => r && !(r.entrada && r.saida))
            : null;
        const basePartial = partialInDb || (currentDayPartialRecord && currentDayPartialRecord.date === record.date ? currentDayPartialRecord : null);

        if (basePartial) {
            record = mergeWithPartialRecord(record, basePartial);
        }

        const calc = calculateDay(record);
        record.calc = calc;

        let targetId = currentDayRecordId || (partialInDb ? partialInDb.id : null);
        if (targetId) {
            record.id = targetId;
            await db.timeRecords.put(record);
        } else {
            const newId = await db.timeRecords.add(record);
            if (newId) {
                targetId = newId;
                record.id = newId;
            }
        }

        const isNowComplete = !!(record.entrada && record.saida);

        if (isNowComplete) {
            currentDayCompletedRecord = { ...record, id: targetId };
            currentDayRecordId = null;
            currentDayPartialRecord = null;
            if (opts.fromAutoBlur) {
                _lastAutoSaveTimestamp = Date.now();
            }
            updateDayStatusBanner(currentDayCompletedRecord, calc, { alreadyExistsNotice: true });
            showDayResultCards(calc);
            showToast(`${sourceLabel} salvo! Dia finalizado e calculado.`, 'success');
            // Sempre limpa os inputs ao finalizar o dia (seja via Saída automática, Registrar Saída ou Salvar Registro do Dia)
            resetInputsReadyForNextRecord(true);
        } else {
            currentDayRecordId = targetId;
            currentDayCompletedRecord = null;
            currentDayPartialRecord = { ...record, id: targetId };
            updateDayStatusBanner(record, calc);
            const cards = document.getElementById('resultados-dia-cards');
            if (cards) cards.style.display = 'none';
            showToast(`${sourceLabel} salvo! Registro em andamento.`, 'info');
            if (opts.clearAfterSave) {
                resetInputsReadyForNextRecord(true);
            }
        }

        updateDashboardStats();
    } catch (error) {
        console.error('Erro ao salvar registro de ponto:', error);
        const msg = error?.message || 'Erro ao salvar registro.';
        showToast(msg, 'error');
    } finally {
        _isSavingPonto = false;
        if (btnSavePontoEl && opts.showButtonSpinner) {
            btnSavePontoEl.disabled = false;
            btnSavePontoEl.innerHTML = originalText;
        }
    }
}

// Save record button (permite salvar mesmo com apenas 1 horário preenchido)
const btnSavePonto = document.getElementById('btn-save-ponto');
if (btnSavePonto) {
    btnSavePonto.addEventListener('click', async () => {
        await persistCurrentDayRecord('Registro do dia', {
            showButtonSpinner: true,
            forceRedirectIfEdit: true,
            clearAfterSave: true,
            fromSaveButton: true
        });
    });
}

function showDayResultCards(calc) {
    const container = document.getElementById('resultados-dia-cards');
    if(!container) return;
    container.style.display = 'grid';
    container.innerHTML = `
        <div class="stat-card">
            <div class="card-info">
                <h3>Horas Trabalhadas no Dia</h3>
                <span class="value">${calc.horasTrab}</span>
            </div>
        </div>
        <div class="stat-card">
            <div class="card-info">
                <h3>Horas Extras 50% Geradas</h3>
                <span class="value">${calc.horasExtra50}</span>
            </div>
        </div>
        <div class="stat-card">
            <div class="card-info">
                <h3>Horas Extras 100% Geradas</h3>
                <span class="value">${calc.horasExtra100}</span>
            </div>
        </div>
    `;
}

// --- DASHBOARD FILTERS INITIALIZATION ---
window.initDashboardFilters = async function() {
    if (!currentUser) return;

    // Load users if admin
    if (currentUser.role === 'admin') {
        try {
            const users = await db.users.toArray();
            const select = document.getElementById('dash-filter-employee');
            if (select) {
                select.innerHTML = '';
                const optAll = document.createElement('option');
                optAll.value = 'all';
                optAll.dataset.isAllUsers = '1';
                optAll.dataset.title = 'Todos os Funcionários';
                optAll.dataset.subtitle = 'Visão global consolidada';
                optAll.textContent = 'Todos (Visão Global)';
                select.appendChild(optAll);

                users.forEach(u => {
                    const opt = document.createElement('option');
                    opt.value = u.id;
                    opt.dataset.isUser = '1';
                    opt.dataset.title = u.name || 'Sem nome';
                    opt.dataset.subtitle = u.email || (u.matricula ? `Matrícula ${u.matricula}` : 'E-mail não informado');
                    opt.dataset.badge = u.matricula ? `#${u.matricula}` : '';
                    opt.dataset.avatarUrl = u.avatarUrl || '';
                    opt.dataset.avatarColor = u.profileColor || '#0066cc';
                    opt.textContent = `${u.name} (${u.email || 'Mat: ' + (u.matricula || '-')})`;
                    select.appendChild(opt);
                });
                if (typeof window.refreshPontoCustomSelects === 'function') {
                    window.refreshPontoCustomSelects();
                }
            }
        } catch (e) {
            console.error('Erro ao carregar usuários no filtro do dashboard', e);
        }
    }

    // Load filters from Supabase
    const settings = await db.settings.get('global') || {};
    const filters = settings.filters || {};
    
    const savedFilterMonth = filters.dashFilterMonth;
    const savedFilterStart = filters.dashFilterStart;
    const savedFilterEnd   = filters.dashFilterEnd;
    const savedFilterEmp   = filters.dashFilterEmp;

    const filterMonth = document.getElementById('dash-filter-month');
    const filterStart = document.getElementById('dash-filter-date-start');
    const filterEnd   = document.getElementById('dash-filter-date-end');
    const filterEmp   = document.getElementById('dash-filter-employee');

    if (filterMonth) {
        if (savedFilterMonth) {
            filterMonth.value = savedFilterMonth;
        } else {
            const now = new Date();
            filterMonth.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        }
    }

    if (filterStart && savedFilterStart) filterStart.value = savedFilterStart;
    if (filterEnd   && savedFilterEnd)   filterEnd.value   = savedFilterEnd;
    
    if (filterEmp && currentUser.role === 'admin') {
        filterEmp.value = savedFilterEmp || 'all';
    }

    // Bind Apply button
    const btnApply = document.getElementById('btn-dash-apply-filters');
    if (btnApply) {
        btnApply.addEventListener('click', async () => {
            try {
                const settings = await db.settings.get('global') || {};
                const filters = settings.filters || {};
                if (filterMonth) filters.dashFilterMonth = filterMonth.value;
                if (filterStart) filters.dashFilterStart = filterStart.value;
                if (filterEnd)   filters.dashFilterEnd   = filterEnd.value;
                if (filterEmp && currentUser.role === 'admin') filters.dashFilterEmp = filterEmp.value;
                await db.settings.update('global', { filters });
            } catch(e) { console.error('Erro ao salvar filtros do dashboard', e); }
            
            updateDashboardStats();
        });
    }
};

// --- DASHBOARD UPDATES ---
window.updateDashboardStats = async function() {
    if (!currentUser) return;
    
    const dashSalario = document.getElementById('dash-salario-base');
    if (!dashSalario) return; 
    
    try {
        const dateStart   = document.getElementById('dash-filter-date-start')?.value;
        const dateEnd     = document.getElementById('dash-filter-date-end')?.value;
        const _nowRef     = new Date();
        const filterMonth = document.getElementById('dash-filter-month')?.value
            || (dateEnd ? dateEnd.substring(0, 7) : null)
            || (dateStart ? dateStart.substring(0, 7) : null)
            || `${_nowRef.getFullYear()}-${String(_nowRef.getMonth() + 1).padStart(2, '0')}`;
        let employeeId    = document.getElementById('dash-filter-employee')?.value || 'all';

        // Non-admins can only see their own data
        if (currentUser.role !== 'admin') {
            employeeId = currentUser.id.toString();
        }

        // Garantir jornadas atualizadas do Supabase antes de calcular o Dashboard
        if (typeof window.loadJornadasConfig === 'function') {
            try { await window.loadJornadasConfig(); } catch (_) {}
        }

        // Determinar o salário base e jornada para cálculo
        let targetSalary = currentUser.baseSalary || 0;
        let targetEmployee = currentUser;
        if (currentUser.role !== 'admin') {
            try {
                const freshMe = await db.users.get(currentUser.id);
                if (freshMe) {
                    currentUser = freshMe;
                    window.currentUser = freshMe;
                    targetSalary = freshMe.baseSalary || 0;
                    targetEmployee = freshMe;
                }
            } catch (_) {}
        } else {
            if (employeeId === 'all') {
                // Se o usuário logado tiver salário base ou se for o único, usa currentUser como referência padrão
                if (currentUser.baseSalary > 0) {
                    targetSalary = currentUser.baseSalary;
                    targetEmployee = currentUser;
                } else {
                    targetSalary = 0;
                    targetEmployee = null;
                }
            } else {
                const emp = await db.users.get(employeeId);
                if (emp) {
                    targetSalary = emp.baseSalary || 0;
                    targetEmployee = emp;
                }
            }
        }
        dashSalario.textContent = formatCurrency(targetSalary);

        // Buscar registros
        let allDbRecords = await db.timeRecords.toArray();

        // Guardar todos os registros do colaborador para apuração de médias anuais (CLT / 13º)
        // Recalcula cada registro com a jornada/carga atual para nunca exibir valores obsoletos
        const allEmployeeRecordsRaw = (employeeId !== 'all')
            ? allDbRecords.filter(r => r.userId === employeeId)
            : allDbRecords;

        const allEmployeeRecords = allEmployeeRecordsRaw.map(r => {
            const c = (typeof window.getEffectiveRecordCalc === 'function')
                ? window.getEffectiveRecordCalc(r, employeeId !== 'all' ? targetEmployee : null)
                : r.calc;
            return { ...r, calc: c };
        });

        let records = [...allEmployeeRecords];

        // Aplicar filtros
        
        if (dateStart && dateEnd) {
            records = records.filter(r => r.date >= dateStart && r.date <= dateEnd);
        } else if (filterMonth) {
            records = records.filter(r => r.month === filterMonth);
        }

        let totalWorked         = 0;
        let totalE50            = 0;
        let totalE100           = 0;
        let totalNoturnoMinutes = 0;
        let daysWorked          = 0;

        records.forEach(r => {
            if (!r.calc) return; // Registro sem cálculo (dados antigos)
            if (r.calc.workedMinutes > 0) daysWorked++;
            totalWorked         += r.calc.workedMinutes        || 0;
            totalE50            += r.calc.extra50              || 0;
            totalE100           += r.calc.extra100             || 0;
            totalNoturnoMinutes += r.calc.minutosNoturnos      || 0;
        });

        document.getElementById('dash-horas-trabalhadas').textContent = minutesToTime(totalWorked);
        document.getElementById('dash-horas-50').textContent          = minutesToTime(totalE50);
        document.getElementById('dash-horas-100').textContent         = minutesToTime(totalE100);
        document.getElementById('dash-dias-trabalhados').textContent  = daysWorked;

        const settings = (await db.settings.get('global')) || {};
        const isNoturnoActive = !!settings.noturnoCalculation;

        // Money calculations
        const divisorHora  = (typeof window.getJornadaDivisor === 'function')
            ? window.getJornadaDivisor(targetEmployee ? (targetEmployee.hourType || '8h') : '8h')
            : 220;
        const valorHora    = targetSalary / divisorHora;
        const valorE50     = (valorHora * 1.5) * (totalE50  / 60);
        const valorE100    = (valorHora * 2)   * (totalE100 / 60);
        const valorNoturno = isNoturnoActive ? ((valorHora * 0.20) * (totalNoturnoMinutes / 60)) : 0;
        const totalExtras  = valorE50 + valorE100;
        let   totalReceber = 0;

        if (employeeId === 'all') {
            totalReceber = totalExtras + valorNoturno;
        } else {
            totalReceber = targetSalary + totalExtras + valorNoturno;
        }

        // ── Card: Adicional Noturno ──────────────────────────────────────────
        const cardNoturno     = document.getElementById('card-adicional-noturno');
        const valNoturnoHoras = document.getElementById('dash-horas-noturnas');
        const valNoturnoValor = document.getElementById('dash-valor-noturno');
        if (cardNoturno) {
            if (isNoturnoActive && totalNoturnoMinutes > 0) {
                cardNoturno.style.display = 'flex';
                if (valNoturnoHoras) valNoturnoHoras.textContent = minutesToTime(totalNoturnoMinutes);
                if (valNoturnoValor) valNoturnoValor.textContent = formatCurrency(valorNoturno);
            } else {
                cardNoturno.style.display = 'none';
            }
        }

        // Remuneração bruta do mês (salário base + horas extras + adicional noturno)
        const salarioBruto = totalReceber;

        // ── Check INSS ───────────────────────────────────────────────────────
        const isInssActive   = !!settings.inssCalculation;
        let inssDiscount     = 0;
        const cardInss       = document.getElementById('card-desconto-inss');
        const valInss        = document.getElementById('dash-desconto-inss');
        const valSalarioBruto = document.getElementById('dash-salario-bruto');
        const valInssNoturno = document.getElementById('dash-inss-noturno');

        const inssOficial = (typeof window.calculateINSS === 'function')
            ? window.calculateINSS(salarioBruto)
            : 0;

        if (isInssActive && employeeId !== 'all') {
            inssDiscount = inssOficial;
            if (valSalarioBruto) valSalarioBruto.textContent = formatCurrency(salarioBruto);
            if (valInssNoturno) {
                valInssNoturno.style.display = (isNoturnoActive && totalNoturnoMinutes > 0) ? 'block' : 'none';
                valInssNoturno.innerHTML = `Adic. Noturno incl.: <strong>${formatCurrency(valorNoturno)}</strong>`;
            }
            totalReceber -= inssDiscount;
            if (cardInss) cardInss.style.display = 'flex';
            if (valInss)  valInss.textContent = `- ${formatCurrency(inssDiscount)}`;
        } else {
            if (cardInss) cardInss.style.display = 'none';
        }

        // ── Check IRRF (2026) ────────────────────────────────────────────────
        const isIrrfActive   = !!settings.irrfCalculation;
        let irrfDiscount     = 0;
        const cardIrrf       = document.getElementById('card-desconto-irrf');
        const valIrrf        = document.getElementById('dash-desconto-irrf');
        const valIrrfBase    = document.getElementById('dash-irrf-base');
        const valIrrfRegra   = document.getElementById('dash-irrf-regra');

        if (isIrrfActive && employeeId !== 'all') {
            const irrfInfo = (typeof window.calculateIRRF === 'function')
                ? window.calculateIRRF(salarioBruto, inssOficial)
                : { valor: 0, isIsento: true, salarioBruto: salarioBruto, baseCalculo: salarioBruto, reducao2026: 0 };
            irrfDiscount = irrfInfo.valor;
            if (cardIrrf) cardIrrf.style.display = 'flex';
            if (valIrrf) {
                if (irrfInfo.valor > 0) {
                    valIrrf.textContent = `- ${formatCurrency(irrfInfo.valor)}`;
                    valIrrf.style.color = 'var(--danger-color, #dc3545)';
                } else {
                    valIrrf.textContent = 'R$ 0,00';
                    valIrrf.style.color = '#10b981';
                }
            }
            if (valIrrfBase) {
                if (irrfInfo.isIsento) {
                    valIrrfBase.textContent = formatCurrency(irrfInfo.salarioBruto);
                } else {
                    valIrrfBase.innerHTML = `${formatCurrency(irrfInfo.baseCalculo)} <span style="font-weight: normal; font-size: 0.82em; opacity: 0.85;">(${irrfInfo.tipoDeducao})</span>`;
                }
            }
            if (valIrrfRegra) {
                if (irrfInfo.isIsento) {
                    valIrrfRegra.innerHTML = '<span style="color: #10b981; font-weight: 600;"><i class="fa-solid fa-check"></i> Isento até R$ 5.000 (Lei 15.270/26)</span>';
                } else if (irrfInfo.reducao2026 > 0) {
                    valIrrfRegra.innerHTML = `Alíq. efetiva: <strong>${irrfInfo.aliquotaEfetiva}%</strong> &bull; Redução 2026: <strong>- ${formatCurrency(irrfInfo.reducao2026)}</strong>`;
                } else {
                    valIrrfRegra.innerHTML = `Base tributável: <strong>${formatCurrency(irrfInfo.baseCalculo)}</strong> (Alíq. ${irrfInfo.aliquotaNominal}%)`;
                }
            }
            totalReceber -= irrfDiscount;
        } else {
            if (cardIrrf) cardIrrf.style.display = 'none';
        }

        // ── Check FGTS (8% CLT) ──────────────────────────────────────────────
        const isFgtsActive   = !!settings.fgtsCalculation;
        const cardFgts       = document.getElementById('card-fgts');
        const valFgts        = document.getElementById('dash-valor-fgts');
        const valFgtsBase    = document.getElementById('dash-fgts-base');

        if (isFgtsActive && employeeId !== 'all') {
            const fgtsValor = (typeof window.calculateFGTS === 'function')
                ? window.calculateFGTS(salarioBruto)
                : Number((salarioBruto * 0.08).toFixed(2));
            if (cardFgts) cardFgts.style.display = 'flex';
            if (valFgts)  valFgts.textContent = formatCurrency(fgtsValor);
            if (valFgtsBase) valFgtsBase.textContent = formatCurrency(salarioBruto);
        } else {
            if (cardFgts) cardFgts.style.display = 'none';
        }

        // ── Check 13º Salário (CLT) ──────────────────────────────────────────
        const isDecimoActive = !!settings.decimoTerceiroCalculation;
        const card13         = document.getElementById('card-decimo-terceiro');
        const val13          = document.getElementById('dash-valor-13');
        const val13Avos      = document.getElementById('dash-13-avos');
        const val13Periodo   = document.getElementById('dash-13-periodo');
        const val13Admissao  = document.getElementById('dash-13-admissao');

        // Permitir visualização individual se funcionário selecionado OU se admin tiver salário base
        const canShowEmployeeCards = (employeeId !== 'all') || (targetEmployee && targetSalary > 0);

        if (isDecimoActive && canShowEmployeeCards) {
            const admissionDate = targetEmployee ? targetEmployee.admissionDate : null;

            // ── Apuração da Média de Horas Extras e Adicionais (CLT / Súmula 45 TST) ──
            let mediaExtrasAno = 0;
            const refYear = filterMonth ? parseInt(filterMonth.split('-')[0], 10) : new Date().getFullYear();
            const refMonth = filterMonth ? parseInt(filterMonth.split('-')[1], 10) : (new Date().getMonth() + 1);

            // Filtrar todos os registros do colaborador no ano consultado até a competência
            const yearRecords = allEmployeeRecords.filter(r => {
                const m = r.month || (r.date ? r.date.substring(0, 7) : null);
                if (!m) return false;
                const [y, mo] = m.split('-').map(Number);
                return y === refYear && mo <= refMonth;
            });

            const monthsWithRecords = new Set();
            let sumE50Min = 0;
            let sumE100Min = 0;
            let sumNoturnoMin = 0;

            yearRecords.forEach(r => {
                if (!r.calc) return;
                const m = r.month || (r.date ? r.date.substring(0, 7) : null);
                if (m) monthsWithRecords.add(m);
                sumE50Min     += (r.calc.extra50 || 0);
                sumE100Min    += (r.calc.extra100 || 0);
                sumNoturnoMin += (r.calc.minutosNoturnos || 0);
            });

            if (monthsWithRecords.size > 0 && (sumE50Min > 0 || sumE100Min > 0 || sumNoturnoMin > 0)) {
                const divMeses = monthsWithRecords.size;
                const medHoras50  = (sumE50Min / 60) / divMeses;
                const medHoras100 = (sumE100Min / 60) / divMeses;
                const vMed50      = medHoras50 * (valorHora * 1.5);
                const vMed100     = medHoras100 * (valorHora * 2.0);
                const vMedNot     = isNoturnoActive ? (((sumNoturnoMin / 60) / divMeses) * (valorHora * 0.20)) : 0;
                mediaExtrasAno    = Number((vMed50 + vMed100 + vMedNot).toFixed(2));
            } else if (totalExtras > 0 || (isNoturnoActive && valorNoturno > 0)) {
                mediaExtrasAno = Number((totalExtras + (isNoturnoActive ? valorNoturno : 0)).toFixed(2));
            }

            const decimoInfo = (typeof window.calculateDecimoTerceiro === 'function')
                ? window.calculateDecimoTerceiro(targetSalary, admissionDate, filterMonth, mediaExtrasAno)
                : { avos: 0, valor: 0, totalAvosAno: 12, valorIntegralAno: 0, mesesEmpresa: 0, admissaoFormatada: '—', remuneracaoBase: targetSalary, mediaExtras: 0, primeiraParcela: 0 };

            if (card13) card13.style.display = 'flex';
            if (val13) val13.textContent = formatCurrency(decimoInfo.valor);
            if (val13Avos) val13Avos.textContent = `${decimoInfo.avos}/12`;
            if (val13Periodo) {
                val13Periodo.textContent = decimoInfo.isCompetenciaIntegral ? 'Integral' : 'Proporcional CLT';
            }

            const badge13 = document.getElementById('dash-13-badge');
            if (badge13) {
                if (decimoInfo.isCompetenciaIntegral) {
                    badge13.style.background = 'rgba(16, 185, 129, 0.12)';
                    badge13.style.color = '#059669';
                } else {
                    badge13.style.background = 'rgba(245, 158, 11, 0.12)';
                    badge13.style.color = '#d97706';
                }
            }

            // Composição da Base (Horas Extras) de forma limpa e organizada
            const elExtras13 = document.getElementById('dash-13-extras-info');
            if (elExtras13) {
                if (decimoInfo.mediaExtras > 0) {
                    elExtras13.style.display = 'block';
                    elExtras13.innerHTML = `
                        <div style="display: flex; justify-content: space-between; align-items: center; color: var(--text-muted); font-size: 0.88rem;">
                            <span>Salário Base:</span>
                            <strong style="color: var(--text-color); font-size: 0.98rem; font-weight: 700;">${formatCurrency(targetSalary)}</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: center; color: #f59e0b; font-size: 0.88rem; margin-top: 3px;">
                            <span><i class="fa-solid fa-clock-rotate-left" style="font-size: 0.85em;"></i> Média Horas Extras:</span>
                            <strong style="font-size: 0.98rem; font-weight: 700;">+ ${formatCurrency(decimoInfo.mediaExtras)}</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed var(--border-color); margin-top: 6px; padding-top: 5px; font-size: 0.92rem; font-weight: 700;">
                            <span style="color: var(--text-color);">Base de Cálculo:</span>
                            <span style="color: #f59e0b; font-size: 1.05rem; font-weight: 800;">${formatCurrency(decimoInfo.remuneracaoBase)}</span>
                        </div>
                    `;
                } else {
                    elExtras13.style.display = 'none';
                }
            }

            // Grid das Parcelas CLT organizado e profissional
            const elParcelasGrid = document.getElementById('dash-13-parcelas-grid');
            if (elParcelasGrid) {
                elParcelasGrid.innerHTML = `
                    <div>
                        <span style="display: block; font-size: 0.72rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; font-weight: 700;">1ª Parcela (50%)</span>
                        <strong style="display: block; font-size: 1.25rem; font-weight: 800; color: var(--text-color); margin: 3px 0 2px 0;">${formatCurrency(decimoInfo.primeiraParcela)}</strong>
                        <span style="display: block; font-size: 0.74rem; color: var(--text-muted);">até 30/nov &bull; sem desc.</span>
                    </div>
                    <div>
                        <span style="display: block; font-size: 0.72rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; font-weight: 700;">2ª Parc. Líquida</span>
                        <strong style="display: block; font-size: 1.25rem; font-weight: 800; color: #10b981; margin: 3px 0 2px 0;">${formatCurrency(decimoInfo.segundaParcela)}</strong>
                        <span style="display: block; font-size: 0.74rem; color: var(--text-muted);">até 20/dez &bull; líq. a pagar</span>
                    </div>
                `;
            }

            // Rodapé organizado
            if (val13Admissao) {
                const admTxt = decimoInfo.admissaoFormatada !== '—'
                    ? `<div style="display: flex; align-items: center; gap: 6px;"><i class="fa-regular fa-calendar-check" style="opacity: 0.75;"></i> Adm: <strong style="color: var(--text-color);">${decimoInfo.admissaoFormatada}</strong></div>`
                    : '<div>CLT Lei 4.090/62</div>';
                const inssTxt = decimoInfo.inssDecimo > 0
                    ? ` <span style="color: #ef4444; font-weight: 600;" title="Desconto INSS 13º">(INSS: -${formatCurrency(decimoInfo.inssDecimo)})</span>`
                    : '';
                val13Admissao.innerHTML = `
                    ${admTxt}
                    <div>Total Anual (12/12): <strong style="color: var(--text-color);">${formatCurrency(decimoInfo.valorIntegralAno)}</strong>${inssTxt}</div>
                `;
            }
        } else {
            if (card13) card13.style.display = 'none';
        }

        // ── Check Férias (+ 1/3 CLT) ──────────────────────────────────────────
        const isFeriasActive = (settings.feriasCalculation !== undefined && settings.feriasCalculation !== null)
            ? !!settings.feriasCalculation
            : (localStorage.getItem('ponto_ferias_calculation') !== 'false');
        const cardFerias       = document.getElementById('card-ferias');
        const valFerias        = document.getElementById('dash-valor-ferias');
        const valFeriasAvos    = document.getElementById('dash-ferias-avos');
        const valFeriasPeriodo = document.getElementById('dash-ferias-periodo');
        const valFeriasAdmissao = document.getElementById('dash-ferias-admissao');

        if (isFeriasActive && canShowEmployeeCards) {
            const admissionDate = targetEmployee ? targetEmployee.admissionDate : null;

            // ── Apuração da Média de Horas Extras e Adicionais para Férias (CLT Art. 142 § 5º) ──
            let mediaExtrasAno = 0;
            const refYear = filterMonth ? parseInt(filterMonth.split('-')[0], 10) : new Date().getFullYear();
            const refMonth = filterMonth ? parseInt(filterMonth.split('-')[1], 10) : (new Date().getMonth() + 1);

            const yearRecords = allEmployeeRecords.filter(r => {
                const m = r.month || (r.date ? r.date.substring(0, 7) : null);
                if (!m) return false;
                const [y, mo] = m.split('-').map(Number);
                return y === refYear && mo <= refMonth;
            });

            const monthsWithRecords = new Set();
            let sumE50Min = 0;
            let sumE100Min = 0;
            let sumNoturnoMin = 0;

            yearRecords.forEach(r => {
                if (!r.calc) return;
                const m = r.month || (r.date ? r.date.substring(0, 7) : null);
                if (m) monthsWithRecords.add(m);
                sumE50Min     += (r.calc.extra50 || 0);
                sumE100Min    += (r.calc.extra100 || 0);
                sumNoturnoMin += (r.calc.minutosNoturnos || 0);
            });

            if (monthsWithRecords.size > 0 && (sumE50Min > 0 || sumE100Min > 0 || sumNoturnoMin > 0)) {
                const divMeses = monthsWithRecords.size;
                const medHoras50  = (sumE50Min / 60) / divMeses;
                const medHoras100 = (sumE100Min / 60) / divMeses;
                const vMed50      = medHoras50 * (valorHora * 1.5);
                const vMed100     = medHoras100 * (valorHora * 2.0);
                const vMedNot     = isNoturnoActive ? (((sumNoturnoMin / 60) / divMeses) * (valorHora * 0.20)) : 0;
                mediaExtrasAno    = Number((vMed50 + vMed100 + vMedNot).toFixed(2));
            } else if (totalExtras > 0 || (isNoturnoActive && valorNoturno > 0)) {
                mediaExtrasAno = Number((totalExtras + (isNoturnoActive ? valorNoturno : 0)).toFixed(2));
            }

            const feriasInfo = (typeof window.calculateFerias === 'function')
                ? window.calculateFerias(targetSalary, admissionDate, filterMonth, mediaExtrasAno)
                : { avos: 0, totalAvos: 12, diasFerias: 0, valorFerias: 0, tercoConstitucional: 0, totalBruto: 0, inssFerias: 0, irrfFerias: 0, totalLiquido: 0, valorIntegralAno: 0, remuneracaoBase: targetSalary, mediaExtras: 0, admissaoFormatada: '—', isIntegral: true };

            if (cardFerias) cardFerias.style.display = 'flex';
            if (valFerias) valFerias.textContent = formatCurrency(feriasInfo.totalBruto);
            if (valFeriasAvos) valFeriasAvos.textContent = `${feriasInfo.avos}/12`;
            const valFeriasDias = document.getElementById('dash-ferias-dias');
            if (valFeriasDias) {
                valFeriasDias.textContent = `${feriasInfo.diasFerias} dias ${feriasInfo.isIntegral ? '(Integral)' : '(Proporcional CLT)'}`;
            }

            const badgeFerias = document.getElementById('dash-ferias-badge');
            if (badgeFerias) {
                if (feriasInfo.isIntegral) {
                    badgeFerias.style.background = 'rgba(6, 182, 212, 0.12)';
                    badgeFerias.style.color = '#0891b2';
                } else {
                    badgeFerias.style.background = 'rgba(245, 158, 11, 0.12)';
                    badgeFerias.style.color = '#d97706';
                }
            }

            // Composição da Base (Horas Extras) de forma limpa e organizada
            const elExtrasFerias = document.getElementById('dash-ferias-extras-info');
            if (elExtrasFerias) {
                if (feriasInfo.mediaExtras > 0) {
                    elExtrasFerias.style.display = 'block';
                    elExtrasFerias.innerHTML = `
                        <div style="display: flex; justify-content: space-between; align-items: center; color: var(--text-muted); font-size: 0.88rem;">
                            <span>Salário Base:</span>
                            <strong style="color: var(--text-color); font-size: 0.98rem; font-weight: 700;">${formatCurrency(targetSalary)}</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: center; color: #0891b2; font-size: 0.88rem; margin-top: 3px;">
                            <span><i class="fa-solid fa-clock-rotate-left" style="font-size: 0.85em;"></i> Média Horas Extras:</span>
                            <strong style="font-size: 0.98rem; font-weight: 700;">+ ${formatCurrency(feriasInfo.mediaExtras)}</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed var(--border-color); margin-top: 6px; padding-top: 5px; font-size: 0.92rem; font-weight: 700;">
                            <span style="color: var(--text-color);">Base de Cálculo:</span>
                            <span style="color: #0891b2; font-size: 1.05rem; font-weight: 800;">${formatCurrency(feriasInfo.remuneracaoBase)}</span>
                        </div>
                    `;
                } else {
                    elExtrasFerias.style.display = 'none';
                }
            }

            // Grid dos Componentes de Férias CLT (Férias + 1/3 Constitucional)
            const elParcelasFerias = document.getElementById('dash-ferias-parcelas-grid');
            if (elParcelasFerias) {
                elParcelasFerias.innerHTML = `
                    <div>
                        <span style="display: block; font-size: 0.72rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; font-weight: 700;">Férias (${feriasInfo.diasFerias} dias)</span>
                        <strong style="display: block; font-size: 1.25rem; font-weight: 800; color: var(--text-color); margin: 3px 0 2px 0;">${formatCurrency(feriasInfo.valorFerias)}</strong>
                        <span style="display: block; font-size: 0.74rem; color: var(--text-muted);">remuneração base</span>
                    </div>
                    <div>
                        <span style="display: block; font-size: 0.72rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; font-weight: 700;">1/3 Constitucional</span>
                        <strong style="display: block; font-size: 1.25rem; font-weight: 800; color: #0891b2; margin: 3px 0 2px 0;">+ ${formatCurrency(feriasInfo.tercoConstitucional)}</strong>
                        <span style="display: block; font-size: 0.74rem; color: var(--text-muted);">art. 7º, XVII CF/88</span>
                    </div>
                `;
            }

            // Rodapé organizado
            if (valFeriasAdmissao) {
                const admTxt = feriasInfo.admissaoFormatada !== '—'
                    ? `<div style="display: flex; align-items: center; gap: 6px;"><i class="fa-regular fa-calendar-check" style="opacity: 0.75;"></i> Adm: <strong style="color: var(--text-color);">${feriasInfo.admissaoFormatada}</strong></div>`
                    : '<div>CLT Art. 129 a 145</div>';
                const inssTxt = feriasInfo.inssFerias > 0
                    ? ` <span style="color: #ef4444; font-weight: 600;" title="Desconto INSS sobre Férias">(INSS: -${formatCurrency(feriasInfo.inssFerias)})</span>`
                    : '';
                valFeriasAdmissao.innerHTML = `
                    ${admTxt}
                    <div>Total 30d (12/12): <strong style="color: var(--text-color);">${formatCurrency(feriasInfo.valorIntegralAno)}</strong>${inssTxt}</div>
                `;
            }
        } else {
            if (cardFerias) cardFerias.style.display = 'none';
        }

        document.getElementById('dash-valor-extras').textContent = formatCurrency(totalExtras);
        document.getElementById('dash-total-receber').textContent = formatCurrency(totalReceber);

        // Recent records table (last 5)
        const recent = records
            .filter(r => r.calc)
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5);
        const tbody = document.querySelector('#recent-records-table tbody');
        if(tbody) {
            tbody.innerHTML = '';
            recent.forEach(r => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${r.date.split('-').reverse().join('/')}</td>
                    <td>${r.entrada  || '--:--'}</td>
                    <td>${r.saida    || '--:--'}</td>
                    <td>${r.calc.horasTrab}</td>
                `;
                tbody.appendChild(tr);
            });
        }

    } catch (e) {
        console.error('Error updating dashboard', e);
    }
};
