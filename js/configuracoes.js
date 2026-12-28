// js/configuracoes.js
// Script dedicado à página de Configurações do Sistema

(function () {
    'use strict';

    // ── Estado local ───────────────────────────────────────────
    let _selectedColor = '#0066cc';
    let _avatarControlsBound = false;
    let _themePrefs = {
        lightStyle: 'default-light',
        darkStyle: 'default-dark',
        useCustomAccent: false,
        customAccent: ''
    };
    let _activeThemeMode = 'light';
    let _existingFilters = {};

    // ── Init (chamado após initDashboard restaurar sessão) ────
    window.initConfiguracoes = async function () {
        if (typeof window.applyConfigCardsPermissionsToDOM === 'function') {
            window.applyConfigCardsPermissionsToDOM();
        }
        await _loadCurrentSettings();
        _bindThemeAccordion();
        _renderThemeCards();
        _bindCltAccordion();
        _updateCltActiveCount();
        _bindColorButtons();
        _bindResetThemeAccent();
        _initUnifiedAvatarControl();
        _bindSaveButton();
    };

    // ─────────────────────────────────────────────────────────
    // Acordeão: Cálculos Trabalhistas (CLT)
    // ─────────────────────────────────────────────────────────
    const _cltToggleIds = [
        'checkbox-inss',
        'checkbox-irrf',
        'checkbox-noturno',
        'checkbox-fgts',
        'checkbox-13',
        'checkbox-ferias'
    ];
    let _cltAccordionBound = false;

    function _updateCltActiveCount() {
        const badge = document.getElementById('clt-active-count');
        let active = 0;
        _cltToggleIds.forEach(id => {
            const el = document.getElementById(id);
            const isChecked = !!(el && el.checked);
            if (isChecked) active++;

            const pill = document.querySelector(`.clt-mini-pill[data-pill-for="${id}"]`);
            if (pill) pill.classList.toggle('is-on', isChecked);

            const card = document.querySelector(`.clt-item-card[data-card-for="${id}"]`);
            if (card) {
                card.classList.toggle('is-active', isChecked);
                const statusEl = card.querySelector('.clt-item-status');
                if (statusEl) statusEl.textContent = isChecked ? 'Ativo' : 'Inativo';
            }
        });
        if (badge) badge.textContent = `${active} de ${_cltToggleIds.length} ativos`;
    }

    function _setCltPanelOpen(isOpen) {
        const panel = document.getElementById('config-clt-panel');
        const trigger = document.getElementById('btn-toggle-clt-panel');
        const label = document.getElementById('clt-toggle-label');
        if (!panel) return;
        panel.classList.toggle('is-open', !!isOpen);
        if (trigger) trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        if (label) label.textContent = isOpen ? 'Recolher' : 'Expandir';
    }

    function _bindCltAccordion() {
        if (_cltAccordionBound) return;
        _cltAccordionBound = true;

        const trigger = document.getElementById('btn-toggle-clt-panel');
        const panel = document.getElementById('config-clt-panel');
        if (trigger && panel) {
            const toggle = () => _setCltPanelOpen(!panel.classList.contains('is-open'));
            trigger.addEventListener('click', toggle);
            trigger.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggle();
                }
            });
            _setCltPanelOpen(false);
        }

        _cltToggleIds.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('change', _updateCltActiveCount);
        });
    }

    // ─────────────────────────────────────────────────────────
    // Carregar configurações atuais e popular os campos
    // ─────────────────────────────────────────────────────────
    async function _loadCurrentSettings() {
        try {
            const settings = await db.settings.get('global');
            if (!settings) return;

            // Nome do sistema
            const nameInput = document.getElementById('config-system-name');
            if (nameInput) nameInput.value = settings.systemName || '';

            // Guardar filters existentes para não sobrescrever filtros salvos
            _existingFilters = (settings.filters && typeof settings.filters === 'object')
                ? { ...settings.filters }
                : {};

            // Preferências de tema (Claros & Escuros separados)
            _activeThemeMode = settings.theme || localStorage.getItem('user_theme') || 'light';
            if (typeof window.getSavedThemePrefs === 'function') {
                _themePrefs = window.getSavedThemePrefs(settings);
            }

            // Cor principal — marcar botão ativo
            if (settings.primaryColor) {
                _selectedColor = settings.primaryColor;
            }
            if (_themePrefs.useCustomAccent && _themePrefs.customAccent) {
                _selectedColor = _themePrefs.customAccent;
            }
            document.querySelectorAll('.color-btn').forEach(btn => {
                btn.classList.toggle('active', _themePrefs.useCustomAccent && btn.dataset.color === _selectedColor);
            });

            // Toggles
            const inssSwitch = document.getElementById('checkbox-inss');
            if (inssSwitch) inssSwitch.checked = !!settings.inssCalculation;

            const irrfSwitch = document.getElementById('checkbox-irrf');
            if (irrfSwitch) irrfSwitch.checked = !!settings.irrfCalculation;

            const noturnoSwitch = document.getElementById('checkbox-noturno');
            if (noturnoSwitch) noturnoSwitch.checked = !!settings.noturnoCalculation;

            const fgtsSwitch = document.getElementById('checkbox-fgts');
            if (fgtsSwitch) fgtsSwitch.checked = !!settings.fgtsCalculation;

            const decimoSwitch = document.getElementById('checkbox-13');
            if (decimoSwitch) decimoSwitch.checked = !!settings.decimoTerceiroCalculation;

            const feriasSwitch = document.getElementById('checkbox-ferias');
            if (feriasSwitch) feriasSwitch.checked = (settings.feriasCalculation !== undefined && settings.feriasCalculation !== null) ? !!settings.feriasCalculation : (localStorage.getItem('ponto_ferias_calculation') !== 'false');

        } catch (e) {
            console.error('[Configurações] Erro ao carregar settings:', e);
        }
    }

    // ─────────────────────────────────────────────────────────
    // Acordeão e Catálogo: Tema e Cores (Claros & Escuros)
    // ─────────────────────────────────────────────────────────
    let _themeAccordionBound = false;

    function _setThemePanelOpen(isOpen) {
        const panel = document.getElementById('config-theme-panel');
        const trigger = document.getElementById('btn-toggle-theme-panel');
        const label = document.getElementById('theme-toggle-label');
        if (!panel) return;
        panel.classList.toggle('is-open', !!isOpen);
        if (trigger) trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        if (label) label.textContent = isOpen ? 'Recolher' : 'Expandir';
    }

    function _bindThemeAccordion() {
        if (_themeAccordionBound) return;
        _themeAccordionBound = true;

        const trigger = document.getElementById('btn-toggle-theme-panel');
        const panel = document.getElementById('config-theme-panel');
        if (trigger && panel) {
            const toggle = () => _setThemePanelOpen(!panel.classList.contains('is-open'));
            trigger.addEventListener('click', toggle);
            trigger.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggle();
                }
            });
            _setThemePanelOpen(false);
        }
    }

    function _updateThemeBadges() {
        const catalog = window.THEME_CATALOG || [];
        const currentMode = document.documentElement.getAttribute('data-theme') || _activeThemeMode || 'light';
        const lightObj = catalog.find(t => t.id === _themePrefs.lightStyle) || { name: 'Padrão Claro' };
        const darkObj  = catalog.find(t => t.id === _themePrefs.darkStyle)  || { name: 'Padrão Escuro' };
        const activeObj = currentMode === 'dark' ? darkObj : lightObj;

        const badge = document.getElementById('theme-active-badge');
        if (badge) {
            badge.textContent = `${activeObj.name} • ${currentMode === 'dark' ? 'Escuro' : 'Claro'}`;
        }

        const pillLight = document.getElementById('theme-pill-light');
        if (pillLight) pillLight.textContent = lightObj.name;

        const pillDark = document.getElementById('theme-pill-dark');
        if (pillDark) pillDark.textContent = darkObj.name;

        const pillAccentWrap = document.getElementById('theme-pill-accent-wrap');
        const pillAccent = document.getElementById('theme-pill-accent');
        if (pillAccent) {
            pillAccent.textContent = _themePrefs.useCustomAccent && _themePrefs.customAccent
                ? _themePrefs.customAccent.toUpperCase()
                : 'Tema';
        }
        if (pillAccentWrap) {
            pillAccentWrap.classList.toggle('is-on', !!(_themePrefs.useCustomAccent && _themePrefs.customAccent));
            if (_themePrefs.useCustomAccent && _themePrefs.customAccent) {
                pillAccentWrap.style.setProperty('--pill-color', _themePrefs.customAccent);
            }
        }
    }

    function _renderThemeCards() {
        const lightGrid = document.getElementById('theme-grid-light');
        const darkGrid  = document.getElementById('theme-grid-dark');
        const catalog   = window.THEME_CATALOG || [];
        if (!lightGrid || !darkGrid || catalog.length === 0) return;

        const buildCard = (t, isSelected) => `
            <button type="button" class="theme-style-card ${isSelected ? 'is-selected' : ''}" data-theme-id="${t.id}" data-theme-mode="${t.mode}" style="--t-accent: ${t.primary};">
                <div class="theme-preview-swatch" style="background: ${t.preview};">
                    <span class="theme-preview-check"><i class="fa-solid fa-check"></i></span>
                </div>
                <div class="theme-style-name">${t.name}</div>
                <div class="theme-style-desc">${t.desc}</div>
            </button>
        `;

        lightGrid.innerHTML = catalog.filter(t => t.mode === 'light')
            .map(t => buildCard(t, _themePrefs.lightStyle === t.id)).join('');
        darkGrid.innerHTML = catalog.filter(t => t.mode === 'dark')
            .map(t => buildCard(t, _themePrefs.darkStyle === t.id)).join('');

        document.querySelectorAll('.theme-style-card').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.themeId;
                const mode = btn.dataset.themeMode;
                if (mode === 'dark') {
                    _themePrefs.darkStyle = id;
                } else {
                    _themePrefs.lightStyle = id;
                }
                _activeThemeMode = mode;
                // Ao escolher um tema completo, restaura a cor fiel do tema
                _themePrefs.useCustomAccent = false;

                document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));

                if (typeof window.applyThemeVisuals === 'function') {
                    window.applyThemeVisuals(mode, _themePrefs, '');
                }

                // Sincroniza iframe de finanças se presente
                const financeFrame = document.getElementById('frame-app-finances');
                if (financeFrame && financeFrame.contentWindow) {
                    try {
                        financeFrame.contentWindow.postMessage({ type: 'SET_THEME', theme: mode }, '*');
                    } catch (_) {}
                }

                _renderThemeCards();
                _updateThemeBadges();
            });
        });

        _updateThemeBadges();
    }

    // Expõe sync para quando o switch Claro/Escuro do topo for alternado
    window.syncThemeCardsSelectionUI = function () {
        _activeThemeMode = document.documentElement.getAttribute('data-theme') || 'light';
        _updateThemeBadges();
    };

    function _bindResetThemeAccent() {
        const btn = document.getElementById('btn-reset-theme-accent');
        if (!btn) return;
        btn.addEventListener('click', () => {
            _themePrefs.useCustomAccent = false;
            _themePrefs.customAccent = '';
            document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
            const currentMode = document.documentElement.getAttribute('data-theme') || _activeThemeMode || 'light';
            if (typeof window.applyThemeVisuals === 'function') {
                window.applyThemeVisuals(currentMode, _themePrefs, '');
            }
            _updateThemeBadges();
            showToast('Cor original do tema restaurada.', 'info');
        });
    }

    // ─────────────────────────────────────────────────────────
    // Bind: botões de cor
    // ─────────────────────────────────────────────────────────
    function _bindColorButtons() {
        const colorBtns = document.querySelectorAll('.color-btn');
        colorBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                colorBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                _selectedColor = btn.dataset.color;
                _themePrefs.useCustomAccent = true;
                _themePrefs.customAccent = _selectedColor;

                const currentMode = document.documentElement.getAttribute('data-theme') || _activeThemeMode || 'light';
                if (typeof window.applyThemeVisuals === 'function') {
                    window.applyThemeVisuals(currentMode, _themePrefs, _selectedColor);
                } else {
                    document.documentElement.style.setProperty('--primary-color', _selectedColor);
                }
                try { localStorage.setItem('user_primary_color', _selectedColor); } catch (_) {}
                _updateThemeBadges();
            });
        });
    }

    // ─────────────────────────────────────────────────────────
    // Controle unificado de Foto de Perfil (mesmo sistema de Perfil/Funcionários/Admin)
    // ─────────────────────────────────────────────────────────
    function _refreshConfigAvatarPreview() {
        const previewEl = document.getElementById('config-avatar-preview');
        const removeBtn = document.getElementById('btn-config-photo-remove');
        const sidebarAvatar = document.querySelector('.user-info .avatar');
        const u = (typeof currentUser !== 'undefined' && currentUser) ? currentUser : null;

        if (previewEl) {
            previewEl.style.setProperty('--emp-color', (u && u.profileColor) || _selectedColor || '#0066cc');
            if (typeof window.applyAvatarToElement === 'function') {
                window.applyAvatarToElement(previewEl, u, 'initials');
            } else {
                previewEl.textContent = (u && u.name) ? u.name.trim().slice(0, 2).toUpperCase() : '?';
            }
        }
        if (removeBtn) {
            removeBtn.style.display = (u && u.avatarUrl) ? 'inline-flex' : 'none';
        }
        if (sidebarAvatar && u && typeof window.applyAvatarToElement === 'function') {
            window.applyAvatarToElement(sidebarAvatar, u, 'icon');
        }
    }

    function _initUnifiedAvatarControl() {
        _refreshConfigAvatarPreview();
        if (_avatarControlsBound) return;

        const btnSelect = document.getElementById('btn-config-photo-select');
        const btnRemove = document.getElementById('btn-config-photo-remove');
        const fileInput = document.getElementById('config-avatar-input');
        if (!btnSelect || !fileInput) return;
        _avatarControlsBound = true;

        btnSelect.addEventListener('click', () => fileInput.click());

        fileInput.addEventListener('change', async (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            if (typeof currentUser === 'undefined' || !currentUser || !currentUser.id) {
                showToast('Usuário não identificado. Recarregue a página.', 'error');
                fileInput.value = '';
                return;
            }
            if (typeof window.isValidImageFile === 'function' && !window.isValidImageFile(file)) {
                showToast('Selecione um arquivo de imagem válido (PNG, JPG, WEBP, GIF, SVG, AVIF, HEIC, BMP, TIFF, etc.).', 'error');
                fileInput.value = '';
                return;
            }

            const origHtml = btnSelect.innerHTML;
            btnSelect.disabled = true;
            btnSelect.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Enviando...';

            try {
                const res = await window.uploadUserAvatar(currentUser.id, file);
                currentUser.avatarUrl = res.url;
                if (typeof window.syncLastUserAvatar === 'function') {
                    window.syncLastUserAvatar(currentUser);
                }
                _refreshConfigAvatarPreview();
                if (res.storage === 'local') {
                    showToast('Foto salva localmente (configure o Storage do Supabase para sincronizar entre dispositivos).', 'warning');
                } else {
                    showToast('Foto de perfil atualizada em todo o sistema!', 'success');
                }
            } catch (err) {
                console.error('[Configurações] Erro ao enviar foto:', err);
                showToast('Erro ao enviar foto: ' + (err.message || err), 'error');
            } finally {
                btnSelect.disabled = false;
                btnSelect.innerHTML = origHtml;
                fileInput.value = '';
            }
        });

        if (btnRemove) {
            btnRemove.addEventListener('click', async () => {
                if (typeof currentUser === 'undefined' || !currentUser || !currentUser.avatarUrl) return;
                if (!confirm('Remover sua foto de perfil? As iniciais voltarão a aparecer em todo o sistema.')) return;

                btnRemove.disabled = true;
                try {
                    await window.removeUserAvatar(currentUser.id);
                    currentUser.avatarUrl = null;
                    if (typeof window.syncLastUserAvatar === 'function') {
                        window.syncLastUserAvatar(currentUser);
                    }
                    _refreshConfigAvatarPreview();
                    showToast('Foto de perfil removida.', 'info');
                } catch (err) {
                    console.error('[Configurações] Erro ao remover foto:', err);
                    showToast('Erro ao remover foto: ' + (err.message || err), 'error');
                } finally {
                    btnRemove.disabled = false;
                }
            });
        }
    }

    // ─────────────────────────────────────────────────────────
    // Bind: botão Salvar Configurações
    // ─────────────────────────────────────────────────────────
    function _bindSaveButton() {
        const btnSave = document.getElementById('btn-save-settings');
        if (!btnSave) return;

        btnSave.addEventListener('click', async () => {
            const originalHtml = btnSave.innerHTML;
            btnSave.disabled = true;
            btnSave.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';

            try {
                const sysName = (document.getElementById('config-system-name')?.value || '').trim() || 'PontoMax';
                const inssCalculation = document.getElementById('checkbox-inss')?.checked ?? false;
                const irrfCalculation = document.getElementById('checkbox-irrf')?.checked ?? false;
                const noturnoCalculation = document.getElementById('checkbox-noturno')?.checked ?? false;
                const fgtsCalculation = document.getElementById('checkbox-fgts')?.checked ?? false;
                const decimoTerceiroCalculation = document.getElementById('checkbox-13')?.checked ?? false;
                const feriasCalculation = document.getElementById('checkbox-ferias')?.checked ?? true;

                const currentMode = document.documentElement.getAttribute('data-theme') || _activeThemeMode || 'light';
                const updatedFilters = {
                    ..._existingFilters,
                    themePrefs: {
                        lightStyle: _themePrefs.lightStyle,
                        darkStyle: _themePrefs.darkStyle,
                        useCustomAccent: !!_themePrefs.useCustomAccent,
                        customAccent: _themePrefs.customAccent || ''
                    }
                };
                _existingFilters = updatedFilters;

                const newSettings = {
                    theme:                      currentMode,
                    primaryColor:               _selectedColor,
                    systemName:                 sysName,
                    inssCalculation:            inssCalculation,
                    irrfCalculation:            irrfCalculation,
                    noturnoCalculation:         noturnoCalculation,
                    fgtsCalculation:            fgtsCalculation,
                    decimoTerceiroCalculation:  decimoTerceiroCalculation,
                    feriasCalculation:          feriasCalculation,
                    filters:                    updatedFilters
                };

                await db.settings.update('global', newSettings);
                try {
                    localStorage.setItem('user_primary_color', _selectedColor);
                } catch (_) {}

                // Aplicar configurações imediatamente na UI
                await applyGlobalSettings();
                _updateThemeBadges();

                showToast('Configurações salvas com sucesso!', 'success');

            } catch (err) {
                console.error('[Configurações] Erro ao salvar:', err);
                showToast('Erro ao salvar configurações: ' + (err.message || err), 'error');
            } finally {
                btnSave.disabled = false;
                btnSave.innerHTML = originalHtml;
            }
        });
    }

})();
