// js/funcionarios.js

let currentEmployees = [];
let editingEmployeeId = null;

window.initEmployeesScreen = function() {
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }
    // Administradores sempre podem acessar; usuários comuns apenas se liberado no Painel Admin
    const canManageEmployees = (typeof window.canAccessMenu === 'function')
        ? window.canAccessMenu('funcionarios', currentUser)
        : (currentUser.role === 'admin');
    if (!canManageEmployees) {
        const fallback = (typeof window.getFirstAllowedMenuHref === 'function')
            ? window.getFirstAllowedMenuHref(currentUser)
            : 'index.html';
        showToast('Acesso ao menu "Funcionários" não liberado pelo administrador.', 'error');
        setTimeout(() => { window.location.href = fallback; }, 800);
        return;
    }
    if (typeof window.applyJornadaLabelsToDOM === 'function') {
        window.applyJornadaLabelsToDOM();
    }
    loadEmployees();

    // Event Listeners for switching views
    const btnNew = document.getElementById('btn-new-employee');
    const btnBack = document.getElementById('btn-back-list');
    const form = document.getElementById('employee-form');
    
    if (btnNew) {
        btnNew.addEventListener('click', () => {
            editingEmployeeId = null;
            document.getElementById('form-employee-title').textContent = 'Adicionar Funcionário';
            if (form) form.reset();
            
            // Habilita o email novamente para novo funcionário
            const emailInput = document.getElementById('emp-email');
            if (emailInput) {
                emailInput.removeAttribute('disabled');
                emailInput.removeAttribute('readonly');
            }

            // Habilita senha como obrigatória
            const pwdInput = document.getElementById('emp-password');
            if (pwdInput) {
                pwdInput.placeholder = 'Mínimo 6 caracteres (obrigatório)';
            }

            // Set defaults
            document.getElementById('emp-color').value = '#0066cc';
            updateColorSelector('#0066cc');
            
            showFormView();
        });
    }

    if (btnBack) {
        btnBack.addEventListener('click', (e) => {
            e.preventDefault();
            showListView();
        });
    }

    // Color Selector
    const colorOptions = document.querySelectorAll('.color-option');
    colorOptions.forEach(opt => {
        opt.addEventListener('click', (e) => {
            const color = e.target.getAttribute('data-color');
            document.getElementById('emp-color').value = color;
            updateColorSelector(color);
        });
    });

    // Form Submit
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await saveEmployee();
        });
    }

    // Event delegation para botões de editar e excluir na tabela
    const tbody = document.getElementById('employees-table-body');
    if (tbody) {
        tbody.addEventListener('click', async (e) => {
            const editBtn = e.target.closest('[data-action="edit"]');
            const deleteBtn = e.target.closest('[data-action="delete"]');

            if (editBtn) {
                const id = editBtn.getAttribute('data-id');
                await editEmployee(id);
            } else if (deleteBtn) {
                const id = deleteBtn.getAttribute('data-id');
                await deleteEmployee(id);
            }
        });
    }
}

function showFormView() {
    document.getElementById('employee-list-container').classList.add('hidden');
    document.getElementById('employee-form-container').classList.add('active');
}

function showListView() {
    document.getElementById('employee-list-container').classList.remove('hidden');
    document.getElementById('employee-form-container').classList.remove('active');
}

function updateColorSelector(color) {
    const colorOptions = document.querySelectorAll('.color-option');
    colorOptions.forEach(opt => {
        if (opt.getAttribute('data-color') === color) {
            opt.classList.add('selected');
        } else {
            opt.classList.remove('selected');
        }
    });
}

