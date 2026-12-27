// js/app.js

// ── CATÁLOGO GLOBAL DE TEMAS (Claro & Escuro) ────────────────────────────────
window.THEME_CATALOG = [
    // Claros — Padrão e Coleções Originais
    { id: 'default-light', mode: 'light', name: 'Padrão Claro',       desc: 'Clean clássico azul',            primary: '#0066cc', preview: 'linear-gradient(135deg, #f4f6f9 0%, #ffffff 55%, #0066cc 100%)' },
    { id: 'marketly',      mode: 'light', name: 'Marketly Vibrant',   desc: 'Rosa, roxo e azul clean',        primary: '#ff4f9a', preview: 'linear-gradient(135deg, #ff4f9a 0%, #7c3aed 55%, #2f80ed 100%)' },
    { id: 'pastel-cream',  mode: 'light', name: 'Soft Pastel Cream',  desc: 'Creme quente e lavanda',         primary: '#9b72f2', preview: 'linear-gradient(135deg, #fdf5eb 0%, #e7ddf9 55%, #9b72f2 100%)' },
    { id: 'aurora-glass',       mode: 'light', name: 'Vidro - Aurora Glass',       desc: 'Vidro fosco iridescente',             primary: '#6366f1', preview: 'linear-gradient(135deg, #a78bfa 0%, #38bdf8 50%, #fb7185 100%)' },
    { id: 'crystal-frost',      mode: 'light', name: 'Vidro - Crystal Frost',      desc: 'Cristal gelo, violeta e menta',       primary: '#7c3aed', preview: 'linear-gradient(135deg, #e7ecf3 0%, #8b5cf6 52%, #14b8a6 100%)' },
    { id: 'liquid-glass-pearl', mode: 'light', name: 'Vidro - Liquid Glass Pearl', desc: 'Vidro pérola, índigo & aqua menta',   primary: '#635bff', preview: 'linear-gradient(135deg, #efe7e3 0%, #635bff 46%, #5eead4 78%, #d8b4fe 100%)' },
    { id: 'liquid-glass-ice',   mode: 'light', name: 'Vidro - Liquid Glass Ice',   desc: 'Vidro cristal azul-gelo & prisma',    primary: '#0ea5e9', preview: 'linear-gradient(135deg, #dceaf7 0%, #2563eb 42%, #38bdf8 72%, #c084fc 100%)' },
    // Claros — Paleta de Degradês Vibrantes (12 temas)
    { id: 'grad-neon-violet',      mode: 'light', name: 'Violeta Neon',     desc: 'Magenta, violeta e azul elétrico',  primary: '#7c3aed', preview: 'linear-gradient(135deg, #e11dff 0%, #633cff 52%, #225bff 100%)' },
    { id: 'grad-sky-pink',         mode: 'light', name: 'Céu & Rosa',       desc: 'Ciano suave, lilás e rosa choque',  primary: '#ec4899', preview: 'linear-gradient(135deg, #1ad3ee 0%, #a884f5 50%, #f0388b 100%)' },
    { id: 'grad-emerald-ocean',    mode: 'light', name: 'Esmeralda Oceano', desc: 'Verde esmeralda ao azul royal',     primary: '#059669', preview: 'linear-gradient(135deg, #10b981 0%, #0d9488 52%, #1d4ed8 100%)' },
    { id: 'grad-aqua-azure',       mode: 'light', name: 'Aqua Azul',        desc: 'Turquesa luminoso e azul profundo', primary: '#0284c7', preview: 'linear-gradient(135deg, #06d6f0 0%, #0284c7 52%, #1d4ed8 100%)' },
    { id: 'grad-solar-flame',      mode: 'light', name: 'Chama Solar',      desc: 'Amarelo dourado e laranja intenso', primary: '#ea580c', preview: 'linear-gradient(135deg, #facc15 0%, #fb923c 52%, #ea580c 100%)' },
    { id: 'grad-pearl-rose',       mode: 'light', name: 'Pérola Rose',      desc: 'Pêssego pérola e carmesim suave',   primary: '#e11d48', preview: 'linear-gradient(135deg, #f9d8c9 0%, #f472b6 55%, #e11d48 100%)' },
    { id: 'grad-mint-lime',        mode: 'light', name: 'Menta Lima',       desc: 'Lima pastel, menta e aqua fresco',  primary: '#0d9488', preview: 'linear-gradient(135deg, #b5f36b 0%, #34d399 52%, #14b8a6 100%)' },
    { id: 'grad-electric-magenta', mode: 'light', name: 'Magenta Vivo',     desc: 'Rosa elétrico e fúcsia vibrante',   primary: '#db2777', preview: 'linear-gradient(135deg, #ff1f7a 0%, #ec4899 52%, #b81466 100%)' },
    { id: 'grad-royal-orchid',     mode: 'light', name: 'Orquídea Real',    desc: 'Índigo real, violeta e orquídea',   primary: '#6d28d9', preview: 'linear-gradient(135deg, #4f46e5 0%, #8b5cf6 52%, #d946ef 100%)' },
    { id: 'grad-sunset-coral',     mode: 'light', name: 'Pôr do Sol Coral', desc: 'Âmbar dourado, coral e tangerina',  primary: '#f97316', preview: 'linear-gradient(135deg, #f59e0b 0%, #fb7185 52%, #f97316 100%)' },
    { id: 'grad-fresh-jade',       mode: 'light', name: 'Jade Fresco',      desc: 'Verde lima, jade e turquesa',       primary: '#16a34a', preview: 'linear-gradient(135deg, #84cc16 0%, #22c55e 52%, #0f9f8f 100%)' },
    { id: 'grad-berry-plum',       mode: 'light', name: 'Ameixa Fúcsia',    desc: 'Ameixa profunda e magenta nobre',   primary: '#a21caf', preview: 'linear-gradient(135deg, #701a75 0%, #c026d3 52%, #db2777 100%)' },
    // Escuros
    { id: 'default-dark',  mode: 'dark',  name: 'Padrão Escuro',      desc: 'Deep navy elegante',             primary: '#3b82f6', preview: 'linear-gradient(135deg, #0b1121 0%, #1e293b 60%, #3b82f6 100%)' },
    { id: 'neon-cyber',    mode: 'dark',  name: 'Neon Cyber',         desc: 'Preto neon ciano & magenta',     primary: '#00e5ff', preview: 'linear-gradient(135deg, #080b14 0%, #00e5ff 45%, #ec4899 100%)' },
    { id: 'carbon-pink',   mode: 'dark',  name: 'Carbon Pink',        desc: 'Grafite fosco & magenta',        primary: '#ff007f', preview: 'linear-gradient(135deg, #141417 0%, #2a1423 55%, #ff007f 100%)' },
    { id: 'obsidian-pink', mode: 'dark',  name: 'Obsidian Pink',      desc: 'Preto carvão & neon rosa',       primary: '#ff007a', preview: 'linear-gradient(135deg, #0b0b0e 0%, #1d151b 45%, #ff007a 82%, #ff3b9a 100%)' },
    { id: 'shadow-violet', mode: 'dark',  name: 'Shadow Violet',      desc: 'Roxo obsidiana luminoso',        primary: '#e879f9', preview: 'linear-gradient(135deg, #0d0917 0%, #6d28d9 52%, #e879f9 100%)' }
];

