// js/auth.js

let currentUser = null;

// ─────────────────────────────────────────────
// VERIFICAR SESSÃO AO CARREGAR A PÁGINA
// ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
    // Aplicar configurações globais (cores, logo, nome)
    try {
        let settings = await db.settings.get('global');
        
        if (!settings) {
            settings = {
                logoUrl: localStorage.getItem('user_logo_url') || '',
                theme: localStorage.getItem('user_theme') || 'light',
                systemName: localStorage.getItem('user_system_name') || 'Ponto Eletrônico'
            };
        } else {
            if (settings.logoUrl) localStorage.setItem('user_logo_url', settings.logoUrl);
            else localStorage.removeItem('user_logo_url');
            
            if (settings.theme) localStorage.setItem('user_theme', settings.theme);
            if (settings.systemName) localStorage.setItem('user_system_name', settings.systemName);
        }

        if (settings) {
            const mode = settings.theme || localStorage.getItem('user_theme') || 'light';
            if (typeof window.applyThemeVisuals === 'function') {
                const prefs = window.getSavedThemePrefs ? window.getSavedThemePrefs(settings) : null;
                window.applyThemeVisuals(mode, prefs, settings.primaryColor || '');
            } else {
                document.documentElement.setAttribute('data-theme', mode);
                if (settings.primaryColor) {
                    document.documentElement.style.setProperty('--primary-color', settings.primaryColor);
                }
            }

            const sysName = settings.systemName || 'PontoMax';
            document.title = document.title.replace(/PontoMax|Ponto Eletrônico/g, sysName);
            document.querySelectorAll('.brand').forEach(el => el.textContent = sysName);

            // Tela de login: exibe a foto do perfil do usuário (ou ícone padrão se não houver)
            if (typeof window.applyLoginLogoAvatar === 'function') {
                window.applyLoginLogoAvatar(currentUser);
            }

            // Sidebar: exibir SOMENTE o nome do App (sem foto/ícone ao lado do nome)
            document.querySelectorAll('.brand-logo').forEach(el => {
                el.src = '';
                el.style.display = 'none';
            });
            document.querySelectorAll('.brand-icon-default').forEach(el => {
                el.style.display = 'none';
            });
        }
    } catch(e) { console.error('Erro ao carregar settings:', e); }


    const path = window.location.pathname;
    const isLoginPage = path.endsWith('login.html') || path === '/' || path.endsWith('/');

    try {
        const { data: { session } } = await _supabase.auth.getSession();

        if (session) {
            // Buscar perfil do usuário na tabela users
            currentUser = await db.users.get(session.user.id);
            window.currentUser = currentUser;
            if (currentUser && typeof window.syncLastUserAvatar === 'function') {
                window.syncLastUserAvatar(currentUser);
            }

            if (currentUser) {
                if (currentUser.role !== 'admin' && currentUser.status !== 'approved') {
                    if (isLoginPage) {
                        await _supabase.auth.signOut();
                        showToast('Sua conta está aguardando aprovação do administrador.', 'error');
                    } else {
                        document.body.innerHTML = `
                            <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100vh; background:var(--bg-color, #f4f7f6); color:var(--text-color, #333); font-family:var(--font-family, 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif); text-align:center; padding:20px;">
                                <i class="fa-solid fa-hourglass-half" style="font-size:4rem; color:var(--primary-color, #0066cc); margin-bottom:20px;"></i>
                                <h2 style="margin-bottom:10px;">Conta Pendente</h2>
                                <p style="max-width:400px; color:var(--text-muted, #777); margin-bottom:30px;">Sua conta foi criada com sucesso, mas está aguardando aprovação do administrador para acessar o sistema.</p>
                                <button onclick="window.supabase.createClient('${SUPABASE_URL}', '${SUPABASE_ANON_KEY}').auth.signOut().then(() => window.location.href='login.html')" style="padding:10px 20px; border:none; border-radius:4px; background:var(--primary-color, #0066cc); color:#fff; cursor:pointer; font-weight:600;">Voltar ao Login</button>
                            </div>
                        `;
                    }
                    return;
                }

                if (isLoginPage) {
                    window.location.href = 'index.html';
                } else {
                    if (typeof initDashboard === 'function') initDashboard();
                }
            } else {
                // Sessão existe mas sem perfil — deslogar
                await _supabase.auth.signOut();
                if (!isLoginPage) window.location.href = 'login.html';
            }
        } else {
            if (!isLoginPage) window.location.href = 'login.html';
        }
    } catch (error) {
        console.error('Erro na verificação de sessão:', error);
        if (!isLoginPage) window.location.href = 'login.html';
    }
});

