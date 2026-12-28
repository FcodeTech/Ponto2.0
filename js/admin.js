// js/admin.js — Painel Administrativo Exclusivo

// ── GUARD: Somente administradores podem acessar ──────────────────────────────
// A verificação real ocorre após auth.js restaurar currentUser.
// Aqui garantimos que initDashboard chame initAdminPanel se estiver na página certa.

window.initAdminPanel = async function () {
    if (!currentUser) return;

    // Proteção de rota — redireciona funcionários
    if (currentUser.role !== 'admin') {
        showToast('Acesso restrito ao administrador.', 'error');
        setTimeout(() => { window.location.href = 'index.html'; }, 1000);
        return;
    }

    await renderAdminMetrics();
    bindAdminAccordionPanels();
    await initAdminJornadasCard();
    await renderUsersTable();
    await initAdminPermissionsCard();
    await initAdminDangerPanel();
    bindAdminSearch();
};

// ─────────────────────────────────────────────
// CARDS RECOLHÍVEIS (ACCORDION) — JORNADAS & PERMISSÕES
// ─────────────────────────────────────────────
let _accordionsBound = false;

function setAccordionPanelOpen(panelId, isOpen) {
    const panel = document.getElementById(panelId);
    if (!panel) return;
    panel.classList.toggle('is-open', !!isOpen);

    const trigger = panel.querySelector('.adm-accordion-trigger');
    if (trigger) {
        trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        const label = trigger.querySelector('.adm-accordion-label');
        if (label) label.textContent = isOpen ? 'Recolher' : 'Expandir';
    }
}

function bindAdminAccordionPanels() {
    if (_accordionsBound) return;
    _accordionsBound = true;

    ['adm-jornadas-panel', 'adm-permissions-panel', 'adm-danger-panel'].forEach(panelId => {
        const panel = document.getElementById(panelId);
        if (!panel) return;
        const trigger = panel.querySelector('.adm-accordion-trigger');
        if (!trigger) return;

        const toggle = () => {
            const willOpen = !panel.classList.contains('is-open');
            setAccordionPanelOpen(panelId, willOpen);
        };

        trigger.addEventListener('click', toggle);
        trigger.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggle();
            }
        });

        // Garante estado inicial recolhido e rótulo consistente
        setAccordionPanelOpen(panelId, false);
    });
}

// ─────────────────────────────────────────────
// MÉTRICAS DE RESUMO
// ─────────────────────────────────────────────
async function renderAdminMetrics() {
    try {
        const users = await db.users.toArray();
        const allRecords = await db.timeRecords.toArray();

        const now = new Date();
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const today = now.toISOString().split('T')[0];

        const totalUsers = users.length;
        const totalEmployees = users.filter(u => u.role !== 'admin').length;
        const recordsToday = allRecords.filter(r => r.date === today).length;
        const recordsMonth = allRecords.filter(r => r.month === currentMonth).length;

        // Horas totais no mês (recalculadas com as jornadas atuais)
        let totalMinutesMonth = 0;
        allRecords
            .filter(r => r.month === currentMonth)
            .forEach(r => {
                const c = (typeof window.getEffectiveRecordCalc === 'function') ? window.getEffectiveRecordCalc(r) : r.calc;
                totalMinutesMonth += (c?.workedMinutes || 0);
            });

        const hoursMonth = Math.floor(totalMinutesMonth / 60);
        const minsMonth  = totalMinutesMonth % 60;

        // Usuários ativos no mês (com pelo menos 1 registro)
        const activeUserIds = new Set(
            allRecords.filter(r => r.month === currentMonth).map(r => r.userId)
        );

        setMetric('adm-total-usuarios', totalUsers);
        setMetric('adm-total-funcionarios', totalEmployees);
        setMetric('adm-registros-hoje', recordsToday);
        setMetric('adm-registros-mes', recordsMonth);
        setMetric('adm-horas-mes', `${String(hoursMonth).padStart(2,'0')}:${String(minsMonth).padStart(2,'0')}`);
        setMetric('adm-usuarios-ativos', activeUserIds.size);

    } catch (e) {
        console.error('Erro ao calcular métricas do admin:', e);
    }
}