window.getSavedThemePrefs = function (settings) {
    const remote = settings && settings.filters && settings.filters.themePrefs
        ? settings.filters.themePrefs
        : null;
    const validLight = (id) => window.THEME_CATALOG.some(t => t.id === id && t.mode === 'light');
    const validDark  = (id) => window.THEME_CATALOG.some(t => t.id === id && t.mode === 'dark');

    const rawLight = (remote && remote.lightStyle) || localStorage.getItem('user_theme_light_style') || 'default-light';
    const rawDark  = (remote && remote.darkStyle)  || localStorage.getItem('user_theme_dark_style')  || 'default-dark';
    const rawAccentFlag = (remote && typeof remote.useCustomAccent === 'boolean')
        ? remote.useCustomAccent
        : (localStorage.getItem('user_theme_use_custom_accent') === 'true');
    const customAccent = (remote && remote.customAccent) || localStorage.getItem('user_theme_custom_accent') || '';

    return {
        lightStyle: validLight(rawLight) ? rawLight : 'default-light',
        darkStyle:  validDark(rawDark)   ? rawDark  : 'default-dark',
        useCustomAccent: rawAccentFlag,
        customAccent
    };
};

window.applyThemeVisuals = function (mode, prefs, fallbackPrimaryColor) {
    const resolvedMode = mode === 'dark' ? 'dark' : 'light';
    const p = prefs || window.getSavedThemePrefs();
    const styleId = resolvedMode === 'dark' ? p.darkStyle : p.lightStyle;

    document.documentElement.setAttribute('data-theme', resolvedMode);
    document.documentElement.setAttribute('data-theme-style', styleId);

    const isDefaultStyle = (styleId === 'default-light' || styleId === 'default-dark');
    if (p.useCustomAccent && p.customAccent) {
        document.documentElement.style.setProperty('--primary-color', p.customAccent);
    } else if (isDefaultStyle && fallbackPrimaryColor) {
        document.documentElement.style.setProperty('--primary-color', fallbackPrimaryColor);
    } else {
        // Deixa o CSS fiel do tema escolhido controlar --primary-color
        document.documentElement.style.removeProperty('--primary-color');
    }

    // Persistir localmente para carregamento instantâneo nas demais páginas
    try {
        localStorage.setItem('user_theme', resolvedMode);
        localStorage.setItem('user_theme_light_style', p.lightStyle);
        localStorage.setItem('user_theme_dark_style', p.darkStyle);
        localStorage.setItem('user_theme_use_custom_accent', p.useCustomAccent ? 'true' : 'false');
        if (p.customAccent) localStorage.setItem('user_theme_custom_accent', p.customAccent);
    } catch (_) {}

    const themeSwitch = document.getElementById('checkbox-theme');
    if (themeSwitch) themeSwitch.checked = (resolvedMode === 'dark');
};