// ─────────────────────────────────────────────
// PREPARAR FORMULÁRIO DE REGISTRO
// ─────────────────────────────────────────────
async function prepareRegisterForm() {
    const roleSelect = document.getElementById('reg-role');
    const adminOpt   = roleSelect ? roleSelect.querySelector('option[value="admin"]') : null;
    if (!roleSelect) return;

    try {
        const { data: adminExists, error } = await _supabase
            .rpc('has_admin');

        if (error) throw error;

        if (adminExists) {
            // Ocultar opção admin e forçar 'employee'
            if (adminOpt) adminOpt.style.display = 'none';
            roleSelect.value    = 'employee';
            roleSelect.disabled = true;
            const hint = document.getElementById('reg-role-hint');
            if (hint) hint.style.display = 'block';
        } else {
            // Ainda não há admin: liberar opção
            if (adminOpt) adminOpt.style.display = '';
            roleSelect.disabled = false;
            const hint = document.getElementById('reg-role-hint');
            if (hint) hint.style.display = 'none';
        }
    } catch (e) { console.error('Erro ao preparar formulário de registro:', e); }
}

// Extrai mensagem amigável de erros do banco (trigger exceptions) ou do Supabase Auth
function parseSupabaseError(error) {
    if (!error) return 'Erro desconhecido. Tente novamente.';
    const msg = error.message || '';
    if (msg.includes('single_admin_violation')) {
        return 'Já existe um administrador no sistema. Novos cadastros só podem ser como Funcionário.';
    }
    if (msg.includes('duplicate key') || msg.includes('already registered')) {
        return 'Este e-mail já está cadastrado no sistema.';
    }
    return msg || 'Erro ao realizar cadastro. Tente novamente.';
}

// ─────────────────────────────────────────────
// REGISTRAR CONTA
// ─────────────────────────────────────────────
const registerForm = document.getElementById('register-form');
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name            = document.getElementById('reg-name').value.trim();
        const cpf             = document.getElementById('reg-cpf').value.trim();
        const matricula       = document.getElementById('reg-matricula').value.trim();
        const email           = document.getElementById('reg-email').value.trim().toLowerCase();
        const phone           = document.getElementById('reg-phone').value.trim();
        const password        = document.getElementById('reg-password').value;
        const confirmPassword = document.getElementById('reg-confirm-password').value;
        const role            = document.getElementById('reg-role').value;

        if (password !== confirmPassword) {
            showToast('As senhas não coincidem.', 'error');
            return;
        }
        if (password.length < 6) {
            showToast('A senha deve ter pelo menos 6 caracteres.', 'error');
            return;
        }

        try {
            // ── Camada 1: Verificação frontend (UX rápida) ──────────────────────
            // Bloqueia tentativa de cadastrar admin quando já existe um no banco
            if (role === 'admin') {
                const { data: adminExists, error: rpcError } = await _supabase.rpc('has_admin');
                if (!rpcError && adminExists) {
                    showToast('Já existe um administrador. Novos usuários só podem ser Funcionários.', 'error');
                    // Forçar UI para 'employee'
                    const roleSelect = document.getElementById('reg-role');
                    if (roleSelect) { roleSelect.value = 'employee'; roleSelect.disabled = true; }
                    return;
                }
            }

            // 1. Criar conta no Supabase Auth
            const { data: authData, error: authError } = await _supabase.auth.signUp({ email, password });
            if (authError) {
                showToast(parseSupabaseError(authError), 'error');
                return;
            }

            // 2. Inserir perfil na tabela users
            // ── Camada 2: O trigger `enforce_single_admin` no banco bloqueia
            //    qualquer tentativa de inserir um segundo admin, mesmo via API direta.
            const { error: insertError } = await _supabase.from('users').insert({
                id:                  authData.user.id,
                name,
                cpf,
                matricula,
                email,
                phone,
                role:                role === 'admin' ? 'admin' : 'employee',
                status:              role === 'admin' ? 'approved' : 'pending',
                base_salary:         0,
                hour_type:           '8h',
                overtime_type:       '50',
                journey_start:       '08:00',
                journey_pause_start: '12:00',
                journey_pause_end:   '13:00',
                journey_end:         '17:00',
                profile_color:       '#0066cc'
            });

            if (insertError) {
                console.error('Erro ao inserir perfil:', insertError);
                // Captura erro do trigger de único admin ou outros erros do banco
                showToast(parseSupabaseError(insertError), 'error');
                // Limpar a conta Auth criada para não deixar conta órfã
                await _supabase.auth.signOut();
                return;
            }

            showToast('Cadastro realizado com sucesso! Faça login.', 'success');
            // Deslogar a sessão criada automaticamente pelo signUp para forçar login manual
            await _supabase.auth.signOut();
            registerForm.reset();
            showView('login-view');

        } catch (error) {
            console.error(error);
            showToast(parseSupabaseError(error), 'error');
        }
    });
}

