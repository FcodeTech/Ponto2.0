// js/configuracoes.js
// Script dedicado à página de Configurações do Sistema

(function () {
    'use strict';

    // ── Estado local ───────────────────────────────────────────
    let _selectedColor = '#0066cc';
    let _selectedFile  = null;  // File object do input
    let _currentLogoUrl = '';   // URL atual salva no banco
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
        await _loadCurrentSettings();
        _bindThemeAccordion();
        _renderThemeCards();
        _bindCltAccordion();
        _updateCltActiveCount();
        _bindColorButtons();
        _bindResetThemeAccent();
        _bindFileInput();
        _bindRemoveLogo();
        _bindSaveButton();
        _bindResetButton();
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

            // Logo atual
            if (settings.logoUrl) {
                _currentLogoUrl = settings.logoUrl;
                _showLogoPreview(settings.logoUrl);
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
    // Bind: input de arquivo (logo)
    // ─────────────────────────────────────────────────────────
    function _bindFileInput() {
        const fileInput = document.getElementById('config-logo-file');
        if (!fileInput) return;

        fileInput.addEventListener('change', function (e) {
            const file = e.target.files[0];
            if (!file) return;

            // Validação de tipo
            if (!file.type.startsWith('image/')) {
                showToast('Selecione um arquivo de imagem válido (PNG, JPG, etc.).', 'error');
                fileInput.value = '';
                return;
            }

            // Validação de tamanho (máx 2MB)
            if (file.size > 2 * 1024 * 1024) {
                showToast('A imagem deve ter no máximo 2MB.', 'error');
                fileInput.value = '';
                return;
            }

            _selectedFile = file;

            // Preview local imediato
            const reader = new FileReader();
            reader.onload = function (evt) {
                _showLogoPreview(evt.target.result);
            };
            reader.readAsDataURL(file);
        });
    }

    // ─────────────────────────────────────────────────────────
    // Exibir preview da logo
    // ─────────────────────────────────────────────────────────
    function _showLogoPreview(src) {
        const previewImg = document.getElementById('config-logo-preview');
        const previewContainer = document.getElementById('config-logo-preview-container');
        if (previewImg && previewContainer) {
            previewImg.src = src;
            previewContainer.style.display = 'flex';
        }
    }

    function _hideLogoPreview() {
        const previewContainer = document.getElementById('config-logo-preview-container');
        const previewImg = document.getElementById('config-logo-preview');
        if (previewContainer) previewContainer.style.display = 'none';
        if (previewImg) previewImg.src = '';
        _currentLogoUrl = '';
        _selectedFile = null;
        const fileInput = document.getElementById('config-logo-file');
        if (fileInput) fileInput.value = '';
    }

    // ─────────────────────────────────────────────────────────
    // Bind: botão Remover Logo
    // ─────────────────────────────────────────────────────────
    function _bindRemoveLogo() {
        const btnRemove = document.getElementById('btn-remove-logo');
        if (!btnRemove) return;
        btnRemove.addEventListener('click', () => {
            if (!confirm('Remover a logo atual? Ela será excluída ao salvar as configurações.')) return;
            _hideLogoPreview();
            showToast('Logo removida. Clique em "Salvar Configurações" para confirmar.', 'info');
        });
    }

    // ─────────────────────────────────────────────────────────
    // Upload da logo para o Supabase Storage
    // ─────────────────────────────────────────────────────────
    async function _uploadLogoToStorage(file) {
        // Obter user_id para isolar no storage
        const { data: { session } } = await _supabase.auth.getSession();
        const userId = session?.user?.id;
        if (!userId) throw new Error('Usuário não autenticado para upload');

        const ext = file.name.split('.').pop() || 'png';
        const filePath = `${userId}/logo.${ext}`;

        // Remover arquivo anterior (ignorar erro se não existir)
        await _supabase.storage.from('system-assets').remove([filePath]).catch(() => {});

        const { data, error } = await _supabase.storage
            .from('system-assets')
            .upload(filePath, file, {
                cacheControl: '3600',
                upsert: true,
                contentType: file.type
            });

        if (error) throw error;

        // Obter URL pública
        const { data: urlData } = _supabase.storage
            .from('system-assets')
            .getPublicUrl(filePath);

        // Adicionar cache-buster para forçar reload da imagem
        return urlData.publicUrl + '?t=' + Date.now();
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

                let logoUrl = _currentLogoUrl;

                // Se há novo arquivo selecionado, fazer upload
                if (_selectedFile) {
                    showToast('Enviando logo para o servidor...', 'info');
                    logoUrl = await _uploadLogoToStorage(_selectedFile);
                    _selectedFile = null; // reset após upload
                    _currentLogoUrl = logoUrl;
                }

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
                    logoUrl:                    logoUrl,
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

    // ─────────────────────────────────────────────────────────
    // Bind: botão Resetar Sistema
    // ─────────────────────────────────────────────────────────
    function _bindResetButton() {
        const btnReset = document.getElementById('btn-reset-system');
        if (!btnReset) return;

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
                // Salvar backup das configurações visuais na memória
                const currentSettings = await db.settings.get('global');
                const identityBackup = {
                    systemName:   currentSettings?.systemName   || 'PontoMax',
                    primaryColor: currentSettings?.primaryColor || '#0066cc',
                    logoUrl:      currentSettings?.logoUrl      || '',
                    theme:        currentSettings?.theme        || 'light'
                };

                // Apagar todos os usuários exceto o atual
                await db.users.clear();
                // Apagar todos os registros
                await db.timeRecords.clear();

                // Restaurar configurações visuais no banco (reinsere para o admin atual)
                await db.settings.update('global', identityBackup);

                showToast('Sistema resetado! Configurações visuais mantidas. Redirecionando...', 'success');

                setTimeout(async () => {
                    currentUser = null;
                    await _supabase.auth.signOut();
                    window.location.href = 'login.html';
                }, 2000);

            } catch (error) {
                console.error('[Configurações] Erro ao resetar:', error);
                showToast('Erro ao resetar o sistema: ' + (error.message || error), 'error');
                btnReset.disabled = false;
                btnReset.innerHTML = btnOriginal;
            }
        });
    }

})();