// Aplica estilo salvo imediatamente antes mesmo do DOMContentLoaded para evitar flicker
(function bootstrapSavedTheme() {
    try {
        const mode = localStorage.getItem('user_theme') || 'light';
        const prefs = window.getSavedThemePrefs();
        window.applyThemeVisuals(mode, prefs, localStorage.getItem('user_primary_color') || '');
    } catch (_) {}
})();

// --- INICIALIZAÇÃO DE CONFIGURAÇÕES GLOBAIS ---
document.addEventListener('DOMContentLoaded', async () => {
    await applyGlobalSettings();
});

/**
 * Aplica as configurações globais (tema, cor, logo, nome) na página atual.
 * Funciona com logo armazenada no Supabase Storage (URL pública) ou base64 legado.
 */
async function applyGlobalSettings() {
    try {
        let settings = await db.settings.get('global');
        
        // Fallback: se não estiver logado (tela de login), busca preferências do localStorage
        if (!settings) {
            settings = {
                logoUrl: localStorage.getItem('user_logo_url') || '',
                theme: localStorage.getItem('user_theme') || 'light',
                systemName: localStorage.getItem('user_system_name') || 'Ponto Eletrônico'
            };
        } else {
            // Logado: Atualiza o localStorage com as preferências do usuário atual
            if (settings.logoUrl) localStorage.setItem('user_logo_url', settings.logoUrl);
            else localStorage.removeItem('user_logo_url');
            
            if (settings.theme) localStorage.setItem('user_theme', settings.theme);
            if (settings.systemName) localStorage.setItem('user_system_name', settings.systemName);
        }

        if (!settings) return;

        // ── Tema e Estilo de Cores ───────────────────────────
        const theme = settings.theme || localStorage.getItem('user_theme') || 'light';
        const themePrefs = window.getSavedThemePrefs(settings);
        if (settings.primaryColor) {
            try { localStorage.setItem('user_primary_color', settings.primaryColor); } catch (_) {}
        }
        window.applyThemeVisuals(theme, themePrefs, settings.primaryColor || localStorage.getItem('user_primary_color') || '');

        const financeFrame = document.getElementById('frame-app-finances');
        if (financeFrame) {
            const syncFinance = () => {
                try {
                    if (financeFrame.contentWindow) {
                        financeFrame.contentWindow.postMessage({ type: 'SET_THEME', theme }, '*');
                    }
                    if (financeFrame.contentDocument) {
                        financeFrame.contentDocument.documentElement.setAttribute('data-theme', theme);
                    }
                } catch (e) {}
            };
            syncFinance();
            financeFrame.addEventListener('load', syncFinance);
        }

        // ── Foto no Login (usa apenas a foto do perfil do usuário) ──
        if (typeof window.applyLoginLogoAvatar === 'function') {
            window.applyLoginLogoAvatar(typeof currentUser !== 'undefined' ? currentUser : null);
        }

        // Sidebar: exibir SOMENTE o nome do App (sem foto/ícone ao lado do nome)
        document.querySelectorAll('.brand-logo').forEach(el => {
            el.src = '';
            el.style.display = 'none';
        });
        document.querySelectorAll('.brand-icon-default').forEach(el => {
            el.style.display = 'none';
        });

        // ── Nome do Sistema ──────────────────────────────────
        const sysName = settings.systemName || 'PontoMax';
        document.title = document.title.replace(/PontoMax|Ponto Eletrônico/g, sysName);
        document.querySelectorAll('.brand').forEach(el => {
            el.textContent = sysName;
        });

        // Popular input de nome na página de configurações
        const nameInput = document.getElementById('config-system-name');
        if (nameInput) nameInput.value = sysName;

        // ── Toggles (página de configurações) ───────────────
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

        // ── Jornadas de Trabalho (Rótulos globais) ───────────
        if (typeof window.applyJornadaLabelsToDOM === 'function') {
            window.applyJornadaLabelsToDOM();
        }
        if (typeof window.loadJornadasConfig === 'function') {
            await window.loadJornadasConfig();
        }

    } catch (e) {
        console.error('[applyGlobalSettings] Erro ao carregar settings:', e);
    }
}