// ─────────────────────────────────────────────
// LOGIN
// ─────────────────────────────────────────────
const loginForm = document.getElementById('login-form');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const email    = document.getElementById('login-email').value.trim().toLowerCase();
        const password = document.getElementById('login-password').value;

        try {
            const { data, error } = await _supabase.auth.signInWithPassword({ email, password });

            if (error) {
                showToast('E-mail ou senha inválidos.', 'error');
                return;
            }

            currentUser = await db.users.get(data.user.id);
            window.currentUser = currentUser;
            if (currentUser && typeof window.syncLastUserAvatar === 'function') {
                window.syncLastUserAvatar(currentUser);
            }
            if (currentUser && currentUser.role !== 'admin' && currentUser.status !== 'approved') {
                await _supabase.auth.signOut();
                showToast('Sua conta está aguardando aprovação do administrador.', 'error');
                return;
            }
            window.location.href = 'index.html';

        } catch (error) {
            console.error(error);
            showToast('Erro ao fazer login.', 'error');
        }
    });
}

// ─────────────────────────────────────────────
// LOGOUT
// ─────────────────────────────────────────────
const btnLogout = document.getElementById('btn-logout');
if (btnLogout) {
    btnLogout.addEventListener('click', async (e) => {
        e.preventDefault();
        currentUser = null;
        window.currentUser = null;
        await _supabase.auth.signOut();
        window.location.href = 'login.html';
    });
}

// ─────────────────────────────────────────────
// HELPER: TROCAR VIEWS NA PÁGINA DE LOGIN
// ─────────────────────────────────────────────
function showView(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    const target = document.getElementById(viewId);
    if (target) target.classList.add('active');
}

document.getElementById('btn-show-register')?.addEventListener('click', async () => {
    if (typeof prepareRegisterForm === 'function') await prepareRegisterForm();
    showView('register-view');
});
document.getElementById('btn-back-login')?.addEventListener('click', () => {
    showView('login-view');
});

// ─────────────────────────────────────────────
// RECUPERAÇÃO DE SENHA (via Supabase Auth)
// ─────────────────────────────────────────────
function _escapeRecoveryHtml(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function _translateRecoveryError(err) {
    const raw = String((err && (err.message || err.error_description)) || err || '').toLowerCase();
    const status = err && err.status;
    if (status === 429 || raw.includes('rate limit') || raw.includes('too many') || raw.includes('once every') || raw.includes('security purposes')) {
        return 'Muitas tentativas em sequência. Aguarde alguns minutos antes de solicitar um novo link.';
    }
    if (raw.includes('redirect') && (raw.includes('not allowed') || raw.includes('invalid') || raw.includes('url'))) {
        return 'A URL de redirecionamento ainda não está autorizada no painel do Supabase (Authentication → URL Configuration → Redirect URLs).';
    }
    if (raw.includes('smtp') || raw.includes('sending recovery') || raw.includes('error sending email') || raw.includes('email rate')) {
        return 'O servidor de e-mail do Supabase recusou ou limitou o envio. Verifique a configuração de SMTP em Project Settings → Auth → SMTP Settings.';
    }
    if (raw.includes('invalid') && raw.includes('email')) {
        return 'O endereço de e-mail informado não é válido.';
    }
    if (raw.includes('network') || raw.includes('fetch')) {
        return 'Falha de conexão com o Supabase. Verifique sua internet e tente novamente.';
    }
    return 'Não foi possível enviar o e-mail de recuperação agora. Tente novamente em instantes ou contate o administrador.';
}

function _closeForgotModal() {
    const modal = document.getElementById('modal-forgot-password');
    if (modal) modal.classList.remove('active');
}

// Abrir modal
document.getElementById('link-forgot-password')?.addEventListener('click', (e) => {
    e.preventDefault();
    const modal = document.getElementById('modal-forgot-password');
    const step1 = document.getElementById('forgot-step-1');
    const step2 = document.getElementById('forgot-step-2');
    const emailInput = document.getElementById('forgot-email');
    const loginEmail = document.getElementById('login-email');
    if (modal) modal.classList.add('active');
    if (step1) step1.style.display = 'block';
    if (step2) step2.style.display = 'none';
    if (emailInput) {
        emailInput.value = (loginEmail && loginEmail.value.trim()) ? loginEmail.value.trim() : '';
        setTimeout(() => emailInput.focus(), 60);
    }
});

// Fechar modal (botões, clique fora ou Escape)
document.getElementById('btn-close-forgot')?.addEventListener('click', _closeForgotModal);
document.getElementById('btn-close-forgot-success')?.addEventListener('click', (ev) => {
    const btn = ev.currentTarget;
    if (btn && btn.dataset && btn.dataset.mode === 'retry') {
        ev.preventDefault();
        const step1 = document.getElementById('forgot-step-1');
        const step2 = document.getElementById('forgot-step-2');
        if (step1) step1.style.display = 'block';
        if (step2) step2.style.display = 'none';
        const inp = document.getElementById('forgot-email');
        if (inp) {
            if (btn.dataset.retryEmail) inp.value = btn.dataset.retryEmail;
            inp.focus();
        }
        return;
    }
    _closeForgotModal();
});
document.getElementById('modal-forgot-password')?.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'modal-forgot-password') _closeForgotModal();
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById('modal-forgot-password')?.classList.contains('active')) {
        _closeForgotModal();
    }
});