function setMetric(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

// ─────────────────────────────────────────────
// TABELA DE USUÁRIOS
// ─────────────────────────────────────────────
let allUsersData = [];

async function renderUsersTable(searchTerm = '') {
    try {
        const users = await db.users.toArray();
        const allRecords = await db.timeRecords.toArray();

        const now = new Date();
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

        // Enriquecer cada usuário com suas métricas
        allUsersData = users.map(u => {
            const userRecords = allRecords.filter(r => r.userId === u.id);
            const monthRecords = userRecords.filter(r => r.month === currentMonth);

            let totalMinutesMonth = 0;
            monthRecords.forEach(r => {
                const c = (typeof window.getEffectiveRecordCalc === 'function') ? window.getEffectiveRecordCalc(r, u) : r.calc;
                totalMinutesMonth += (c?.workedMinutes || 0);
            });

            const lastRecord = userRecords.sort((a, b) => b.date.localeCompare(a.date))[0];

            return {
                ...u,
                totalRecords: userRecords.length,
                monthRecords: monthRecords.length,
                totalMinutesMonth,
                lastDate: lastRecord ? lastRecord.date : null
            };
        });

        // Filtrar por busca
        const filtered = searchTerm
            ? allUsersData.filter(u =>
                u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (u.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (u.matricula || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (u.cpf || '').includes(searchTerm)
              )
            : allUsersData;

        const tbody = document.getElementById('admin-users-tbody');
        if (!tbody) return;

        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding: 40px; color: var(--text-muted);">
                <i class="fa-solid fa-user-slash" style="font-size:1.5rem; display:block; margin-bottom:8px; opacity:0.4;"></i>
                Nenhum usuário encontrado.
            </td></tr>`;
            return;
        }

        tbody.innerHTML = '';
        filtered.forEach(u => {
            const roleLabel = u.role === 'admin'
                ? '<span class="role-badge admin-badge"><i class="fa-solid fa-shield-halved"></i> Admin</span>'
                : '<span class="role-badge emp-badge"><i class="fa-solid fa-user"></i> Funcionário</span>';

            let statusLabel = '';
            if (u.status === 'pending') {
                statusLabel = '<span class="role-badge" style="background:rgba(245,158,11,0.15); color:#f59e0b; border:1px solid rgba(245,158,11,0.3);"><i class="fa-solid fa-hourglass-half"></i> Pendente</span>';
            } else if (u.status === 'rejected') {
                statusLabel = '<span class="role-badge" style="background:rgba(239,68,68,0.15); color:#ef4444; border:1px solid rgba(239,68,68,0.3);"><i class="fa-solid fa-xmark"></i> Rejeitado</span>';
            } else {
                statusLabel = '<span class="role-badge" style="background:rgba(16,185,129,0.15); color:#10b981; border:1px solid rgba(16,185,129,0.3);"><i class="fa-solid fa-check"></i> Aprovado</span>';
            }

            const color = u.profileColor || '#0066cc';
            const initials = u.name ? u.name.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase() : '?';
            const avatarInner = typeof window.getAvatarInnerHTML === 'function'
                ? window.getAvatarInnerHTML(u, 'initials')
                : initials;
            const avatarPhotoClass = u.avatarUrl ? ' has-photo' : '';

            const hM = Math.floor(u.totalMinutesMonth / 60);
            const mM = u.totalMinutesMonth % 60;
            const horasStr = `${String(hM).padStart(2,'0')}:${String(mM).padStart(2,'0')}`;

            const lastDateStr = u.lastDate
                ? u.lastDate.split('-').reverse().join('/')
                : '<span style="color:var(--text-muted);">—</span>';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <div class="adm-avatar${avatarPhotoClass}" style="background-color:${color};">${avatarInner}</div>
                        <div>
                            <div style="font-weight:600;">${u.name}</div>
                            <div style="font-size:0.78rem; color:var(--text-muted);">${u.email || ''}</div>
                        </div>
                    </div>
                </td>
                <td>${u.matricula || '—'}</td>
                <td>${u.cpf || '—'}</td>
                <td>${roleLabel}</td>
                <td style="text-align:center;">${statusLabel}</td>
                <td style="text-align:center; font-weight:600;">${u.totalRecords}</td>
                <td style="text-align:center; font-weight:600; color:var(--primary-color);">${horasStr}</td>
                <td style="text-align:center;">${lastDateStr}</td>
                <td style="text-align:center;">
                    <div style="display:flex; justify-content:center; gap:5px;">
                        ${u.status === 'pending' ? `
                            <button class="btn btn-success adm-action-btn" style="padding:5px 10px; font-size:0.82rem; background-color:#10b981; border-color:#10b981;" title="Aprovar Usuário" onclick="window.approveUser('${u.id}')">
                                <i class="fa-solid fa-check"></i>
                            </button>
                            <button class="btn btn-warning adm-action-btn" style="padding:5px 10px; font-size:0.82rem; background-color:#f59e0b; border-color:#f59e0b;" title="Rejeitar Usuário" onclick="window.rejectUser('${u.id}')">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        ` : ''}
                        ${u.role !== 'admin' ? `
                            <button class="btn adm-action-btn" style="padding:5px 10px; font-size:0.82rem; background-color:#6366f1; border-color:#6366f1; color:#fff;" title="Permissões de Menus" onclick="window.focusUserPermissions('${u.id}')">
                                <i class="fa-solid fa-user-shield"></i>
                            </button>
                        ` : ''}
                        <a href="relatorios.html?userId=${u.id}" class="btn btn-primary adm-action-btn" style="padding:5px 10px; font-size:0.82rem;" title="Ver Relatório do Usuário">
                            <i class="fa-solid fa-file-invoice"></i>
                        </a>
                        <button class="btn btn-info adm-action-btn" style="padding:5px 10px; font-size:0.82rem;" title="Editar Usuário" onclick="window.openEditUserModal('${u.id}')">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button class="btn btn-danger adm-action-btn" style="padding:5px 10px; font-size:0.82rem;" title="Remover Usuário" onclick="window.deleteUser('${u.id}')">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Contador de resultados
        const countEl = document.getElementById('adm-users-count');
        if (countEl) countEl.textContent = `${filtered.length} usuário${filtered.length !== 1 ? 's' : ''}`;

    } catch (e) {
        console.error('Erro ao renderizar tabela de usuários:', e);
    }
}

// ─────────────────────────────────────────────
// APROVAR / REJEITAR USUÁRIOS
// ─────────────────────────────────────────────
window.approveUser = async function(userId) {
    if (confirm('Deseja realmente aprovar este usuário? Ele terá acesso ao sistema.')) {
        try {
            await db.users.update(userId, { status: 'approved' });
            showToast('Usuário aprovado com sucesso!', 'success');
            await renderUsersTable();
        } catch(e) {
            console.error(e);
            showToast('Erro ao aprovar usuário.', 'error');
        }
    }
};

window.rejectUser = async function(userId) {
    if (confirm('Deseja rejeitar este usuário? Ele NÃO terá acesso ao sistema.')) {
        try {
            await db.users.update(userId, { status: 'rejected' });
            showToast('Usuário rejeitado com sucesso!', 'success');
            await renderUsersTable();
        } catch(e) {
            console.error(e);
            showToast('Erro ao rejeitar usuário.', 'error');
        }
    }
};

// ─────────────────────────────────────────────
// BUSCA AO VIVO
// ─────────────────────────────────────────────
function bindAdminSearch() {
    const searchInput = document.getElementById('adm-search');
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            renderUsersTable(searchInput.value.trim());
        });
    }
}

// ─────────────────────────────────────────────
// SUPORTE A ?userId= na URL (relatorios.html)
// ─────────────────────────────────────────────
// Roda em relatorios.html quando há parâmetro userId na URL.
// Pré-seleciona o funcionário no select de filtro após loadReportsData popular o select.
document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const userId = params.get('userId');
    if (userId && document.getElementById('filter-employee')) {
        const origLoad = window.loadReportsData;
        window.loadReportsData = async function() {
            await origLoad();
            const sel = document.getElementById('filter-employee');
            if (sel) {
                sel.value = userId;
                // Acionar filtro
                const btnApply = document.getElementById('btn-apply-filters');
                if (btnApply) btnApply.click();
            }
        };
    }
});

// ─────────────────────────────────────────────
// EDITAR E REMOVER USUÁRIO
// ─────────────────────────────────────────────

window.openEditUserModal = async function(userId) {
    try {
        const user = await db.users.get(userId);
        if (!user) {
            showToast('Usuário não encontrado.', 'error');
            return;
        }
        
        document.getElementById('edit-user-id').value = user.id;
        document.getElementById('edit-user-name').value = user.name;
        document.getElementById('edit-user-email').value = user.email || '';
        document.getElementById('edit-user-matricula').value = user.matricula || '';
        document.getElementById('edit-user-cpf').value = user.cpf || '';
        document.getElementById('edit-user-role').value = user.role;
        
        const pwdInput = document.getElementById('edit-user-password');
        if (pwdInput) pwdInput.value = '';

        
        document.getElementById('modal-edit-user').classList.add('active');
    } catch (e) {
        console.error('Erro ao buscar usuário para edição:', e);
        showToast('Erro ao carregar dados do usuário.', 'error');
    }
};

document.addEventListener('DOMContentLoaded', () => {
    // Fechar modal de edição
    const btnCloseEditUser = document.getElementById('btn-close-edit-user');
    if (btnCloseEditUser) {
        btnCloseEditUser.addEventListener('click', () => {
            document.getElementById('modal-edit-user').classList.remove('active');
        });
    }

    // Salvar edição
    const formEditUser = document.getElementById('form-edit-user');
    if (formEditUser) {
        formEditUser.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = document.getElementById('edit-user-id').value;
            const name = document.getElementById('edit-user-name').value.trim();
            const email = document.getElementById('edit-user-email').value.trim();
            const matricula = document.getElementById('edit-user-matricula').value.trim();
            const cpf = document.getElementById('edit-user-cpf').value.trim();
            const role = document.getElementById('edit-user-role').value;
            
            const pwdInput = document.getElementById('edit-user-password');
            const newPassword = pwdInput ? pwdInput.value.trim() : '';

            try {
                const updateData = { name, email, matricula, cpf, role };
                if (newPassword) {
                    updateData.password = newPassword;
                }
                
                await db.users.update(id, updateData);
                showToast('Usuário atualizado com sucesso!', 'success');
                document.getElementById('modal-edit-user').classList.remove('active');
                await renderAdminMetrics();
                
                const searchInput = document.getElementById('adm-search');
                await renderUsersTable(searchInput ? searchInput.value.trim() : '');
            } catch (err) {
                console.error('Erro ao atualizar usuário:', err);
                showToast('Erro ao atualizar usuário.', 'error');
            }
        });
    }
});

window.deleteUser = async function(userId) {
    if (!confirm('Tem certeza que deseja excluir este usuário? Todos os registros de ponto vinculados a ele serão perdidos. Esta ação não pode ser desfeita.')) {
        return;
    }

    // Proteção para não excluir a si mesmo acidentalmente
    if (window.currentUser && window.currentUser.id === userId) {
        showToast('Você não pode excluir sua própria conta por aqui.', 'warning');
        return;
    }

    try {
        // Remover registros de ponto associados
        const recordsToDelete = await db.timeRecords.where('userId').equals(userId).toArray();
        if (recordsToDelete.length > 0) {
            await db.timeRecords.bulkDelete(recordsToDelete.map(r => r.id));
        }

        await db.users.delete(userId);

        showToast('Usuário excluído com sucesso!', 'success');
        await renderAdminMetrics();

        const searchInput = document.getElementById('adm-search');
        await renderUsersTable(searchInput ? searchInput.value.trim() : '');
    } catch (e) {
        console.error('Erro ao excluir usuário:', e);
        showToast('Erro ao excluir usuário.', 'error');
    }
};

// ─────────────────────────────────────────────
// CARD DE JORNADAS DE TRABALHO EDITÁVEIS (ADMIN)
// ─────────────────────────────────────────────
let _jornadasCardBound = false;

async function initAdminJornadasCard() {
    const panel = document.getElementById('adm-jornadas-panel');
    if (!panel) return;

    let cfg = (typeof window.loadJornadasConfig === 'function')
        ? await window.loadJornadasConfig()
        : (typeof window.getJornadasConfigSync === 'function' ? window.getJornadasConfigSync() : null);

    if (!cfg) return;

    populateJornadasInputs(cfg);

    if (_jornadasCardBound) return;
    _jornadasCardBound = true;

    const keys = ['8h', '7h20', '7h20flex', '4h', 'extra', '8h24_2026', '8h_2027'];

    keys.forEach(key => {
        const hInput = document.getElementById(`j-hours-${key}`);
        const mInput = document.getElementById(`j-mins-${key}`);

        const onUpdate = () => {
            updateSingleJornadaPreview(key);
        };

        const onKeyDown = (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                saveAllJornadasFromCard();
            }
        };

        if (hInput) {
            hInput.addEventListener('input', onUpdate);
            hInput.addEventListener('change', () => {
                clampJornadaInputs(key);
                onUpdate();
            });
            hInput.addEventListener('keydown', onKeyDown);
        }
        if (mInput) {
            mInput.addEventListener('input', onUpdate);
            mInput.addEventListener('change', () => {
                clampJornadaInputs(key);
                onUpdate();
            });
            mInput.addEventListener('keydown', onKeyDown);
        }
    });

    const btnSave = document.getElementById('btn-save-jornadas');
    if (btnSave) {
        btnSave.addEventListener('click', saveAllJornadasFromCard);
    }

    const btnReset = document.getElementById('btn-reset-jornadas');
    if (btnReset) {
        btnReset.addEventListener('click', async () => {
            if (!confirm('Restaurar todas as jornadas para os valores padrão originais do sistema?')) return;
            const defaults = window.DEFAULT_JORNADAS;
            populateJornadasInputs(defaults);
            await saveAllJornadasFromCard(true);
        });
    }
}

function clampJornadaInputs(key) {
    const hInput = document.getElementById(`j-hours-${key}`);
    const mInput = document.getElementById(`j-mins-${key}`);
    if (!hInput || !mInput) return { h: 0, m: 0 };

    let h = parseInt(hInput.value, 10);
    let m = parseInt(mInput.value, 10);
    if (isNaN(h) || h < 0) h = 0;
    if (h > 24) h = 24;
    if (isNaN(m) || m < 0) m = 0;
    if (m > 59) m = 59;
    if (h === 24 && m > 0) m = 0;

    hInput.value = h;
    mInput.value = String(m).padStart(2, '0');
    return { h, m };
}

function readJornadaInputsRaw(key) {
    const hInput = document.getElementById(`j-hours-${key}`);
    const mInput = document.getElementById(`j-mins-${key}`);
    let h = hInput ? parseInt(hInput.value, 10) : 0;
    let m = mInput ? parseInt(mInput.value, 10) : 0;
    if (isNaN(h) || h < 0) h = 0;
    if (h > 24) h = 24;
    if (isNaN(m) || m < 0) m = 0;
    if (m > 59) m = 59;
    if (h === 24 && m > 0) m = 0;
    return { h, m };
}

function updateSingleJornadaPreview(key) {
    const { h, m } = readJornadaInputsRaw(key);
    const previewEl = document.getElementById(`j-preview-${key}`);
    const metaEl = document.getElementById(`j-meta-${key}`);

    if (previewEl && typeof window.formatJornadaLabel === 'function') {
        previewEl.textContent = window.formatJornadaLabel(key, h, m);
    }

    if (metaEl) {
        const totalMin = (h * 60) + m;
        const hStr = String(h).padStart(2, '0');
        const mStr = String(m).padStart(2, '0');
        if (key === 'extra') {
            metaEl.textContent = totalMin > 0
                ? `${hStr}h ${mStr}m • 100% Extras`
                : '100% Horas Extras';
        } else {
            metaEl.textContent = `${hStr}h ${mStr}m (${totalMin} min)`;
        }
    }

    const pillEl = document.getElementById(`j-pill-${key}`);
    if (pillEl) {
        const totalMin = (h * 60) + m;
        const hStr = String(h).padStart(2, '0');
        const mStr = String(m).padStart(2, '0');
        pillEl.textContent = (key === 'extra' && totalMin === 0) ? '100% HE' : `${hStr}:${mStr}`;
    }
}

function populateJornadasInputs(cfg) {
    ['8h', '7h20', '7h20flex', '4h', 'extra', '8h24_2026', '8h_2027'].forEach(key => {
        const item = (cfg && cfg[key]) ? cfg[key] : window.DEFAULT_JORNADAS[key];
        const hInput = document.getElementById(`j-hours-${key}`);
        const mInput = document.getElementById(`j-mins-${key}`);
        if (hInput) hInput.value = item.hours;
        if (mInput) mInput.value = String(item.minutes).padStart(2, '0');
        updateSingleJornadaPreview(key);
    });
}

async function saveAllJornadasFromCard(isReset = false) {
    const btnSave = document.getElementById('btn-save-jornadas');
    const origHtml = btnSave ? btnSave.innerHTML : '';
    if (btnSave) {
        btnSave.disabled = true;
        btnSave.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';
    }

    try {
        const newCfg = {};
        ['8h', '7h20', '7h20flex', '4h', 'extra', '8h24_2026', '8h_2027'].forEach(key => {
            const { h, m } = clampJornadaInputs(key);
            newCfg[key] = { hours: h, minutes: m };
            updateSingleJornadaPreview(key);
        });

        await window.saveJornadasConfig(newCfg);

        let recalcInfo = { updated: 0 };
        if (typeof window.recalculateAllStoredRecords === 'function') {
            recalcInfo = await window.recalculateAllStoredRecords();
        }
        await loadAdminMetrics();
        await renderUsersTable(document.getElementById('adm-search')?.value.trim() || '');

        const extraMsg = recalcInfo.updated > 0 ? ` (${recalcInfo.updated} registro(s) recalculado(s))` : '';
        showToast(
            isReset
                ? `Jornadas restauradas para o padrão original!${extraMsg}`
                : `Jornadas e cálculos atualizados em todo o sistema!${extraMsg}`,
            'success'
        );
    } catch (e) {
        console.error('[Admin Jornadas] Erro ao salvar:', e);
        showToast('Erro ao salvar jornadas de trabalho.', 'error');
    } finally {
        if (btnSave) {
            btnSave.disabled = false;
            btnSave.innerHTML = origHtml;
        }
    }
}

// ─────────────────────────────────────────────
// CARD DE PERMISSÕES DE MENUS POR USUÁRIO (ADMIN)
// ─────────────────────────────────────────────
let _permsCardBound = false;
let _permsWorkingState = {};
let _configCardsWorkingState = {};
let _permsCommonUsers = [];

function _getInitials(name) {
    if (!name) return '??';
    return String(name).trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

function _buildPermCardHTML(def, enabled) {
    return `
        <label class="perm-card ${enabled ? 'is-enabled' : ''}" data-perm-key="${def.key}" style="--perm-color: ${def.color};" for="perm-toggle-${def.key}">
            <div class="perm-card-left">
                <div class="perm-icon"><i class="fa-solid ${def.icon}"></i></div>
                <div class="perm-info">
                    <div class="perm-name">${def.label}</div>
                    <div class="perm-desc">${def.desc}</div>
                    <span class="perm-state-txt">${enabled ? 'Liberado' : 'Bloqueado'}</span>
                </div>
            </div>
            <span class="perm-switch">
                <input type="checkbox" id="perm-toggle-${def.key}" data-perm-key="${def.key}" ${enabled ? 'checked' : ''}>
                <span class="perm-slider"></span>
            </span>
        </label>
    `;
}

function _buildConfigCardPermHTML(def, enabled) {
    return `
        <label class="perm-card ${enabled ? 'is-enabled' : ''}" data-cfg-card-key="${def.key}" style="--perm-color: ${def.color};" for="cfg-card-toggle-${def.key}">
            <div class="perm-card-left">
                <div class="perm-icon"><i class="fa-solid ${def.icon}"></i></div>
                <div class="perm-info">
                    <div class="perm-name">${def.label}</div>
                    <div class="perm-desc">${def.desc}</div>
                    <span class="perm-state-txt">${enabled ? 'Liberado' : 'Bloqueado'}</span>
                </div>
            </div>
            <span class="perm-switch">
                <input type="checkbox" id="cfg-card-toggle-${def.key}" data-cfg-card-key="${def.key}" ${enabled ? 'checked' : ''}>
                <span class="perm-slider"></span>
            </span>
        </label>
    `;
}

function _renderConfigCardsGrid() {
    const section = document.getElementById('perms-config-cards-section');
    const gridCfg = document.getElementById('perms-grid-config-cards');
    const badgeEl = document.getElementById('perms-config-cards-count');
    if (!gridCfg || !Array.isArray(window.CONFIG_CARDS_DEFS)) return;

    if (section) {
        section.style.display = _permsWorkingState.configuracoes ? '' : 'none';
    }

    const enabledCount = window.CONFIG_CARDS_DEFS.reduce((acc, d) => acc + (_configCardsWorkingState[d.key] ? 1 : 0), 0);
    if (badgeEl) {
        badgeEl.textContent = `${enabledCount} de ${window.CONFIG_CARDS_DEFS.length} liberados`;
    }

    gridCfg.innerHTML = window.CONFIG_CARDS_DEFS.map(d => _buildConfigCardPermHTML(d, !!_configCardsWorkingState[d.key])).join('');

    gridCfg.querySelectorAll('input[data-cfg-card-key]').forEach(chk => {
        chk.addEventListener('change', (e) => {
            const key = e.target.dataset.cfgCardKey;
            const checked = !!e.target.checked;
            _configCardsWorkingState[key] = checked;

            const card = e.target.closest('.perm-card');
            if (card) {
                card.classList.toggle('is-enabled', checked);
                const stateTxt = card.querySelector('.perm-state-txt');
                if (stateTxt) stateTxt.textContent = checked ? 'Liberado' : 'Bloqueado';
            }
            const curEnabled = window.CONFIG_CARDS_DEFS.reduce((acc, d) => acc + (_configCardsWorkingState[d.key] ? 1 : 0), 0);
            if (badgeEl) {
                badgeEl.textContent = `${curEnabled} de ${window.CONFIG_CARDS_DEFS.length} liberados`;
            }
        });
    });
}

function _renderPermissionsGrid() {
    const gridDefault    = document.getElementById('perms-grid-default');
    const gridRestricted = document.getElementById('perms-grid-restricted');
    if (!gridDefault || !gridRestricted || !Array.isArray(window.MENU_PERMISSIONS_DEFS)) return;

    const defaultDefs    = window.MENU_PERMISSIONS_DEFS.filter(d => d.group === 'default');
    const restrictedDefs = window.MENU_PERMISSIONS_DEFS.filter(d => d.group === 'restricted');

    gridDefault.innerHTML    = defaultDefs.map(d => _buildPermCardHTML(d, !!_permsWorkingState[d.key])).join('');
    gridRestricted.innerHTML = restrictedDefs.map(d => _buildPermCardHTML(d, !!_permsWorkingState[d.key])).join('');

    document.querySelectorAll('#adm-permissions-panel input[data-perm-key]').forEach(chk => {
        chk.addEventListener('change', (e) => {
            const key = e.target.dataset.permKey;
            const checked = !!e.target.checked;
            _permsWorkingState[key] = checked;

            const card = e.target.closest('.perm-card');
            if (card) {
                card.classList.toggle('is-enabled', checked);
                const stateTxt = card.querySelector('.perm-state-txt');
                if (stateTxt) stateTxt.textContent = checked ? 'Liberado' : 'Bloqueado';
            }
            if (key === 'configuracoes') {
                const section = document.getElementById('perms-config-cards-section');
                if (section) section.style.display = checked ? '' : 'none';
            }
            _updatePermissionsSummary();
        });
    });

    _renderConfigCardsGrid();
    _updatePermissionsSummary();
}

function _updatePermissionsSummary() {
    const defs = window.MENU_PERMISSIONS_DEFS || [];
    const total = defs.length;
    const enabledCount = defs.reduce((acc, d) => acc + (_permsWorkingState[d.key] ? 1 : 0), 0);

    const countEl = document.getElementById('perms-enabled-count');
    if (countEl) countEl.textContent = String(enabledCount);

    const headerBadgeEl = document.getElementById('perms-header-count-badge');
    const selectEl = document.getElementById('perms-user-select');
    const selectedId = selectEl ? selectEl.value : '';
    const userObj = _permsCommonUsers.find(u => String(u.id) === String(selectedId));

    if (headerBadgeEl) {
        headerBadgeEl.textContent = userObj
            ? `${enabledCount} de ${total} liberados • ${userObj.name.split(' ')[0]}`
            : `${enabledCount} de ${total} menus liberados`;
    }

    defs.forEach(d => {
        const pill = document.querySelector(`#perms-header-quick-pills [data-perm-pill="${d.key}"]`);
        if (pill) pill.classList.toggle('is-on', !!_permsWorkingState[d.key]);
    });

    const avatarEl = document.getElementById('perms-selected-avatar');
    if (avatarEl) {
        avatarEl.style.background = (userObj && userObj.profileColor) ? userObj.profileColor : '#6366f1';
        if (userObj && typeof window.applyAvatarToElement === 'function') {
            window.applyAvatarToElement(avatarEl, userObj, 'initials');
        } else {
            avatarEl.classList.remove('has-photo');
            avatarEl.textContent = userObj ? _getInitials(userObj.name) : '--';
        }
    }

    const footerEl = document.getElementById('perms-footer-summary');
    if (footerEl) {
        if (!userObj) {
            footerEl.textContent = 'Selecione um usuário comum para configurar os acessos.';
        } else if (enabledCount === 0) {
            footerEl.innerHTML = `<span style="color:#ef4444; font-weight:600;">Atenção: mantenha ao menos 1 menu liberado para ${userObj.name}.</span>`;
        } else {
            footerEl.innerHTML = `<strong>${enabledCount} de ${total}</strong> menus configurados para <strong>${userObj.name}</strong>.`;
        }
    }
}

function _loadSelectedUserPermsIntoCard(userId) {
    if (!userId || typeof window.getUserMenuPermissions !== 'function') {
        _permsWorkingState = window.getDefaultMenuPermissions ? window.getDefaultMenuPermissions() : {};
        _configCardsWorkingState = window.getDefaultConfigCardsPermissions ? window.getDefaultConfigCardsPermissions() : {};
    } else {
        _permsWorkingState = { ...window.getUserMenuPermissions(String(userId)) };
        _configCardsWorkingState = window.getUserConfigCardsPermissions
            ? { ...window.getUserConfigCardsPermissions(String(userId)) }
            : (window.getDefaultConfigCardsPermissions ? window.getDefaultConfigCardsPermissions() : {});
    }
    _renderPermissionsGrid();
}

async function initAdminPermissionsCard() {
    const panel = document.getElementById('adm-permissions-panel');
    if (!panel) return;

    if (typeof window.loadMenuPermissions === 'function') {
        await window.loadMenuPermissions();
    }

    const users = allUsersData && allUsersData.length > 0 ? allUsersData : await db.users.toArray();
    _permsCommonUsers = users.filter(u => u.role !== 'admin');

    const selectEl   = document.getElementById('perms-user-select');
    const bodyEl     = document.getElementById('perms-body');
    const emptyEl    = document.getElementById('perms-empty-state');
    const btnSave    = document.getElementById('btn-perms-save');
    const btnDef     = document.getElementById('btn-perms-default');
    const btnAll     = document.getElementById('btn-perms-allow-all');
    const btnBulk    = document.getElementById('btn-perms-apply-all');

    if (_permsCommonUsers.length === 0) {
        if (selectEl) selectEl.innerHTML = '<option value="">Nenhum usuário comum</option>';
        if (bodyEl) bodyEl.style.display = 'none';
        if (emptyEl) emptyEl.style.display = 'block';
        [btnSave, btnDef, btnAll, btnBulk].forEach(b => { if (b) b.disabled = true; });
        _updatePermissionsSummary();
        return;
    }

    if (bodyEl) bodyEl.style.display = 'flex';
    if (emptyEl) emptyEl.style.display = 'none';
    [btnSave, btnDef, btnAll, btnBulk].forEach(b => { if (b) b.disabled = false; });

    const prevSelected = selectEl ? selectEl.value : '';
    if (selectEl) {
        selectEl.innerHTML = '';
        _permsCommonUsers.forEach(u => {
            const opt = document.createElement('option');
            opt.value = u.id;
            opt.dataset.isUser = '1';
            opt.dataset.title = u.name || 'Sem nome';
            opt.dataset.subtitle = u.email || (u.matricula ? `Matrícula ${u.matricula}` : 'E-mail não informado');
            opt.dataset.badge = u.matricula ? `#${u.matricula}` : '';
            opt.dataset.avatarUrl = u.avatarUrl || '';
            opt.dataset.avatarColor = u.profileColor || '#6366f1';
            opt.textContent = `${u.name} (${u.email || u.matricula || 'sem e-mail'})`;
            selectEl.appendChild(opt);
        });
        if (prevSelected && _permsCommonUsers.some(u => String(u.id) === String(prevSelected))) {
            selectEl.value = prevSelected;
        }
        if (typeof window.refreshPontoCustomSelects === 'function') {
            window.refreshPontoCustomSelects();
        }
    }

    _loadSelectedUserPermsIntoCard(selectEl ? selectEl.value : _permsCommonUsers[0].id);

    if (_permsCardBound) return;
    _permsCardBound = true;

    if (selectEl) {
        selectEl.addEventListener('change', () => {
            _loadSelectedUserPermsIntoCard(selectEl.value);
        });
    }

    if (btnDef) {
        btnDef.addEventListener('click', () => {
            _permsWorkingState = window.getDefaultMenuPermissions();
            _configCardsWorkingState = window.getDefaultConfigCardsPermissions ? window.getDefaultConfigCardsPermissions() : {};
            _renderPermissionsGrid();
            showToast('Conjunto padrão carregado (inclui cards de Configurações). Clique em "Salvar Permissões" para confirmar.', 'info');
        });
    }

    if (btnAll) {
        btnAll.addEventListener('click', () => {
            const allOn = {};
            window.MENU_PERMISSIONS_DEFS.forEach(d => { allOn[d.key] = true; });
            _permsWorkingState = allOn;
            const allCfgOn = {};
            (window.CONFIG_CARDS_DEFS || []).forEach(d => { allCfgOn[d.key] = true; });
            _configCardsWorkingState = allCfgOn;
            _renderPermissionsGrid();
            showToast('Todos os menus e cards de Configurações marcados. Clique em "Salvar Permissões" para confirmar.', 'info');
        });
    }

    if (btnBulk) {
        btnBulk.addEventListener('click', async () => {
            const enabledCount = Object.values(_permsWorkingState).filter(Boolean).length;
            if (enabledCount === 0) {
                showToast('Mantenha ao menos 1 menu liberado antes de aplicar a todos.', 'warning');
                return;
            }
            if (!confirm(`Aplicar exatamente esta seleção (${enabledCount} menu(s) liberado(s)) para TODOS os ${_permsCommonUsers.length} usuário(s) comuns?`)) {
                return;
            }
            btnBulk.disabled = true;
            try {
                const ids = _permsCommonUsers.map(u => u.id);
                const payload = { ..._permsWorkingState, configCards: { ..._configCardsWorkingState } };
                const res = await window.saveBulkMenuPermissions(ids, payload);
                showToast(
                    res.syncedRemote
                        ? `Permissões aplicadas e salvas no Supabase para ${ids.length} usuário(s)!`
                        : `Permissões aplicadas localmente para ${ids.length} usuário(s).`,
                    'success'
                );
            } catch (e) {
                console.error('[Permissões] Erro ao aplicar em lote:', e);
                showToast('Erro ao aplicar permissões em lote.', 'error');
            } finally {
                btnBulk.disabled = false;
            }
        });
    }

    if (btnSave) {
        btnSave.addEventListener('click', async () => {
            const targetId = selectEl ? selectEl.value : '';
            if (!targetId) {
                showToast('Selecione um usuário comum.', 'warning');
                return;
            }
            const enabledCount = Object.values(_permsWorkingState).filter(Boolean).length;
            if (enabledCount === 0) {
                showToast('Mantenha ao menos 1 menu liberado para não bloquear totalmente a conta.', 'warning');
                return;
            }

            const origHtml = btnSave.innerHTML;
            btnSave.disabled = true;
            btnSave.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';

            try {
                const userObj = _permsCommonUsers.find(u => String(u.id) === String(targetId));
                const payload = { ..._permsWorkingState, configCards: { ..._configCardsWorkingState } };
                const res = await window.saveUserMenuPermissions(targetId, payload);
                showToast(
                    res.syncedRemote
                        ? `Permissões de ${userObj ? userObj.name : 'usuário'} salvas no Supabase!`
                        : `Permissões de ${userObj ? userObj.name : 'usuário'} salvas localmente (verifique conexão com Supabase).`,
                    res.syncedRemote ? 'success' : 'warning'
                );
            } catch (e) {
                console.error('[Permissões] Erro ao salvar:', e);
                showToast('Erro ao salvar permissões de menus.', 'error');
            } finally {
                btnSave.disabled = false;
                btnSave.innerHTML = origHtml;
            }
        });
    }
}

window.focusUserPermissions = function (userId) {
    const panel = document.getElementById('adm-permissions-panel');
    const selectEl = document.getElementById('perms-user-select');
    if (!panel || !selectEl) return;

    // Abre o card recolhível automaticamente ao clicar no atalho da tabela
    setAccordionPanelOpen('adm-permissions-panel', true);

    selectEl.value = String(userId);
    _loadSelectedUserPermsIntoCard(userId);
    panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    panel.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.45)';
    setTimeout(() => { panel.style.boxShadow = ''; }, 1400);
};

// ─────────────────────────────────────────────
// ZONA DE PERIGO & EXPORTAÇÃO COMPLETA DO BANCO (JSON / SQL / EXCEL)
// ─────────────────────────────────────────────
const BACKUP_TABLES = ['users', 'registros', 'settings', 'mp_ativos'];
let _dangerPanelBound = false;

function _getBackupFileStamp() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
}