// ─────────────────────────────────────────────
// CONTROLE DE ACESSO — HELPERS GLOBAIS
// ─────────────────────────────────────────────

/** Retorna true se o usuário logado for administrador */
window.isAdmin = function() {
    return currentUser && currentUser.role === 'admin';
};

/**
 * Verifica se o usuário tem acesso à página atual.
 * Se não tiver, redireciona para index.html.
 * @param {string} requiredRole - 'admin' para páginas restritas ao admin
 */
window.enforceAccessControl = function(requiredRole = 'admin') {
    // A verificação ocorre após a sessão ser restaurada (currentUser disponível)
    if (!currentUser) {
        window.location.href = 'login.html';
        return false;
    }
    if (requiredRole === 'admin' && currentUser.role !== 'admin') {
        showToast('Acesso restrito. Redirecionando...', 'error');
        setTimeout(() => { window.location.href = 'index.html'; }, 1000);
        return false;
    }
    return true;
};

// --- DASHBOARD UI INITIALIZATION ---
async function initDashboard() {
    if (!currentUser) return;

    // Set user details in Sidebar
    document.getElementById('sidebar-user-name').textContent = currentUser.name;
    document.getElementById('sidebar-user-role').textContent = currentUser.role === 'admin' ? 'Administrador' : 'Funcionário';
    if (typeof window.syncLastUserAvatar === 'function') {
        window.syncLastUserAvatar(currentUser);
    }
    const sidebarAvatarEl = document.querySelector('.user-info .avatar');
    if (sidebarAvatarEl && typeof window.applyAvatarToElement === 'function') {
        window.applyAvatarToElement(sidebarAvatarEl, currentUser, 'icon');
    }

    // Mostrar/ocultar itens de menu admin-only conforme a role
    const adminMenus = document.querySelectorAll('.admin-only');
    adminMenus.forEach(menu => {
        if (currentUser.role === 'admin') {
            menu.style.display = 'flex';
        } else {
            menu.style.display = 'none';
        }
    });

    // Carregar e aplicar permissões individuais de menus por usuário (Supabase + cache local)
    if (typeof window.loadMenuPermissions === 'function') {
        await window.loadMenuPermissions();
    }
    if (typeof window.applyMenuPermissionsToDOM === 'function') {
        window.applyMenuPermissionsToDOM();
    }
    if (typeof window.enforceCurrentPageMenuPermission === 'function') {
        const allowed = window.enforceCurrentPageMenuPermission();
        if (!allowed) return;
    }
    
    // Config values
    const profileSalario = document.getElementById('profile-salario');
    if (profileSalario && currentUser.baseSalary) {
        profileSalario.value = currentUser.baseSalary;
    }

    // Sincronizar configuração global de jornadas antes de inicializar as telas
    if (typeof window.loadJornadasConfig === 'function') {
        await window.loadJornadasConfig();
    }

    // Initialize specific pages
    if (document.getElementById('dashboard-content')) {
        if (typeof initDashboardFilters === 'function') await initDashboardFilters();
        updateDashboardStats();
    }
    if (document.getElementById('relatorios-content')) loadReportsData();
    if (document.getElementById('funcionarios-content') && typeof initEmployeesScreen === 'function') {
        initEmployeesScreen();
    }
    if (document.getElementById('registro-content') && typeof initTimeTrackerDefaults === 'function') {
        initTimeTrackerDefaults();
    }
    if (document.getElementById('perfil-content') && typeof initPerfilScreen === 'function') {
        await initPerfilScreen();
    }
    if (document.getElementById('imc-content') && typeof initIMCScreen === 'function') {
        await initIMCScreen();
    }
}