// Enviar link de recuperação direto via Supabase Auth
document.getElementById('forgot-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const emailInput = document.getElementById('forgot-email');
    const email = (emailInput ? emailInput.value : '').trim().toLowerCase();
    const btn = document.getElementById('btn-send-recovery');

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showToast('Digite um endereço de e-mail válido.', 'warning');
        if (emailInput) emailInput.focus();
        return;
    }

    const origBtnHtml = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Enviando...';
    }

    try {
        // Gera URL absoluta segura tanto para localhost:3000 quanto para Vercel / subpastas
        const redirectTo = new URL('reset-senha.html', window.location.href).href;

        // Chama diretamente o Supabase Auth (não depende de SELECT em public.users, que é bloqueado por RLS para anônimos)
        const { error } = await _supabase.auth.resetPasswordForEmail(email, { redirectTo });

        if (error) {
            console.error('[Recuperar Senha] Erro Supabase:', error);
            showStep2(
                _escapeRecoveryHtml(_translateRecoveryError(error)),
                { isError: true, title: 'Não foi possível enviar', retryEmail: email }
            );
        } else {
            showStep2(
                `Se o e-mail <strong>${_escapeRecoveryHtml(email)}</strong> estiver cadastrado, você receberá um link de redefinição em instantes.<br><small style="display:block; margin-top:8px; opacity:0.85;">Verifique também a caixa de Spam ou Lixo Eletrônico.</small>`,
                { isError: false, title: 'Solicitação enviada!' }
            );
        }
    } catch (err) {
        console.error('[Recuperar Senha] Exceção inesperada:', err);
        showStep2(
            _escapeRecoveryHtml(_translateRecoveryError(err)),
            { isError: true, title: 'Erro ao processar', retryEmail: email }
        );
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = origBtnHtml || '<i class="fa-solid fa-paper-plane"></i> Enviar Link de Recuperação';
        }
    }
});

function showStep2(msg, opts = {}) {
    const step1 = document.getElementById('forgot-step-1');
    const step2 = document.getElementById('forgot-step-2');
    const msgEl = document.getElementById('forgot-success-msg');
    const iconEl = step2 ? step2.querySelector('.recovery-success i') : null;
    const titleEl = step2 ? step2.querySelector('.recovery-success h3') : null;
    const closeBtn = document.getElementById('btn-close-forgot-success');

    if (step1) step1.style.display = 'none';
    if (step2) step2.style.display = 'block';
    if (msgEl) msgEl.innerHTML = msg;

    if (opts.isError) {
        if (iconEl) {
            iconEl.className = 'fa-solid fa-triangle-exclamation';
            iconEl.style.color = '#f59e0b';
        }
        if (titleEl) titleEl.textContent = opts.title || 'Atenção';
        if (closeBtn) {
            closeBtn.textContent = 'Tentar Novamente';
            closeBtn.dataset.mode = 'retry';
            closeBtn.dataset.retryEmail = opts.retryEmail || '';
        }
    } else {
        if (iconEl) {
            iconEl.className = 'fa-solid fa-circle-check';
            iconEl.style.color = '#10b981';
        }
        if (titleEl) titleEl.textContent = opts.title || 'E-mail enviado!';
        if (closeBtn) {
            closeBtn.textContent = 'Fechar';
            closeBtn.dataset.mode = 'close';
            closeBtn.dataset.retryEmail = '';
        }
    }
}

// ─────────────────────────────────────────────
// MOSTRAR/OCULTAR SENHAS
// ─────────────────────────────────────────────
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('toggle-password')) {
        const targetId = e.target.getAttribute('data-target');
        if (targetId) {
            const input = document.getElementById(targetId);
            if (input) {
                if (input.type === 'password') {
                    input.type = 'text';
                    e.target.classList.remove('fa-eye');
                    e.target.classList.add('fa-eye-slash');
                } else {
                    input.type = 'password';
                    e.target.classList.remove('fa-eye-slash');
                    e.target.classList.add('fa-eye');
                }
            }
        }
    }
});