function _triggerTextDownload(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function _collectLocalBackupData() {
    const prefixes = [
        'ponto_imc_history',
        'ponto_calc_horas_base',
        'ponto_selected_jornada_',
        'ponto_jornadas_config',
        'ponto_menu_permissions_v1',
        'user_theme',
        'user_primary_color',
        'user_system_name',
        'ponto_fgts_calculation',
        'ponto_decimo_terceiro_calculation',
        'ponto_ferias_calculation',
        'ponto_irrf_calculation'
    ];
    const data = {};
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (!k) continue;
            if (prefixes.some(p => k === p || k.startsWith(p))) {
                const raw = localStorage.getItem(k);
                try {
                    data[k] = JSON.parse(raw);
                } catch (_) {
                    data[k] = raw;
                }
            }
        }
    } catch (_) {}
    return data;
}

async function collectFullDatabaseSnapshot() {
    const tables = {};
    const warnings = [];

    for (const tbl of BACKUP_TABLES) {
        try {
            const { data, error } = await _supabase.from(tbl).select('*');
            if (error) {
                tables[tbl] = [];
                warnings.push(`${tbl}: ${error.message || error.code || 'sem permissão/inexistente'}`);
            } else {
                tables[tbl] = Array.isArray(data) ? data : [];
            }
        } catch (err) {
            tables[tbl] = [];
            warnings.push(`${tbl}: ${err.message || String(err)}`);
        }
    }

    const localData = _collectLocalBackupData();
    const counts = {
        users: tables.users.length,
        registros: tables.registros.length,
        settings: tables.settings.length,
        mp_ativos: tables.mp_ativos.length,
        local: Object.keys(localData).length
    };

    const exportedAt = new Date().toISOString();
    const exportedAtBR = new Date().toLocaleString('pt-BR');
    const exportedBy = (currentUser && (currentUser.email || currentUser.name)) || 'admin';

    return {
        meta: {
            system: 'PontoMax / Ponto2.0',
            exportedAt,
            exportedAtBR,
            exportedBy,
            tables: BACKUP_TABLES,
            counts,
            warnings
        },
        supabase: tables,
        localStorage: localData
    };
}

