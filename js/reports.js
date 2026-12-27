// js/reports.js

let currentReportData = [];
let currentPage = 1;
const rowsPerPage = 10;
let userMap = {};

// Load data specifically for the Reports tab
window.loadReportsData = async function() {
    if (!currentUser) return;

    if (typeof window.loadJornadasConfig === 'function') {
        try { await window.loadJornadasConfig(); } catch (_) {}
    }

    // Load users for filter
    try {
        const select = document.getElementById('filter-employee');
        const filterEmployeeGroup = document.getElementById('filter-employee-group');
        userMap = {};

        if (currentUser.role === 'admin') {
            // Admin: popula o select com todos os usuários (Nome em cima + E-mail abaixo)
            const users = await db.users.toArray();
            select.innerHTML = '';
            const optAll = document.createElement('option');
            optAll.value = 'all';
            optAll.dataset.isAllUsers = '1';
            optAll.dataset.title = 'Todos os Funcionários';
            optAll.dataset.subtitle = 'Visão global de relatórios';
            optAll.textContent = 'Todos';
            select.appendChild(optAll);

            users.forEach(u => {
                userMap[u.id] = u;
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
            if (filterEmployeeGroup) filterEmployeeGroup.style.display = '';
            if (typeof window.refreshPontoCustomSelects === 'function') {
                window.refreshPontoCustomSelects();
            }
        } else {
            // Funcionário: carrega apenas seu próprio dado no userMap e oculta o select
            userMap[currentUser.id] = currentUser;
            if (filterEmployeeGroup) filterEmployeeGroup.style.display = 'none';
        }
        
        // Restaurar filtros salvos do Supabase
        const settings = await db.settings.get('global') || {};
        const filters = settings.filters || {};
        
        const savedEmp   = currentUser.role === 'admin' ? filters.relFilterEmployee : null;
        const savedMonth = filters.relFilterMonth;
        const savedStart = filters.relFilterStart;
        const savedEnd   = filters.relFilterEnd;

        const filterEmployee  = document.getElementById('filter-employee');
        const filterMonth     = document.getElementById('filter-month');
        const filterDateStart = document.getElementById('filter-date-start');
        const filterDateEnd   = document.getElementById('filter-date-end');

        if (savedEmp && filterEmployee) filterEmployee.value = savedEmp;
        if (savedStart && filterDateStart) filterDateStart.value = savedStart;
        if (savedEnd && filterDateEnd) filterDateEnd.value = savedEnd;

        if (filterMonth) {
            if (savedMonth) {
                filterMonth.value = savedMonth;
            } else if (!filterMonth.value) {
                const now = new Date();
                filterMonth.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
            }
        }
        
        await applyReportFilters();
        
    } catch (e) {
        console.error('Error loading reports initialization', e);
    }
};

const btnApplyFilters = document.getElementById('btn-apply-filters');
if (btnApplyFilters) {
    btnApplyFilters.addEventListener('click', async () => {
        // Salvar filtros no banco antes de aplicar
        const emp   = document.getElementById('filter-employee')?.value;
        const month = document.getElementById('filter-month')?.value;
        const start = document.getElementById('filter-date-start')?.value;
        const end   = document.getElementById('filter-date-end')?.value;

        try {
            const settings = await db.settings.get('global') || {};
            const filters = settings.filters || {};
            if (emp   != null) filters.relFilterEmployee = emp;
            if (month != null) filters.relFilterMonth    = month;
            if (start != null) filters.relFilterStart    = start;
            if (end   != null) filters.relFilterEnd      = end;
            await db.settings.update('global', { filters });
        } catch(e) { console.error('Erro ao salvar filtros', e); }

        applyReportFilters();
    });
}


async function applyReportFilters() {
    const monthEl = document.getElementById('filter-month');
    const dateStartEl = document.getElementById('filter-date-start');
    const dateEndEl = document.getElementById('filter-date-end');
    const dateStart = dateStartEl ? dateStartEl.value : '';
    const dateEnd = dateEndEl ? dateEndEl.value : '';
    const month = monthEl ? monthEl.value : '';
    
    // Controle de acesso: funcionário só vê seus próprios dados
    let employeeId;
    if (currentUser.role === 'admin') {
        employeeId = document.getElementById('filter-employee').value;
    } else {
        employeeId = currentUser.id.toString();
    }

    try {
        let query = db.timeRecords.toCollection();

        if (employeeId !== 'all') {
            query = db.timeRecords.where('userId').equals(employeeId);
        }

        let records = await query.toArray();

        // Apply manual filters
        if (dateStart && dateEnd) {
            records = records.filter(r => r.date >= dateStart && r.date <= dateEnd);
        } else if (month) {
            records = records.filter(r => r.month === month);
        }

        // Sort descending by date
        records.sort((a,b) => new Date(b.date) - new Date(a.date));

        // Recalcula cada registro conforme a jornada e carga horária atuais (mantém tela e exportação sempre 100% sincronizadas)
        records = records.map(r => {
            const u = userMap[r.userId] || (String(r.userId) === String(currentUser.id) ? currentUser : null);
            const freshCalc = (typeof window.getEffectiveRecordCalc === 'function')
                ? window.getEffectiveRecordCalc(r, u)
                : r.calc;
            return { ...r, calc: freshCalc };
        });
        
        currentReportData = records;
        currentPage = 1;
        renderReportsTable();
        await updateReportTotals();

    } catch (e) {
        console.error('Error filtering reports', e);
        showToast('Erro ao filtrar relatórios.', 'error');
    }
}

function renderReportsTable() {
    const tbody = document.getElementById('reports-table-body');
    const pagination = document.getElementById('reports-pagination');
    if(!tbody) return;

    tbody.innerHTML = '';
    
    if (currentReportData.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" style="text-align: center; padding: 32px 16px; color: var(--text-muted);">Nenhum registro encontrado.</td></tr>';
        pagination.innerHTML = '';
        return;
    }

    const startIndex = (currentPage - 1) * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    const paginatedItems = currentReportData.slice(startIndex, endIndex);

    paginatedItems.forEach(r => {
        const user = userMap[r.userId] || { name: 'Desconhecido' };
        const pInfo = (typeof window.formatRecordPausesDisplay === 'function')
            ? window.formatRecordPausesDisplay(r, '--:--')
            : { pausaText: r.pausa || '--:--', retornoText: r.retorno || '--:--' };
        const isPartial = !(r.entrada && r.saida);
        const trabCell = isPartial
            ? `<span style="display:inline-block; padding:2px 7px; border-radius:999px; background:rgba(245,158,11,0.16); color:#d97706; font-size:0.75rem; font-weight:600;">Em andamento</span>`
            : r.calc.horasTrab;
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${user.name}</td>
            <td>${r.date.split('-').reverse().join('/')}</td>
            <td>${r.entrada || '--:--'}</td>
            <td>${pInfo.pausaText}</td>
            <td>${pInfo.retornoText}</td>
            <td>${r.saida || '--:--'}</td>
            <td>${trabCell}</td>
            <td>${isPartial ? '--:--' : r.calc.horasExtra50}</td>
            <td>${isPartial ? '--:--' : r.calc.horasExtra100}</td>
            <td class="table-actions-cell">
                <div class="table-actions-group">
                    <button type="button" class="btn btn-info adm-action-btn btn-edit-record" data-id="${r.id}" title="Editar Registro"><i class="fa-solid fa-pen"></i></button>
                    <button type="button" class="btn btn-danger adm-action-btn btn-delete-record" data-id="${r.id}" title="Excluir Registro"><i class="fa-solid fa-trash"></i></button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });

    renderPagination(currentReportData.length);
}

function renderPagination(totalItems) {
    const pagination = document.getElementById('reports-pagination');
    if(!pagination) return;
    pagination.innerHTML = '';
    
    const totalPages = Math.ceil(totalItems / rowsPerPage);
    if(totalPages <= 1) return;

    for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement('button');
        btn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
        btn.textContent = i;
        btn.addEventListener('click', () => {
            currentPage = i;
            renderReportsTable();
        });
        pagination.appendChild(btn);
    }
}

async function updateReportTotals() {
    let totalWorked = 0;
    let totalE50 = 0;
    let totalE100 = 0;
    let totalMoney = 0;
    let totalNoturnoMinutes = 0;

    const settings = (await db.settings.get('global')) || {};
    const isNoturnoActive = !!settings.noturnoCalculation;
    const isInssActive = !!settings.inssCalculation;
    const isIrrfActive = !!settings.irrfCalculation;
    const isFgtsActive = !!settings.fgtsCalculation;
    const isDecimoActive = !!settings.decimoTerceiroCalculation;

    currentReportData.forEach(r => {
        const user = userMap[r.userId];
        const baseSalary = user ? (user.baseSalary || 0) : 0;
        const divisorUser = (typeof window.getJornadaDivisor === 'function')
            ? window.getJornadaDivisor(user?.hourType || '8h')
            : 220;
        const valorHora = baseSalary / divisorUser;
        
        totalWorked            += r.calc.workedMinutes;
        totalE50               += r.calc.extra50;
        totalE100              += r.calc.extra100;
        totalNoturnoMinutes    += r.calc.minutosNoturnos || 0;
        
        const moneyE50     = (valorHora * 1.5)  * (r.calc.extra50  / 60);
        const moneyE100    = (valorHora * 2)    * (r.calc.extra100 / 60);
        const moneyNoturno = isNoturnoActive ? ((valorHora * 0.20) * ((r.calc.minutosNoturnos || 0) / 60)) : 0;
        
        totalMoney += moneyE50 + moneyE100 + moneyNoturno;
    });

    const filterEmployeeVal = document.getElementById('filter-employee')?.value;
    let targetUserId = null;
    if (currentUser.role !== 'admin') {
        targetUserId = currentUser.id;
    } else if (filterEmployeeVal && filterEmployeeVal !== 'all') {
        targetUserId = filterEmployeeVal;
    }
    
    const singleEmployeeMode = (targetUserId !== null);

    // Atualizar dados de cadastro na tela do relatório
    const infoPanel = document.getElementById('rel-employee-info');
    if (infoPanel) {
        if (singleEmployeeMode) {
            const u = userMap[targetUserId] || currentUser;
            let cargoStr = u.role === 'admin' ? 'Administrador' : (u.role || 'Funcionário');
            const activeHourType = (u && u.id && localStorage.getItem(`ponto_selected_jornada_${u.id}`))
                ? localStorage.getItem(`ponto_selected_jornada_${u.id}`)
                : (u.hourType || '8h');
            const tipoJornadaStr = (typeof window.getJornadaLabel === 'function')
                ? window.getJornadaLabel(activeHourType)
                : (activeHourType === 'horista' ? 'Horista' : 'Mensalista');
            let jornadaStr = tipoJornadaStr;
            if (u.journeyStart && u.journeyEnd) {
                jornadaStr = `${tipoJornadaStr} (${u.journeyStart} às ${u.journeyEnd})`;
            }

            const divisorInfo = (typeof window.getJornadaDivisor === 'function')
                ? window.getJornadaDivisor(activeHourType)
                : 220;
            const valorHora    = (u.baseSalary || 0) / divisorInfo;
            const valorHora50  = valorHora * 1.5;
            const valorHora100 = valorHora * 2.0;
            const valorNoturno = (valorHora * 0.20) * (totalNoturnoMinutes / 60);

            infoPanel.innerHTML = `
                <div class="panel-body" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; padding: 15px;">
                    <div><strong>Funcionário:</strong> ${u.name || '-'}</div>
                    <div><strong>Matrícula:</strong> ${u.matricula || '-'}</div>
                    <div><strong>CPF:</strong> ${u.cpf || '-'}</div>
                    <div><strong>Cargo:</strong> ${cargoStr}</div>
                    <div><strong>Jornada:</strong> ${jornadaStr}</div>
                    <div><strong>Divisor Mensal:</strong> ${divisorInfo}h</div>
                    <div><strong>Salário Base:</strong> ${formatCurrency(u.baseSalary || 0)}</div>
                    <div><strong>Hora Normal:</strong> ${formatCurrency(valorHora)}</div>
                    <div><strong>Hora 50%:</strong> ${formatCurrency(valorHora50)}</div>
                    <div><strong>Hora 100%:</strong> ${formatCurrency(valorHora100)}</div>
                    ${(isNoturnoActive && totalNoturnoMinutes > 0) ? `<div style="color: var(--purple-color, #6f42c1);"><strong>⬛ Adic. Noturno:</strong> ${formatCurrency(valorNoturno)} <small>(${minutesToTime(totalNoturnoMinutes)} noturnas)</small></div>` : ''}
                </div>
            `;
            infoPanel.style.display = 'block';
        } else {
            infoPanel.style.display = 'none';
        }
    }

    if (singleEmployeeMode && currentReportData.length > 0) {
        const u = userMap[targetUserId] || currentUser;
        const valorHora    = (u.baseSalary || 0) / (typeof window.getJornadaDivisor === 'function' ? window.getJornadaDivisor(u?.hourType || '8h') : 220);
        const valorNoturno = (valorHora * 0.20) * (totalNoturnoMinutes / 60);
        totalMoney += (u.baseSalary || 0);
        // valorNoturno já foi acumulado no loop acima
        _ = valorNoturno; // referência para evitar lint
    }

    // Remuneração bruta do mês antes dos descontos
    const salarioBrutoReport = totalMoney;

    // Check se INSS está ativo (settings já lido acima)
    let inssDiscount = 0;
    const relCardInss    = document.getElementById('rel-card-inss');
    const relTotInss     = document.getElementById('rel-tot-inss');
    const relSalarioBruto = document.getElementById('rel-salario-bruto');
    const relInssNoturno = document.getElementById('rel-inss-noturno');
    
    const inssOficial = (typeof window.calculateINSS === 'function')
        ? window.calculateINSS(salarioBrutoReport)
        : 0;

    if (isInssActive && singleEmployeeMode && currentReportData.length > 0) {
        inssDiscount = inssOficial;
        if (relSalarioBruto) relSalarioBruto.textContent = formatCurrency(salarioBrutoReport);
        totalMoney -= inssDiscount;
        if (relCardInss) relCardInss.style.display = 'flex';
        if (relTotInss) relTotInss.textContent = `- ${formatCurrency(inssDiscount)}`;
        if (relInssNoturno) {
            const u = userMap[targetUserId] || currentUser;
            const valorHora    = (u.baseSalary || 0) / (typeof window.getJornadaDivisor === 'function' ? window.getJornadaDivisor(u?.hourType || '8h') : 220);
            const valorNoturno = isNoturnoActive ? ((valorHora * 0.20) * (totalNoturnoMinutes / 60)) : 0;
            relInssNoturno.style.display = (isNoturnoActive && totalNoturnoMinutes > 0) ? 'block' : 'none';
            relInssNoturno.innerHTML = `Adic. Noturno incl.: <strong>${formatCurrency(valorNoturno)}</strong>`;
        }
    } else {
        if (relCardInss) relCardInss.style.display = 'none';
        if (relInssNoturno) relInssNoturno.style.display = 'none';
    }

    // Check se IRRF está ativo
    let irrfDiscount = 0;
    const relCardIrrf = document.getElementById('rel-card-irrf');
    const relTotIrrf = document.getElementById('rel-tot-irrf');
    const relIrrfBruto = document.getElementById('rel-irrf-bruto');
    const relIrrfRegra = document.getElementById('rel-irrf-regra');

    if (isIrrfActive && singleEmployeeMode && currentReportData.length > 0) {
        const irrfInfo = (typeof window.calculateIRRF === 'function')
            ? window.calculateIRRF(salarioBrutoReport, inssOficial)
            : { valor: 0, isIsento: true, reducao2026: 0, baseCalculo: salarioBrutoReport };
        irrfDiscount = irrfInfo.valor;
        totalMoney -= irrfDiscount;
        if (relCardIrrf) relCardIrrf.style.display = 'flex';
        if (relTotIrrf) {
            if (irrfDiscount > 0) {
                relTotIrrf.textContent = `- ${formatCurrency(irrfDiscount)}`;
                relTotIrrf.style.color = '#e11d48';
            } else {
                relTotIrrf.textContent = 'R$ 0,00';
                relTotIrrf.style.color = '#10b981';
            }
        }
        if (relIrrfBruto) {
            if (irrfInfo.isIsento) {
                relIrrfBruto.textContent = formatCurrency(irrfInfo.salarioBruto);
            } else {
                relIrrfBruto.textContent = `${formatCurrency(irrfInfo.baseCalculo)} (${irrfInfo.tipoDeducao})`;
            }
        }
        if (relIrrfRegra) {
            if (irrfInfo.isIsento) {
                relIrrfRegra.textContent = 'Isento até R$ 5.000 (Lei 15.270/26)';
            } else if (irrfInfo.reducao2026 > 0) {
                relIrrfRegra.textContent = `Alíq. ${irrfInfo.aliquotaEfetiva}% (Redução 2026: - ${formatCurrency(irrfInfo.reducao2026)})`;
            } else {
                relIrrfRegra.textContent = `Alíq. ${irrfInfo.aliquotaNominal}%`;
            }
        }
    } else {
        if (relCardIrrf) relCardIrrf.style.display = 'none';
    }

    // Check se FGTS está ativo
    const relCardFgts   = document.getElementById('rel-card-fgts');
    const relTotFgts    = document.getElementById('rel-tot-fgts');
    const relFgtsBruto  = document.getElementById('rel-fgts-bruto');

    if (isFgtsActive && singleEmployeeMode && currentReportData.length > 0) {
        const fgtsValor = (typeof window.calculateFGTS === 'function')
            ? window.calculateFGTS(salarioBrutoReport)
            : Number((salarioBrutoReport * 0.08).toFixed(2));
        if (relCardFgts)  relCardFgts.style.display = 'flex';
        if (relTotFgts)   relTotFgts.textContent = formatCurrency(fgtsValor);
        if (relFgtsBruto) relFgtsBruto.textContent = formatCurrency(salarioBrutoReport);
    } else {
        if (relCardFgts) relCardFgts.style.display = 'none';
    }

    // Check se 13º Salário está ativo
    const relCard13    = document.getElementById('rel-card-13');
    const relTot13     = document.getElementById('rel-tot-13');
    const rel13Avos    = document.getElementById('rel-13-avos');
    const rel13Detalhe = document.getElementById('rel-13-detalhe');

    if (isDecimoActive && singleEmployeeMode && currentReportData.length > 0) {
        const u = userMap[targetUserId] || currentUser;
        const _dEnd = document.getElementById('filter-date-end')?.value;
        const _dStart = document.getElementById('filter-date-start')?.value;
        const _now = new Date();
        const filterMonth = document.getElementById('filter-month')?.value
            || (_dEnd ? _dEnd.substring(0, 7) : null)
            || (_dStart ? _dStart.substring(0, 7) : null)
            || `${_now.getFullYear()}-${String(_now.getMonth() + 1).padStart(2, '0')}`;

        // Calcular média de horas extras e adicionais apurados no relatório
        const valorHoraU = (u.baseSalary || 0) / (typeof window.getJornadaDivisor === 'function' ? window.getJornadaDivisor(u?.hourType || '8h') : 220);
        const vE50 = (valorHoraU * 1.5) * (totalE50 / 60);
        const vE100 = (valorHoraU * 2.0) * (totalE100 / 60);
        const vNot = isNoturnoActive ? ((valorHoraU * 0.20) * (totalNoturnoMinutes / 60)) : 0;
        const totExtrasRep = vE50 + vE100 + vNot;

        const monthsInRep = new Set(currentReportData.map(r => r.month || (r.date ? r.date.substring(0, 7) : null)).filter(Boolean)).size || 1;
        const mediaExtrasRep = Number((totExtrasRep / monthsInRep).toFixed(2));

        const decimoInfo = (typeof window.calculateDecimoTerceiro === 'function')
            ? window.calculateDecimoTerceiro(u.baseSalary || 0, u.admissionDate, filterMonth, mediaExtrasRep)
            : { avos: 0, valor: 0, admissaoFormatada: '—', mediaExtras: 0 };

        if (relCard13) relCard13.style.display = 'flex';
        if (relTot13)  relTot13.textContent = formatCurrency(decimoInfo.valor);
        if (rel13Avos) rel13Avos.textContent = `${decimoInfo.avos}/12`;
        if (rel13Detalhe) {
            rel13Detalhe.textContent = decimoInfo.isCompetenciaIntegral ? 'Integral' : 'Proporcional CLT';
        }

        const badgeRel13 = document.getElementById('rel-13-badge');
        if (badgeRel13) {
            if (decimoInfo.isCompetenciaIntegral) {
                badgeRel13.style.background = 'rgba(16, 185, 129, 0.12)';
                badgeRel13.style.color = '#059669';
            } else {
                badgeRel13.style.background = 'rgba(245, 158, 11, 0.12)';
                badgeRel13.style.color = '#d97706';
            }
        }

        const elExtrasRel = document.getElementById('rel-13-extras-info');
        if (elExtrasRel) {
            if (decimoInfo.mediaExtras > 0) {
                elExtrasRel.style.display = 'block';
                elExtrasRel.innerHTML = `
                    <div style="display: flex; justify-content: space-between; align-items: center; color: var(--text-muted); font-size: 0.88rem;">
                        <span>Salário Base:</span>
                        <strong style="color: var(--text-color); font-size: 0.98rem; font-weight: 700;">${formatCurrency(u.baseSalary || 0)}</strong>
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
                elExtrasRel.style.display = 'none';
            }
        }

        const elParcelasRel = document.getElementById('rel-13-parcelas-grid');
        if (elParcelasRel) {
            elParcelasRel.innerHTML = `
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

        const elRodapeRel = document.getElementById('rel-13-rodape');
        if (elRodapeRel) {
            const admTxt = decimoInfo.admissaoFormatada !== '—'
                ? `<div style="display: flex; align-items: center; gap: 6px;"><i class="fa-regular fa-calendar-check" style="opacity: 0.75;"></i> Adm: <strong style="color: var(--text-color);">${decimoInfo.admissaoFormatada}</strong></div>`
                : '<div>CLT Lei 4.090/62</div>';
            const inssTxt = decimoInfo.inssDecimo > 0
                ? ` <span style="color: #ef4444; font-weight: 600;" title="Desconto INSS 13º">(INSS: -${formatCurrency(decimoInfo.inssDecimo)})</span>`
                : '';
            elRodapeRel.innerHTML = `
                ${admTxt}
                <div>Total Anual (12/12): <strong style="color: var(--text-color);">${formatCurrency(decimoInfo.valorIntegralAno)}</strong>${inssTxt}</div>
            `;
        }
    } else {
        if (relCard13) relCard13.style.display = 'none';
    }

    // Check se Férias (+ 1/3 CLT) está ativo
    const isFeriasActive = (settings.feriasCalculation !== undefined && settings.feriasCalculation !== null)
        ? !!settings.feriasCalculation
        : (localStorage.getItem('ponto_ferias_calculation') !== 'false');
    const relCardFerias    = document.getElementById('rel-card-ferias');
    const relTotFerias     = document.getElementById('rel-tot-ferias');
    const relFeriasAvos    = document.getElementById('rel-ferias-avos');
    const relFeriasDetalhe = document.getElementById('rel-ferias-detalhe');
    const relFeriasRodape  = document.getElementById('rel-ferias-rodape');

    if (isFeriasActive && singleEmployeeMode && currentReportData.length > 0) {
        const u = userMap[targetUserId] || currentUser;
        const _dEndF = document.getElementById('filter-date-end')?.value;
        const _dStartF = document.getElementById('filter-date-start')?.value;
        const _nowF = new Date();
        const filterMonth = document.getElementById('filter-month')?.value
            || (_dEndF ? _dEndF.substring(0, 7) : null)
            || (_dStartF ? _dStartF.substring(0, 7) : null)
            || `${_nowF.getFullYear()}-${String(_nowF.getMonth() + 1).padStart(2, '0')}`;

        // Média de horas extras apurada para o relatório
        const valorHoraU = (u.baseSalary || 0) / (typeof window.getJornadaDivisor === 'function' ? window.getJornadaDivisor(u?.hourType || '8h') : 220);
        const vE50 = (valorHoraU * 1.5) * (totalE50 / 60);
        const vE100 = (valorHoraU * 2.0) * (totalE100 / 60);
        const vNot = isNoturnoActive ? ((valorHoraU * 0.20) * (totalNoturnoMinutes / 60)) : 0;
        const totExtrasRep = vE50 + vE100 + vNot;

        const monthsInRep = new Set(currentReportData.map(r => r.month || (r.date ? r.date.substring(0, 7) : null)).filter(Boolean)).size || 1;
        const mediaExtrasRep = Number((totExtrasRep / monthsInRep).toFixed(2));

        const feriasInfo = (typeof window.calculateFerias === 'function')
            ? window.calculateFerias(u.baseSalary || 0, u.admissionDate, filterMonth, mediaExtrasRep)
            : { avos: 0, totalAvos: 12, diasFerias: 0, valorFerias: 0, tercoConstitucional: 0, totalBruto: 0, inssFerias: 0, irrfFerias: 0, totalLiquido: 0, valorIntegralAno: 0, remuneracaoBase: u.baseSalary || 0, mediaExtras: 0, admissaoFormatada: '—', isIntegral: true };

        if (relCardFerias) relCardFerias.style.display = 'flex';
        if (relTotFerias)  relTotFerias.textContent = formatCurrency(feriasInfo.totalBruto);
        if (relFeriasAvos) relFeriasAvos.textContent = `${feriasInfo.avos}/12`;
        const relFeriasDias = document.getElementById('rel-ferias-dias');
        if (relFeriasDias) {
            relFeriasDias.textContent = `${feriasInfo.diasFerias} dias ${feriasInfo.isIntegral ? '(Integral)' : '(Proporcional CLT)'}`;
        }

        const badgeRelFerias = document.getElementById('rel-ferias-badge');
        if (badgeRelFerias) {
            if (feriasInfo.isIntegral) {
                badgeRelFerias.style.background = 'rgba(6, 182, 212, 0.12)';
                badgeRelFerias.style.color = '#0891b2';
            } else {
                badgeRelFerias.style.background = 'rgba(245, 158, 11, 0.12)';
                badgeRelFerias.style.color = '#d97706';
            }
        }

        const elExtrasFeriasRel = document.getElementById('rel-ferias-extras-info');
        if (elExtrasFeriasRel) {
            if (feriasInfo.mediaExtras > 0) {
                elExtrasFeriasRel.style.display = 'block';
                elExtrasFeriasRel.innerHTML = `
                    <div style="display: flex; justify-content: space-between; align-items: center; color: var(--text-muted); font-size: 0.88rem;">
                        <span>Salário Base:</span>
                        <strong style="color: var(--text-color); font-size: 0.98rem; font-weight: 700;">${formatCurrency(u.baseSalary || 0)}</strong>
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
                elExtrasFeriasRel.style.display = 'none';
            }
        }

        const elParcelasFeriasRel = document.getElementById('rel-ferias-parcelas-grid');
        if (elParcelasFeriasRel) {
            elParcelasFeriasRel.innerHTML = `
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

        const elRodapeFeriasRel = document.getElementById('rel-ferias-rodape');
        if (elRodapeFeriasRel) {
            const admTxt = feriasInfo.admissaoFormatada !== '—'
                ? `<div style="display: flex; align-items: center; gap: 6px;"><i class="fa-regular fa-calendar-check" style="opacity: 0.75;"></i> Adm: <strong style="color: var(--text-color);">${feriasInfo.admissaoFormatada}</strong></div>`
                : '<div>CLT Art. 129 a 145</div>';
            const inssTxt = feriasInfo.inssFerias > 0
                ? ` <span style="color: #ef4444; font-weight: 600;" title="Desconto INSS sobre Férias">(INSS: -${formatCurrency(feriasInfo.inssFerias)})</span>`
                : '';
            elRodapeFeriasRel.innerHTML = `
                ${admTxt}
                <div>Total 30d (12/12): <strong style="color: var(--text-color);">${formatCurrency(feriasInfo.valorIntegralAno)}</strong>${inssTxt}</div>
            `;
        }
    } else {
        if (relCardFerias) relCardFerias.style.display = 'none';
    }

    document.getElementById('rel-tot-horas').textContent = minutesToTime(totalWorked);
    const elExtra50 = document.getElementById('rel-tot-extras-50');
    if (elExtra50) elExtra50.textContent = minutesToTime(totalE50);
    const elExtra100 = document.getElementById('rel-tot-extras-100');
    if (elExtra100) elExtra100.textContent = minutesToTime(totalE100);
    if (document.getElementById('rel-tot-receber')) document.getElementById('rel-tot-receber').textContent = formatCurrency(totalMoney) + (singleEmployeeMode ? '' : ' (Só Extras)');
}

// Event Listeners para botões da tabela (Editar / Excluir)
document.getElementById('reports-table-body')?.addEventListener('click', async (e) => {
    const editBtn = e.target.closest('.btn-edit-record');
    const delBtn  = e.target.closest('.btn-delete-record');
    
    if (delBtn) {
        // UUID string — não usar parseInt
        const id = delBtn.getAttribute('data-id');
        // Encontrar o registro para mostrar a data na confirmação
        const record = currentReportData.find(r => String(r.id) === String(id));
        const dateStr = record ? record.date.split('-').reverse().join('/') : 'selecionado';
        
        if (confirm(`Tem certeza que deseja excluir o registro do dia ${dateStr}?\nEsta ação não pode ser desfeita.`)) {
            try {
                await db.timeRecords.delete(id);
                showToast('Registro excluído com sucesso!', 'success');
                await applyReportFilters();
            } catch (err) {
                console.error('Erro ao excluir registro:', err);
                showToast(err?.message || 'Erro ao excluir registro.', 'error');
            }
        }
    }
    
    if (editBtn) {
        // UUID string — passar direto na URL
        const id = editBtn.getAttribute('data-id');
        window.location.href = `registrar_ponto.html?editId=${id}`;
    }
});

// Limpar todos os registros
document.getElementById('btn-clear-all-records')?.addEventListener('click', async () => {
    if (confirm('ATENÇÃO: Você está prestes a excluir TODOS os registros de ponto do sistema. Esta ação não pode ser desfeita. Tem certeza?')) {
        await db.timeRecords.clear();
        showToast('Todos os registros foram excluídos!', 'success');
        await applyReportFilters();
    }
});

// Make sure to expose variables for export
window.getCurrentReportData = () => currentReportData;
window.refreshReportDataForExport = async function () {
    if (typeof window.loadJornadasConfig === 'function') {
        try { await window.loadJornadasConfig(); } catch (_) {}
    }
    try {
        if (currentUser && currentUser.role === 'admin') {
            const users = await db.users.toArray();
            users.forEach(u => { userMap[u.id] = u; });
        } else if (currentUser) {
            const freshMe = await db.users.get(currentUser.id);
            if (freshMe) {
                currentUser = freshMe;
                window.currentUser = freshMe;
                userMap[freshMe.id] = freshMe;
            }
        }
    } catch (_) {}
    currentReportData = currentReportData.map(r => {
        const u = userMap[r.userId] || (currentUser && String(r.userId) === String(currentUser.id) ? currentUser : null);
        const freshCalc = (typeof window.getEffectiveRecordCalc === 'function')
            ? window.getEffectiveRecordCalc(r, u)
            : r.calc;
        return { ...r, calc: freshCalc };
    });
    return { data: currentReportData, userMap };
};
window.getUserMap = () => userMap;