async function loadEmployees() {
    try {
        currentEmployees = await db.users.toArray();
        const container = document.getElementById('employees-table-body');
        if (!container) return;
        
        container.innerHTML = '';
        
        if (currentEmployees.length === 0) {
            container.innerHTML = `
                <div class="emp-empty-state">
                    <i class="fa-solid fa-users-slash" style="font-size: 2rem; opacity: 0.45; display: block; margin-bottom: 10px;"></i>
                    <strong>Nenhum funcionário encontrado.</strong>
                    <div style="font-size: 0.85rem; margin-top: 4px;">Clique em "Novo Funcionário" para cadastrar o primeiro colaborador.</div>
                </div>
            `;
            return;
        }

        currentEmployees.forEach(emp => {
            const color = emp.profileColor || '#0066cc';
            const initials = (emp.name || '?')
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map(w => w[0])
                .join('')
                .toUpperCase();

            const isAdminRole = emp.role === 'admin';
            const roleBadge = isAdminRole
                ? '<span class="emp-role-badge is-admin"><i class="fa-solid fa-shield-halved"></i> Admin</span>'
                : '<span class="emp-role-badge is-employee"><i class="fa-solid fa-user"></i> Funcionário</span>';

            const jornadaLabel = typeof window.getJornadaLabel === 'function'
                ? window.getJornadaLabel(emp.hourType || '8h')
                : (emp.hourType || '8h');

            const card = document.createElement('article');
            card.className = 'emp-card';
            card.style.setProperty('--emp-color', color);
            card.innerHTML = `
                <div class="emp-card-header">
                    <div class="emp-avatar">${initials}</div>
                    <div class="emp-header-info">
                        <h3 class="emp-name" title="${emp.name || ''}">${emp.name || 'Sem nome'}</h3>
                        <div class="emp-email" title="${emp.email || ''}">${emp.email || 'E-mail não informado'}</div>
                        <div class="emp-badges-row">
                            ${roleBadge}
                        </div>
                    </div>
                </div>
                <div class="emp-card-meta">
                    <div class="emp-meta-item">
                        <span class="emp-meta-label"><i class="fa-solid fa-hashtag"></i> Matrícula</span>
                        <span class="emp-meta-value">${emp.matricula || '—'}</span>
                    </div>
                    <div class="emp-meta-item">
                        <span class="emp-meta-label"><i class="fa-solid fa-clock"></i> Jornada</span>
                        <span class="emp-meta-value" title="${jornadaLabel}">${jornadaLabel}</span>
                    </div>
                </div>
                <div class="emp-card-footer">
                    <button type="button" class="emp-action-btn emp-action-edit" data-action="edit" data-id="${emp.id}" title="Editar funcionário">
                        <i class="fa-solid fa-pen"></i> Editar
                    </button>
                    <button type="button" class="emp-action-btn emp-action-delete" data-action="delete" data-id="${emp.id}" title="Excluir funcionário">
                        <i class="fa-solid fa-trash"></i> Excluir
                    </button>
                </div>
            `;
            container.appendChild(card);
        });
        
    } catch (e) {
        console.error('Erro ao carregar funcionários:', e);
        showToast('Erro ao carregar lista de funcionários.', 'error');
    }
}