function _sqlEscapeValue(val) {
    if (val === null || val === undefined) return 'NULL';
    if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
    if (typeof val === 'number') return isFinite(val) ? String(val) : 'NULL';
    if (typeof val === 'object') {
        const jsonStr = JSON.stringify(val).replace(/'/g, "''");
        return `'${jsonStr}'::jsonb`;
    }
    return `'${String(val).replace(/'/g, "''")}'`;
}

function buildFullDatabaseSQL(snapshot) {
    const lines = [
        '-- ============================================================================',
        `-- BACKUP COMPLETO DA BASE DE DADOS (SUPABASE / POSTGRESQL)`,
        `-- Sistema: ${snapshot.meta.system}`,
        `-- Exportado em: ${snapshot.meta.exportedAtBR} (${snapshot.meta.exportedAt})`,
        `-- Exportado por: ${snapshot.meta.exportedBy}`,
        '-- ============================================================================',
        '',
        'BEGIN;',
        ''
    ];

    for (const tbl of BACKUP_TABLES) {
        const rows = snapshot.supabase[tbl] || [];
        lines.push(`-- Tabela: public.${tbl} (${rows.length} registro(s))`);
        if (rows.length === 0) {
            lines.push(`-- (nenhum registro exportado)`);
            lines.push('');
            continue;
        }

        // Unir todas as colunas presentes nos registros da tabela
        const colSet = new Set();
        rows.forEach(r => Object.keys(r || {}).forEach(k => colSet.add(k)));
        const cols = Array.from(colSet);
        const colListSql = cols.map(c => `"${c.replace(/"/g, '""')}"`).join(', ');

        rows.forEach(r => {
            const valsSql = cols.map(c => _sqlEscapeValue(r[c])).join(', ');
            lines.push(`INSERT INTO public."${tbl}" (${colListSql}) VALUES (${valsSql}) ON CONFLICT DO NOTHING;`);
        });
        lines.push('');
    }

    lines.push('COMMIT;');
    lines.push('');

    if (snapshot.meta.warnings && snapshot.meta.warnings.length > 0) {
        lines.push('-- AVISOS DURANTE A EXPORTAÇÃO:');
        snapshot.meta.warnings.forEach(w => lines.push(`--   * ${w}`));
        lines.push('');
    }

    const localKeys = Object.keys(snapshot.localStorage || {});
    if (localKeys.length > 0) {
        lines.push(`-- DADOS LOCAIS (localStorage - ${localKeys.length} chave(s)):`);
        localKeys.forEach(k => {
            lines.push(`--   ${k} = ${JSON.stringify(snapshot.localStorage[k])}`);
        });
    }

    return lines.join('\n');
}

function _updateBackupCountUI(counts) {
    if (!counts) return;
    Object.entries(counts).forEach(([key, val]) => {
        const el = document.getElementById(`backup-count-${key}`);
        if (el) el.textContent = String(val);
    });
}

async function _runBackupExport(format, btnEl) {
    if (typeof isAdmin === 'function' && !isAdmin()) {
        showToast('Acesso restrito ao administrador.', 'error');
        return;
    }

    const origHtml = btnEl ? btnEl.innerHTML : '';
    if (btnEl) {
        btnEl.disabled = true;
        btnEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Exportando...';
    }

    try {
        const snapshot = await collectFullDatabaseSnapshot();
        _updateBackupCountUI(snapshot.meta.counts);
        const stamp = _getBackupFileStamp();

        if (format === 'json') {
            _triggerTextDownload(
                JSON.stringify(snapshot, null, 2),
                `backup_completo_ponto_${stamp}.json`,
                'application/json;charset=utf-8'
            );
            showToast('Backup completo em JSON exportado com sucesso!', 'success');
        } else if (format === 'sql') {
            const sql = buildFullDatabaseSQL(snapshot);
            _triggerTextDownload(
                sql,
                `backup_completo_ponto_${stamp}.sql`,
                'application/sql;charset=utf-8'
            );
            showToast('Backup completo em SQL exportado com sucesso!', 'success');
        } else if (format === 'excel') {
            if (typeof XLSX === 'undefined' || !XLSX.utils) {
                showToast('Biblioteca de Excel não carregada. Recarregue a página com internet.', 'error');
                return;
            }
            const wb = XLSX.utils.book_new();

            // Aba 1: Resumo
            const summaryRows = [
                ['BACKUP COMPLETO DA BASE DE DADOS — SUPABASE'],
                ['Sistema:', snapshot.meta.system],
                ['Exportado em:', snapshot.meta.exportedAtBR],
                ['Exportado por:', snapshot.meta.exportedBy],
                [],
                ['Tabela / Origem', 'Quantidade de Registros'],
                ['users (Supabase)', snapshot.meta.counts.users],
                ['registros (Supabase)', snapshot.meta.counts.registros],
                ['settings (Supabase)', snapshot.meta.counts.settings],
                ['mp_ativos (Supabase)', snapshot.meta.counts.mp_ativos],
                ['localStorage (navegador)', snapshot.meta.counts.local]
            ];
            if (snapshot.meta.warnings.length > 0) {
                summaryRows.push([], ['Avisos durante a exportação:']);
                snapshot.meta.warnings.forEach(w => summaryRows.push([w]));
            }
            const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
            wsSummary['!cols'] = [{ wch: 36 }, { wch: 28 }];
            XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumo Backup');

            // Abas por tabela Supabase
            const serializeCell = (v) => {
                if (v === null || v === undefined) return '';
                if (typeof v === 'object') return JSON.stringify(v);
                return v;
            };

            BACKUP_TABLES.forEach(tbl => {
                const rows = snapshot.supabase[tbl] || [];
                let ws;
                if (rows.length === 0) {
                    ws = XLSX.utils.aoa_to_sheet([['Tabela sem registros no momento da exportação']]);
                    ws['!cols'] = [{ wch: 46 }];
                } else {
                    const colSet = new Set();
                    rows.forEach(r => Object.keys(r || {}).forEach(k => colSet.add(k)));
                    const cols = Array.from(colSet);
                    const aoa = [cols, ...rows.map(r => cols.map(c => serializeCell(r[c])))];
                    ws = XLSX.utils.aoa_to_sheet(aoa);
                    ws['!cols'] = cols.map(c => ({ wch: Math.max(14, Math.min(44, c.length + 10)) }));
                }
                XLSX.utils.book_append_sheet(wb, ws, tbl.substring(0, 31));
            });

            // Aba localStorage
            const localEntries = Object.entries(snapshot.localStorage || {}).map(([k, v]) => [k, serializeCell(v)]);
            const wsLocal = XLSX.utils.aoa_to_sheet(
                [['Chave', 'Valor'], ...(localEntries.length > 0 ? localEntries : [['(nenhum dado local)', '']])]
            );
            wsLocal['!cols'] = [{ wch: 40 }, { wch: 70 }];
            XLSX.utils.book_append_sheet(wb, wsLocal, 'localStorage');

            XLSX.writeFile(wb, `backup_completo_ponto_${stamp}.xlsx`);
            showToast('Backup completo em Excel exportado com sucesso!', 'success');
        }
    } catch (err) {
        console.error('[Backup] Erro ao exportar base de dados:', err);
        showToast('Erro ao exportar base de dados: ' + (err.message || err), 'error');
    } finally {
        if (btnEl) {
            btnEl.disabled = false;
            btnEl.innerHTML = origHtml;
        }
    }
}

async function _refreshBackupCountsSilently() {
    try {
        const snapshot = await collectFullDatabaseSnapshot();
        _updateBackupCountUI(snapshot.meta.counts);
    } catch (_) {}
}

async function initAdminDangerPanel() {
    const panel = document.getElementById('adm-danger-panel');
    if (!panel) return;

    await _refreshBackupCountsSilently();

    if (_dangerPanelBound) return;
    _dangerPanelBound = true;

    const btnJson  = document.getElementById('btn-export-db-json');
    const btnSql   = document.getElementById('btn-export-db-sql');
    const btnExcel = document.getElementById('btn-export-db-excel');
    const btnReset = document.getElementById('btn-reset-system');
    const trigger  = document.getElementById('btn-toggle-danger');

    if (btnJson)  btnJson.addEventListener('click',  () => _runBackupExport('json', btnJson));
    if (btnSql)   btnSql.addEventListener('click',   () => _runBackupExport('sql', btnSql));
    if (btnExcel) btnExcel.addEventListener('click', () => _runBackupExport('excel', btnExcel));
    if (trigger)  trigger.addEventListener('click',  () => {
        if (panel.classList.contains('is-open')) _refreshBackupCountsSilently();
    });

    if (btnReset) {
        btnReset.addEventListener('click', async () => {
            if (typeof isAdmin === 'function' && !isAdmin()) {
                showToast('Acesso negado. Apenas administradores podem resetar o sistema.', 'error');
                return;
            }

            if (!confirm('ATENÇÃO: Isso irá apagar todos os usuários e registros de ponto!\nAs configurações visuais (nome, logo, cores) serão mantidas.\n\nDeseja continuar?')) return;
            if (!confirm('TEM CERTEZA ABSOLUTA? Esta ação é irreversível e você será deslogado.')) return;

            const btnOriginal = btnReset.innerHTML;
            btnReset.disabled = true;
            btnReset.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Resetando...';

            try {
                const currentSettings = await db.settings.get('global');
                const identityBackup = {
                    systemName:   currentSettings?.systemName   || 'PontoMax',
                    primaryColor: currentSettings?.primaryColor || '#0066cc',
                    logoUrl:      currentSettings?.logoUrl      || '',
                    theme:        currentSettings?.theme        || 'light',
                    filters:      currentSettings?.filters      || {}
                };

                await db.users.clear();
                await db.timeRecords.clear();
                await db.settings.update('global', identityBackup);

                showToast('Sistema resetado! Configurações visuais mantidas. Redirecionando...', 'success');

                setTimeout(async () => {
                    currentUser = null;
                    await _supabase.auth.signOut();
                    window.location.href = 'login.html';
                }, 2000);
            } catch (error) {
                console.error('[Painel Admin] Erro ao resetar sistema:', error);
                showToast('Erro ao resetar o sistema: ' + (error.message || error), 'error');
                btnReset.disabled = false;
                btnReset.innerHTML = btnOriginal;
            }
        });
    }
}