// --- SPA NAVIGATION (REMOVIDO PARA MPA) ---
// Agora a navegação é feita por links normais no HTML.
// Apenas destacamos o menu ativo baseado na URL.
document.addEventListener('DOMContentLoaded', () => {
    const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
    const currentPath = window.location.pathname;
    
    navItems.forEach(item => {
        item.classList.remove('active');
        const href = item.getAttribute('href');
        
        if (href && href !== '#' && currentPath.endsWith(href)) {
            item.classList.add('active');
        } else if (currentPath.endsWith('/') && href === 'index.html') {
            item.classList.add('active'); // default to index
        }
    });
});

// --- SIDEBAR TOGGLE ---
const btnToggle = document.getElementById('btn-toggle-sidebar');
const btnClose = document.getElementById('btn-close-sidebar');
const sidebar = document.getElementById('sidebar');

if (btnToggle && sidebar) {
    btnToggle.addEventListener('click', () => {
        sidebar.classList.add('open');
    });
}
if (btnClose && sidebar) {
    btnClose.addEventListener('click', () => {
        sidebar.classList.remove('open');
    });
}

// --- THEME SWITCHING ---
const themeSwitch = document.getElementById('checkbox-theme');
if (themeSwitch) {
    themeSwitch.addEventListener('change', async (e) => {
        const theme = e.target.checked ? 'dark' : 'light';
        const prefs = window.getSavedThemePrefs();
        window.applyThemeVisuals(theme, prefs, localStorage.getItem('user_primary_color') || '');

        if (typeof window.syncThemeCardsSelectionUI === 'function') {
            window.syncThemeCardsSelectionUI();
        }

        const financeFrame = document.getElementById('frame-app-finances');
        if (financeFrame && financeFrame.contentWindow) {
            try {
                financeFrame.contentWindow.postMessage({ type: 'SET_THEME', theme }, '*');
                if (financeFrame.contentDocument) {
                    financeFrame.contentDocument.documentElement.setAttribute('data-theme', theme);
                }
            } catch (err) {}
        }

        try {
            await db.settings.update('global', { theme });
        } catch (err) { console.error(err); }
    });
}

// --- REALTIME CLOCK ---
function updateClock() {
    const clockEl = document.getElementById('realtime-clock');
    if(clockEl) {
        const now = new Date();
        clockEl.textContent = now.toLocaleTimeString('pt-BR');
    }
}
setInterval(updateClock, 1000);
updateClock();

// --- CONFIGURAÇÕES: lógica delegada para js/configuracoes.js ---
// Os botões de cor, upload de logo e salvamento são gerenciados por configuracoes.js.
// Aqui mantemos apenas a compatibilidade para páginas que não carregam configuracoes.js.

// --- RESET SYSTEM: delegado para configuracoes.js ---
// O botão btn-reset-system é gerenciado por js/configuracoes.js quando disponível.

// Placeholder for updateDashboardStats (Will be implemented in timeTracker.js)
window.updateDashboardStats = window.updateDashboardStats || function() {};
window.loadReportsData = window.loadReportsData || function() {};