async function editEmployee(id) {
    try {
        const emp = await db.users.get(id);
        if (!emp) {
            showToast('Funcionário não encontrado.', 'error');
            return;
        }
        
        editingEmployeeId = id;
        document.getElementById('form-employee-title').textContent = 'Editar Funcionário';
        
        document.getElementById('emp-name').value = emp.name || '';

        // E-mail: exibir mas não permitir edição (está vinculado ao Auth do Supabase)
        const emailInput = document.getElementById('emp-email');
        emailInput.value = emp.email || '';
        emailInput.setAttribute('disabled', 'disabled');

        document.getElementById('emp-cpf').value = emp.cpf || '';
        document.getElementById('emp-matricula').value = emp.matricula || '';

        // Senha: opcional na edição — deixar em branco para manter a atual
        const pwdInput = document.getElementById('emp-password');
        pwdInput.value = '';
        pwdInput.placeholder = 'Deixe em branco para manter a senha atual';

        document.getElementById('emp-role').value = emp.role || 'employee';
        
        document.getElementById('emp-salary').value = emp.baseSalary || '';
        const journeyInput = document.getElementById('emp-journey');
        if (journeyInput) journeyInput.value = emp.hourType || '8h';
        const otInput = document.getElementById('emp-overtime-type');
        if (otInput) otInput.value = emp.overtimeType || '50';
        
        const admInput = document.getElementById('emp-admission-date');
        if (admInput) admInput.value = emp.admissionDate || '';

        document.getElementById('emp-journey-start').value = emp.journeyStart || '08:00';
        document.getElementById('emp-journey-pause-start').value = emp.journeyPauseStart || '12:00';
        document.getElementById('emp-journey-pause-end').value = emp.journeyPauseEnd || '13:00';
        document.getElementById('emp-journey-end').value = emp.journeyEnd || '17:00';
        
        const color = emp.profileColor || '#0066cc';
        document.getElementById('emp-color').value = color;
        updateColorSelector(color);
        
        showFormView();
    } catch (e) {
        console.error('Erro ao carregar dados do funcionário:', e);
        showToast('Erro ao carregar dados do funcionário.', 'error');
    }
}

async function saveEmployee() {
    const journeyEl = document.getElementById('emp-journey');
    const otEl = document.getElementById('emp-overtime-type');
    const pwdInput = document.getElementById('emp-password');
    const emailInput = document.getElementById('emp-email');

    const data = {
        name:             document.getElementById('emp-name').value.trim(),
        email:            emailInput.value.trim(),
        cpf:              document.getElementById('emp-cpf').value.trim(),
        matricula:        document.getElementById('emp-matricula').value.trim(),
        password:         pwdInput ? pwdInput.value : '',
        role:             document.getElementById('emp-role').value,
        baseSalary:       parseFloat(document.getElementById('emp-salary').value) || 0,
        hourType:         journeyEl ? journeyEl.value : '8h',
        overtimeType:     otEl ? otEl.value : '50',
        admissionDate:    document.getElementById('emp-admission-date')?.value || null,
        journeyStart:     document.getElementById('emp-journey-start').value,
        journeyPauseStart:document.getElementById('emp-journey-pause-start').value,
        journeyPauseEnd:  document.getElementById('emp-journey-pause-end').value,
        journeyEnd:       document.getElementById('emp-journey-end').value,
        profileColor:     document.getElementById('emp-color').value
    };

    if (!data.name) {
        showToast('O nome do funcionário é obrigatório.', 'error');
        return;
    }

    try {
        if (editingEmployeeId) {
            // ── ATUALIZAR FUNCIONÁRIO ────────────────────────────────────────

            // Atualizar senha somente se uma nova foi informada
            if (data.password && data.password.trim() !== '') {
                if (data.password.length < 6) {
                    showToast('A senha deve ter no mínimo 6 caracteres.', 'error');
                    return;
                }
                const { error: rpcError } = await _supabase.rpc('admin_update_user_password', {
                    target_user_id: editingEmployeeId,
                    new_password: data.password.trim()
                });
                if (rpcError) {
                    console.error('Erro RPC senha:', rpcError);
                    showToast('Erro ao atualizar a senha: ' + (rpcError.message || rpcError), 'error');
                    return;
                }
            }
            
            // Não salvar senha em texto claro na tabela public
            delete data.password;
            // Email não é editável (gerenciado pelo Supabase Auth)
            delete data.email;

            let prevHourType = null;
            try {
                const existingEmp = await db.users.get(editingEmployeeId);
                prevHourType = existingEmp ? (existingEmp.hourType || '8h') : null;
            } catch (_) {}
            
            await db.users.update(editingEmployeeId, data);

            // Sincroniza preferência local e recalcula registros caso a jornada tenha sido alterada
            let recalcMsg = '';
            try {
                if (data.hourType) {
                    localStorage.setItem(`ponto_selected_jornada_${editingEmployeeId}`, String(data.hourType));
                }
            } catch (_) {}
            if (data.hourType && data.hourType !== prevHourType && typeof window.recalculateRecordsForUser === 'function') {
                const resRecalc = await window.recalculateRecordsForUser(editingEmployeeId, data.hourType);
                if (resRecalc && resRecalc.updated > 0) {
                    recalcMsg = ` (${resRecalc.updated} registro(s) recalculado(s))`;
                }
            }

            if (typeof currentUser !== 'undefined' && currentUser && String(currentUser.id) === String(editingEmployeeId)) {
                currentUser.hourType = data.hourType;
                currentUser.baseSalary = data.baseSalary;
            }

            showToast(`Funcionário atualizado com sucesso!${recalcMsg}`, 'success');

        } else {
            // ── CRIAR NOVO FUNCIONÁRIO ───────────────────────────────────────

            if (!data.email) {
                showToast('O e-mail é obrigatório.', 'error');
                return;
            }
            if (!data.password || data.password.length < 6) {
                showToast('A senha é obrigatória e deve ter no mínimo 6 caracteres.', 'error');
                return;
            }
            if (!data.cpf) {
                showToast('O CPF é obrigatório.', 'error');
                return;
            }

            // Verificar e-mail duplicado
            const existingEmail = await db.users.where('email').equals(data.email).first();
            if (existingEmail) {
                showToast('E-mail já cadastrado.', 'error');
                return;
            }
            // Verificar CPF duplicado
            const existingCpf = await db.users.where('cpf').equals(data.cpf).first();
            if (existingCpf) {
                showToast('CPF já cadastrado.', 'error');
                return;
            }
            
            // Criar o usuário no Supabase Auth usando um cliente temporário
            // para não sobrescrever a sessão atual do Administrador
            const tempClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
                auth: {
                    persistSession: false,
                    autoRefreshToken: false,
                    detectSessionInUrl: false
                }
            });
            
            const { data: authData, error: authError } = await tempClient.auth.signUp({
                email: data.email,
                password: data.password
            });
            
            if (authError) {
                showToast(authError.message || 'Erro ao criar autenticação do funcionário.', 'error');
                return;
            }

            if (!authData.user) {
                showToast('Erro ao obter dados do usuário criado. Verifique o e-mail informado.', 'error');
                return;
            }
            
            // Atribuir o ID gerado pelo Supabase Auth ao perfil
            data.id = authData.user.id;
            data.status = 'approved'; // Funcionários criados pelo admin já nascem aprovados
            
            // Não salvar senha em texto claro na tabela public
            delete data.password;
            
            await db.users.add(data);
            showToast('Funcionário cadastrado com sucesso!', 'success');
        }
        
        showListView();
        await loadEmployees();

    } catch (e) {
        console.error('Erro ao salvar funcionário:', e);
        const msg = e?.message || 'Erro desconhecido ao salvar funcionário.';
        showToast(msg, 'error');
    }
}

async function deleteEmployee(id) {
    if (id === currentUser.id) {
        showToast('Você não pode excluir a si mesmo.', 'warning');
        return;
    }

    // Localiza o nome do funcionário para exibir na confirmação
    const emp = currentEmployees.find(e => e.id === id);
    const name = emp ? emp.name : 'este funcionário';
    
    if (confirm(`Tem certeza que deseja excluir "${name}"?\n\nOs registros de ponto associados ficarão sem identificação no painel, mas não serão apagados.`)) {
        try {
            await db.users.delete(id);
            showToast('Funcionário excluído com sucesso.', 'success');
            await loadEmployees();
        } catch (e) {
            console.error('Erro ao excluir funcionário:', e);
            const msg = e?.message || 'Erro ao excluir funcionário.';
            showToast(msg, 'error');
        }
    }
}

// Expor globalmente para compatibilidade com outros módulos se necessário
window.editEmployee = editEmployee;
window.deleteEmployee = deleteEmployee;
