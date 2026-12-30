// js/db.js — Camada de Compatibilidade Supabase
// Substitui o Dexie/IndexedDB. Mantém a mesma API usada pelos outros arquivos JS.

// ─────────────────────────────────────────────
// HELPERS DE MAPEAMENTO (snake_case ↔ camelCase)
// ─────────────────────────────────────────────

function _mapUserFromDB(row) {
    if (!row) return null;
    const localAdmission = row.id ? localStorage.getItem('user_admission_date_' + row.id) : null;
    const localAvatar = row.id ? localStorage.getItem('user_avatar_url_' + row.id) : null;
    const dbAvatar = (row.avatar_url !== undefined && row.avatar_url !== null && String(row.avatar_url).trim() !== '')
        ? String(row.avatar_url).trim()
        : null;
    return {
        id:                 row.id,
        name:               row.name,
        cpf:                row.cpf,
        matricula:          row.matricula,
        email:              row.email,
        phone:              row.phone,
        role:               row.role,
        baseSalary:         row.base_salary,
        hourType:           row.hour_type,
        overtimeType:       row.overtime_type,
        journeyStart:       row.journey_start,
        journeyPauseStart:  row.journey_pause_start,
        journeyPauseEnd:    row.journey_pause_end,
        journeyEnd:         row.journey_end,
        admissionDate:      (row.admission_date !== undefined && row.admission_date !== null) ? row.admission_date : (localAdmission || null),
        profileColor:       row.profile_color,
        avatarUrl:          dbAvatar || localAvatar || null,
        status:             row.status,
        createdAt:          row.created_at
    };
}

function _mapUserToDB(data) {
    const row = {};
    if (data.name              !== undefined) row.name               = data.name;
    if (data.cpf               !== undefined) row.cpf                = data.cpf;
    if (data.matricula         !== undefined) row.matricula          = data.matricula;
    if (data.email             !== undefined) row.email              = data.email;
    if (data.phone             !== undefined) row.phone              = data.phone;
    if (data.role              !== undefined) row.role               = data.role;
    if (data.baseSalary        !== undefined) row.base_salary        = data.baseSalary;
    if (data.hourType          !== undefined) row.hour_type          = data.hourType;
    if (data.overtimeType      !== undefined) row.overtime_type      = data.overtimeType;
    if (data.journeyStart      !== undefined) row.journey_start      = data.journeyStart;
    if (data.journeyPauseStart !== undefined) row.journey_pause_start= data.journeyPauseStart;
    if (data.journeyPauseEnd   !== undefined) row.journey_pause_end  = data.journeyPauseEnd;
    if (data.journeyEnd        !== undefined) row.journey_end        = data.journeyEnd;
    if (data.admissionDate     !== undefined) row.admission_date     = data.admissionDate;
    if (data.profileColor      !== undefined) row.profile_color      = data.profileColor;
    if (data.avatarUrl         !== undefined) row.avatar_url         = data.avatarUrl;
    if (data.status            !== undefined) row.status             = data.status;
    return row;
}

function _mapRecordFromDB(row) {
    if (!row) return null;
    return {
        id:        row.id,
        userId:    row.user_id,
        date:      row.date,
        month:     row.month,
        jornada:   row.jornada,
        tipoExtra: row.tipo_extra,
        entrada:   row.entrada,
        pausa:     row.pausa,
        retorno:   row.retorno,
        saida:     row.saida,
        pausas:    row.pausas    || null,  // array de pausas flexíveis
        calc:      row.calc,
        createdAt: row.created_at
    };
}

function _mapRecordToDB(data) {
    const row = {};
    if (data.userId    !== undefined) row.user_id   = data.userId;
    if (data.date      !== undefined) row.date      = data.date;
    if (data.month     !== undefined) row.month     = data.month;
    if (data.jornada   !== undefined) row.jornada   = data.jornada;
    if (data.tipoExtra !== undefined) row.tipo_extra= data.tipoExtra;
    if (data.entrada   !== undefined) row.entrada   = data.entrada;
    if (data.pausa     !== undefined) row.pausa     = data.pausa;
    if (data.retorno   !== undefined) row.retorno   = data.retorno;
    if (data.saida     !== undefined) row.saida     = data.saida;
    if (data.pausas    !== undefined) row.pausas    = data.pausas;  // array flex
    if (data.calc      !== undefined) row.calc      = data.calc;
    return row;
}

function _mapSettingsFromDB(row) {
    if (!row) return null;
    const localFgts = localStorage.getItem('ponto_fgts_calculation');
    const local13 = localStorage.getItem('ponto_decimo_terceiro_calculation');
    const localIrrf = localStorage.getItem('ponto_irrf_calculation');
    return {
        id:                         row.user_id,
        userId:                     row.user_id,
        theme:                      row.theme,
        primaryColor:               row.primary_color,
        logoUrl:                    row.logo_url,
        systemName:                 row.system_name,
        inssCalculation:            row.inss_calculation,
        noturnoCalculation:         row.noturno_calculation,
        fgtsCalculation:            row.fgts_calculation !== undefined && row.fgts_calculation !== null
                                        ? !!row.fgts_calculation
                                        : (localFgts === 'true'),
        decimoTerceiroCalculation:  row.decimo_terceiro_calculation !== undefined && row.decimo_terceiro_calculation !== null
                                        ? !!row.decimo_terceiro_calculation
                                        : (local13 === 'true'),
        feriasCalculation:          row.ferias_calculation !== undefined && row.ferias_calculation !== null
                                        ? !!row.ferias_calculation
                                        : (localStorage.getItem('ponto_ferias_calculation') !== null ? localStorage.getItem('ponto_ferias_calculation') === 'true' : true),
        irrfCalculation:            row.irrf_calculation !== undefined && row.irrf_calculation !== null
                                        ? !!row.irrf_calculation
                                        : (localIrrf === 'true'),
        resetTokens:                row.reset_tokens,
        filters:                    row.filters || {}
    };
}

function _mapSettingsToDB(data) {
    const row = {};
    if (data.theme                      !== undefined) row.theme                       = data.theme;
    if (data.primaryColor               !== undefined) row.primary_color               = data.primaryColor;
    if (data.logoUrl                    !== undefined) row.logo_url                    = data.logoUrl;
    if (data.systemName                 !== undefined) row.system_name                 = data.systemName;
    if (data.inssCalculation            !== undefined) row.inss_calculation            = data.inssCalculation;
    if (data.noturnoCalculation         !== undefined) row.noturno_calculation         = data.noturnoCalculation;
    if (data.fgtsCalculation            !== undefined) row.fgts_calculation            = data.fgtsCalculation;
    if (data.decimoTerceiroCalculation  !== undefined) row.decimo_terceiro_calculation  = data.decimoTerceiroCalculation;
    if (data.feriasCalculation          !== undefined) row.ferias_calculation          = data.feriasCalculation;
    if (data.irrfCalculation            !== undefined) row.irrf_calculation            = data.irrfCalculation;
    if (data.resetTokens                !== undefined) row.reset_tokens                = data.resetTokens;
    if (data.filters                    !== undefined) row.filters                     = data.filters;
    return row;
}

// Helper: obter user_id do auth atual
async function _getAuthUserId() {
    const { data: { session } } = await _supabase.auth.getSession();
    return session?.user?.id || null;
}

// Helper: cria objeto de coleção com .toArray() e .first()
function _createCollection(queryFn, mapFn) {
    return {
        toArray: async () => {
            const data = await queryFn();
            return (data || []).map(mapFn);
        },
        first: async () => {
            const data = await queryFn();
            return (data && data.length > 0) ? mapFn(data[0]) : null;
        }
    };
}

// ─────────────────────────────────────────────
// OBJETO db — API COMPATÍVEL COM DEXIE
// ─────────────────────────────────────────────

const db = {

    // ── USERS ──────────────────────────────────────────────────────────
    users: {
        async get(id) {
            const { data, error } = await _supabase
                .from('users').select('*').eq('id', String(id)).maybeSingle();
            if (error) throw error;
            return _mapUserFromDB(data);
        },

        async toArray() {
            const { data, error } = await _supabase
                .from('users').select('*').order('name');
            if (error) throw error;
            return (data || []).map(_mapUserFromDB);
        },

        where(field) {
            // Suporte a compound where: { userId: x, date: y }
            if (typeof field === 'object') {
                const conditions = field;
                return _createCollection(async () => {
                    let q = _supabase.from('users').select('*');
                    for (const [key, val] of Object.entries(conditions)) {
                        const dbKey = { userId: 'user_id' }[key] || key;
                        q = q.eq(dbKey, val);
                    }
                    const { data, error } = await q;
                    if (error) throw error;
                    return data;
                }, _mapUserFromDB);
            }
            // Campo simples: .where('email').equals('...')
            return {
                equals: (value) => {
                    const dbField = { userId: 'user_id' }[field] || field;
                    return _createCollection(async () => {
                        const { data, error } = await _supabase
                            .from('users').select('*').eq(dbField, value);
                        if (error) throw error;
                        return data;
                    }, _mapUserFromDB);
                }
            };
        },

        async add(data) {
            // Usado apenas pelo admin ao adicionar funcionário manualmente
            // O ID deve ser fornecido em data.id (UUID do Supabase Auth)
            if (data.id && data.avatarUrl !== undefined) {
                try {
                    if (data.avatarUrl) localStorage.setItem('user_avatar_url_' + data.id, data.avatarUrl);
                    else localStorage.removeItem('user_avatar_url_' + data.id);
                } catch (_) {}
            }
            const row = { ...{ id: data.id }, ..._mapUserToDB(data) };
            try {
                const { error } = await _supabase.from('users').insert(row);
                if (error) throw error;
            } catch (err) {
                const msg = (err && err.message) || '';
                const isMissingCol = err && (err.code === '42703' || err.code === 'PGRST204' || msg.includes('avatar_url') || msg.includes('admission_date'));
                if (!isMissingCol) throw err;
                if (msg.includes('avatar_url') || 'avatar_url' in row) {
                    console.warn('[db.users] Coluna avatar_url ainda não criada no Supabase. Foto salva localmente.');
                    delete row.avatar_url;
                }
                if (msg.includes('admission_date')) {
                    delete row.admission_date;
                }
                const { error: err2 } = await _supabase.from('users').insert(row);
                if (err2) throw err2;
            }
        },

        async update(id, data) {
            // Se houver senha, precisa atualizar via RPC primeiro (auth.users)
            if (data.password) {
                const { error: pwdError } = await _supabase.rpc('admin_update_user_password', { 
                    target_user_id: id, 
                    new_password: data.password 
                });
                if (pwdError) throw pwdError;
            }

            if (data.admissionDate !== undefined) {
                if (data.admissionDate) {
                    localStorage.setItem('user_admission_date_' + id, data.admissionDate);
                } else {
                    localStorage.removeItem('user_admission_date_' + id);
                }
            }

            if (data.avatarUrl !== undefined) {
                try {
                    if (data.avatarUrl) {
                        localStorage.setItem('user_avatar_url_' + id, data.avatarUrl);
                    } else {
                        localStorage.removeItem('user_avatar_url_' + id);
                    }
                } catch (_) {}
            }

            const row = _mapUserToDB(data);
            if (Object.keys(row).length > 0) {
                let remaining = { ...row };
                for (let attempt = 0; attempt < 3; attempt++) {
                    if (Object.keys(remaining).length === 0) break;
                    const { error } = await _supabase
                        .from('users').update(remaining).eq('id', String(id));
                    if (!error) break;
                    const msg = error.message || '';
                    const isMissingCol = error.code === '42703' || error.code === 'PGRST204' || msg.includes('admission_date') || msg.includes('avatar_url');
                    if (!isMissingCol) throw error;
                    let stripped = false;
                    if ('admission_date' in remaining && (msg.includes('admission_date') || attempt === 0 && !msg.includes('avatar_url'))) {
                        console.warn('[db.users] Coluna admission_date ainda não criada no Supabase. Salvo localmente.');
                        delete remaining.admission_date;
                        stripped = true;
                    }
                    if ('avatar_url' in remaining && msg.includes('avatar_url')) {
                        console.warn('[db.users] Coluna avatar_url ainda não criada no Supabase. Foto salva localmente.');
                        delete remaining.avatar_url;
                        stripped = true;
                    }
                    if (!stripped) throw error;
                }
            }
        },

        async delete(id) {
            // Usa a RPC que criamos para garantir que o usuário seja removido 
            // tanto de auth.users quanto de public.users
            const { error } = await _supabase.rpc('admin_delete_user', { target_user_id: id });
            if (error) throw error;
        },

        async clear() {
            // Remove todos exceto o admin atual (proteção básica)
            const { data: { session } } = await _supabase.auth.getSession();
            const currentId = session?.user?.id || '';
            const { error } = await _supabase
                .from('users').delete().neq('id', currentId);
            if (error) throw error;
        }
    },

    // ── TIME RECORDS ───────────────────────────────────────────────────
    timeRecords: {
        async get(id) {
            const { data, error } = await _supabase
                .from('registros').select('*').eq('id', String(id)).maybeSingle();
            if (error) throw error;
            return _mapRecordFromDB(data);
        },

        async toArray() {
            const { data, error } = await _supabase
                .from('registros').select('*').order('date', { ascending: false });
            if (error) throw error;
            return (data || []).map(_mapRecordFromDB);
        },

        toCollection() {
            return _createCollection(async () => {
                const { data, error } = await _supabase
                    .from('registros').select('*').order('date', { ascending: false });
                if (error) throw error;
                return data;
            }, _mapRecordFromDB);
        },

        where(field) {
            // Compound where: { userId: x, date: y }
            if (typeof field === 'object') {
                const conditions = field;
                return _createCollection(async () => {
                    let q = _supabase.from('registros').select('*');
                    for (const [key, val] of Object.entries(conditions)) {
                        const dbKey = { userId: 'user_id', tipoExtra: 'tipo_extra' }[key] || key;
                        q = q.eq(dbKey, val);
                    }
                    const { data, error } = await q;
                    if (error) throw error;
                    return data;
                }, _mapRecordFromDB);
            }
            // Campo simples
            return {
                equals: (value) => {
                    const dbField = { userId: 'user_id', tipoExtra: 'tipo_extra' }[field] || field;
                    return _createCollection(async () => {
                        const { data, error } = await _supabase
                            .from('registros').select('*').eq(dbField, value)
                            .order('date', { ascending: false });
                        if (error) throw error;
                        return data;
                    }, _mapRecordFromDB);
                }
            };
        },

        async add(data) {
            const row = _mapRecordToDB(data);
            try {
                const { data: result, error } = await _supabase
                    .from('registros').insert(row).select('id').single();
                if (error) throw error;
                return result.id;
            } catch (err) {
                if (err && (String(err.message || '').includes('pausas') || err.code === '42703' || err.code === 'PGRST204')) {
                    console.warn('[db.timeRecords] Coluna pausas ausente no Supabase; salvando fallback sem array pausas.');
                    delete row.pausas;
                    const { data: result2, error: err2 } = await _supabase
                        .from('registros').insert(row).select('id').single();
                    if (err2) throw err2;
                    return result2.id;
                }
                throw err;
            }
        },

        async put(data) {
            const row = _mapRecordToDB(data);
            const execPut = async (payload) => {
                if (data.id) {
                    const { error } = await _supabase
                        .from('registros').update(payload).eq('id', String(data.id));
                    if (error) throw error;
                } else {
                    const { error } = await _supabase.from('registros').insert(payload);
                    if (error) throw error;
                }
            };
            try {
                await execPut(row);
            } catch (err) {
                if (err && (String(err.message || '').includes('pausas') || err.code === '42703' || err.code === 'PGRST204')) {
                    console.warn('[db.timeRecords] Coluna pausas ausente no Supabase; salvando fallback sem array pausas.');
                    delete row.pausas;
                    await execPut(row);
                } else {
                    throw err;
                }
            }
        },

        async delete(id) {
            const { error } = await _supabase
                .from('registros').delete().eq('id', String(id));
            if (error) throw error;
        },

        async clear() {
            // Admin: apagar todos os registros
            const { error } = await _supabase
                .from('registros').delete().not('id', 'is', null);
            if (error) throw error;
        },

        // Compatibilidade com bulkDelete (usado em admin.js)
        async bulkDelete(ids) {
            if (!ids || ids.length === 0) return;
            const { data, error } = await _supabase
                .from('registros').delete().in('id', ids.map(String));
            if (error) throw error;
        }
    },

    // ── SETTINGS (per-user isolation) ──────────────────────────────────
    settings: {
        /**
         * Busca settings. Se id === 'global' ou undefined, retorna do user logado.
         * Se id for um UUID específico, busca por aquele user_id (admin only via RLS).
         */
        async get(id) {
            let userId = id;
            if (!userId || userId === 'global') {
                // Obter user_id da sessão logada
                userId = await _getAuthUserId();
                if (!userId) return null;
            }
            
            const { data, error } = await _supabase
                .from('settings').select('*').eq('user_id', userId).maybeSingle();
            if (error) throw error;
            return _mapSettingsFromDB(data);
        },

        /**
         * Atualiza settings. Se id === 'global' ou undefined, atualiza do user logado.
         * Usa upsert para criar se não existir.
         */
        async update(id, data) {
            let userId = id;
            if (!userId || userId === 'global') {
                userId = await _getAuthUserId();
                if (!userId) throw new Error('Usuário não autenticado');
            }
            if (data.fgtsCalculation !== undefined) {
                localStorage.setItem('ponto_fgts_calculation', String(data.fgtsCalculation));
            }
            if (data.decimoTerceiroCalculation !== undefined) {
                localStorage.setItem('ponto_decimo_terceiro_calculation', String(data.decimoTerceiroCalculation));
            }
            if (data.feriasCalculation !== undefined) {
                localStorage.setItem('ponto_ferias_calculation', String(data.feriasCalculation));
            }
            if (data.irrfCalculation !== undefined) {
                localStorage.setItem('ponto_irrf_calculation', String(data.irrfCalculation));
            }
            let row = _mapSettingsToDB(data);
            
            try {
                const { data: updated, error: updateError } = await _supabase
                    .from('settings').update(row).eq('user_id', userId).select();
                
                if (updateError) throw updateError;
                
                if (!updated || updated.length === 0) {
                    const { error: insertError } = await _supabase
                        .from('settings').insert({ user_id: userId, ...row });
                    if (insertError) throw insertError;
                }
            } catch (err) {
                if (err && err.message && (err.message.includes('irrf_calculation') || err.message.includes('decimo_terceiro_calculation') || err.message.includes('ferias_calculation') || err.message.includes('fgts_calculation') || err.code === '42703' || err.code === 'PGRST204')) {
                    delete row.irrf_calculation;
                    delete row.decimo_terceiro_calculation;
                    delete row.ferias_calculation;
                    delete row.fgts_calculation;
                    const { data: updated2, error: err2 } = await _supabase
                        .from('settings').update(row).eq('user_id', userId).select();
                    if (err2) throw err2;
                    if (!updated2 || updated2.length === 0) {
                        const { error: insertError2 } = await _supabase
                            .from('settings').insert({ user_id: userId, ...row });
                        if (insertError2) throw insertError2;
                    }
                } else {
                    throw err;
                }
            }
        },

        async put(data) {
            let userId = data.userId || data.id;
            if (!userId || userId === 'global') {
                userId = await _getAuthUserId();
                if (!userId) throw new Error('Usuário não autenticado');
            }
            if (data.fgtsCalculation !== undefined) {
                localStorage.setItem('ponto_fgts_calculation', String(data.fgtsCalculation));
            }
            if (data.decimoTerceiroCalculation !== undefined) {
                localStorage.setItem('ponto_decimo_terceiro_calculation', String(data.decimoTerceiroCalculation));
            }
            if (data.feriasCalculation !== undefined) {
                localStorage.setItem('ponto_ferias_calculation', String(data.feriasCalculation));
            }
            if (data.irrfCalculation !== undefined) {
                localStorage.setItem('ponto_irrf_calculation', String(data.irrfCalculation));
            }
            let row = _mapSettingsToDB(data);
            
            try {
                const { data: updated, error: updateError } = await _supabase
                    .from('settings').update(row).eq('user_id', userId).select();
                
                if (updateError) throw updateError;
                
                if (!updated || updated.length === 0) {
                    const { error: insertError } = await _supabase
                        .from('settings').insert({ user_id: userId, ...row });
                    if (insertError) throw insertError;
                }
            } catch (err) {
                if (err && err.message && (err.message.includes('irrf_calculation') || err.message.includes('decimo_terceiro_calculation') || err.message.includes('ferias_calculation') || err.message.includes('fgts_calculation') || err.code === '42703' || err.code === 'PGRST204')) {
                    delete row.irrf_calculation;
                    delete row.decimo_terceiro_calculation;
                    delete row.ferias_calculation;
                    delete row.fgts_calculation;
                    const { data: updated2, error: err2 } = await _supabase
                        .from('settings').update(row).eq('user_id', userId).select();
                    if (err2) throw err2;
                    if (!updated2 || updated2.length === 0) {
                        const { error: insertError2 } = await _supabase
                            .from('settings').insert({ user_id: userId, ...row });
                        if (insertError2) throw insertError2;
                    }
                } else {
                    throw err;
                }
            }
        },

        async add(data) {
            let userId = data.userId || data.id;
            if (!userId || userId === 'global') {
                userId = await _getAuthUserId();
                if (!userId) throw new Error('Usuário não autenticado');
            }
            const row = { user_id: userId, ..._mapSettingsToDB(data) };
            const { error } = await _supabase.from('settings').insert(row);
            if (error) throw error;
        }
    }
};

// ─────────────────────────────────────────────
// UTILITÁRIOS GLOBAIS
// ─────────────────────────────────────────────

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let icon = 'fa-circle-info';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'error')   icon = 'fa-circle-xmark';
    if (type === 'warning') icon = 'fa-triangle-exclamation';

    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => {
            if (container.contains(toast)) container.removeChild(toast);
        }, 300);
    }, 3000);
}

/**
 * Calcula o desconto do INSS de acordo com as faixas progressivas de 2026.
 */
window.calculateINSS = function(grossSalary) {
    if (grossSalary <= 0) return 0;
    let inss = 0;
    if (grossSalary <= 1621.00) {
        inss = grossSalary * 0.075;
    } else if (grossSalary <= 2902.84) {
        inss = (1621.00 * 0.075) + ((grossSalary - 1621.00) * 0.09);
    } else if (grossSalary <= 4354.27) {
        inss = (1621.00 * 0.075) + ((2902.84 - 1621.00) * 0.09) + ((grossSalary - 2902.84) * 0.12);
    } else {
        const limit = Math.min(grossSalary, 8475.55);
        inss = (1621.00 * 0.075) + ((2902.84 - 1621.00) * 0.09) + ((4354.27 - 2902.84) * 0.12) + ((limit - 4354.27) * 0.14);
    }
    return Number(inss.toFixed(2));
};

/**
 * Calcula o valor do FGTS mensal de acordo com a CLT (Art. 15 da Lei nº 8.036/1990).
 * O FGTS é uma obrigação do empregador (8% sobre a remuneração mensal bruta:
 * salário base + horas extras + adicionais).
 * Não é descontado do salário líquido do trabalhador.
 */
window.calculateFGTS = function(grossSalary) {
    if (grossSalary <= 0) return 0;
    return Number((grossSalary * 0.08).toFixed(2));
};

/**
 * Calcula o 13º salário de acordo com a CLT (Lei nº 4.090/1962, Lei nº 4.749/1965 e Súmulas TST).
 * 
 * Regras Oficiais da CLT:
 * 1. Proporcionalidade dos Avos (Art. 1º, § 1º e § 2º da Lei 4.090/1962):
 *    - A gratificação corresponde a 1/12 da remuneração devida por mês trabalhado no ano.
 *    - Fração igual ou superior a 15 dias trabalhados no mês conta como 1 mês integral (1 avo).
 *    - No decorrer do ano, na competência mensal consultada (ex: Outubro = mês 10), o funcionário
 *      acumulou os avos decorridos até o respectivo mês (ex: 10/12 avos como provisão acumulada).
 *    - Em Dezembro (ou na quitação final), atinge o total de avos do ano (12/12 Integral para vínculo regular).
 * 
 * 2. Parcelas Oficiais (Lei nº 4.749/1965):
 *    - 1ª Parcela (Adiantamento): Paga entre 1º de fevereiro e 30 de novembro.
 *      Equivale a 50% do valor total devido no ano, SEM incidência de descontos (INSS/IRRF).
 *    - 2ª Parcela (Saldo final): Paga até 20 de dezembro.
 *      Deduz a 1ª parcela adiantada e sofre incidência exclusiva de INSS e IRRF sobre o valor integral do 13º.
 * 
 * 3. Base Remuneratória (CLT Art. 457, Súmulas 45 e 60 do TST):
 *    - Inclui o salário base somado às médias habituais de horas extras e adicionais.
 * 
 * @param {number} baseSalary - Salário base (ou remuneração)
 * @param {string} admissionDateStr - Data de admissão ('YYYY-MM-DD')
 * @param {string} refMonthStr - Mês de referência ('YYYY-MM')
 * @param {number} [mediaExtras=0] - Média de adicionais/horas extras habituais
 */
window.calculateDecimoTerceiro = function(baseSalary, admissionDateStr, refMonthStr, mediaExtras = 0) {
    const remuneracaoBase = Number((Number(baseSalary || 0) + Number(mediaExtras || 0)).toFixed(2));
    if (remuneracaoBase <= 0) {
        return {
            avos: 0,
            valor: 0,
            valorIntegralAno: 0,
            valorProporcionalMes: 0,
            avosAcumuladosMes: 0,
            totalAvosAno: 12,
            isIntegral: true,
            isCompetenciaIntegral: false,
            mesesEmpresa: 0,
            admissaoFormatada: '—',
            primeiraParcela: 0,
            segundaParcelaBruta: 0,
            inssDecimo: 0,
            irrfDecimo: 0,
            segundaParcela: 0,
            remuneracaoBase: 0,
            baseSalary: 0,
            mediaExtras: 0,
            refMonth: 12,
            refYear: new Date().getFullYear()
        };
    }

    const now = new Date();
    let refYear = now.getFullYear();
    let refMonth = now.getMonth() + 1; // 1 a 12

    if (refMonthStr && typeof refMonthStr === 'string' && refMonthStr.includes('-')) {
        const parts = refMonthStr.split('-');
        refYear = parseInt(parts[0], 10) || refYear;
        refMonth = parseInt(parts[1], 10) || refMonth;
    }

    let avosAcumuladosMes = Math.min(12, Math.max(1, refMonth)); // Provisão até o mês filtrado
    let totalAvosAno = 12; // Total de avos devidos no ano completo
    let mesesEmpresa = 0;
    let admissaoFormatada = '—';
    let isAdmitidoAnoAtual = false;

    // Quantidade real de dias no mês
    function _diasNoMes(ano, mes) {
        return new Date(ano, mes, 0).getDate();
    }

    if (admissionDateStr && typeof admissionDateStr === 'string' && admissionDateStr.includes('-')) {
        const parts = admissionDateStr.split('-');
        const admYear = parseInt(parts[0], 10);
        const admMonth = parseInt(parts[1], 10);
        const admDay = parseInt(parts[2], 10);

        admissaoFormatada = String(admDay).padStart(2, '0') + '/' + String(admMonth).padStart(2, '0') + '/' + admYear;

        // Cálculo de meses totais de vínculo na empresa
        const diffMonths = ((refYear - admYear) * 12) + (refMonth - admMonth);
        const diasMesAdm = _diasNoMes(admYear, admMonth);
        const diasTrabalhadosAdm = Math.max(0, diasMesAdm - admDay + 1);
        const admMonthValido = (diasTrabalhadosAdm >= 15);

        mesesEmpresa = Math.max(0, diffMonths + (admMonthValido ? 1 : 0));

        if (admYear < refYear) {
            // Admitido em ano anterior: em refYear trabalhou desde 1º de janeiro
            totalAvosAno = 12;
            avosAcumuladosMes = Math.min(12, Math.max(0, refMonth));
            isAdmitidoAnoAtual = false;
        } else if (admYear === refYear) {
            // Admitido no próprio ano consultado
            isAdmitidoAnoAtual = true;
            const admMonthCount = admMonthValido ? 1 : 0;
            totalAvosAno = Math.min(12, Math.max(0, (12 - admMonth) + admMonthCount));

            if (refMonth < admMonth) {
                avosAcumuladosMes = 0;
            } else if (refMonth === admMonth) {
                avosAcumuladosMes = admMonthCount;
            } else {
                avosAcumuladosMes = Math.min(totalAvosAno, Math.max(0, (refMonth - admMonth) + admMonthCount));
            }
        } else {
            // Data futura ao ano consultado
            totalAvosAno = 0;
            avosAcumuladosMes = 0;
        }
    }

    const valorDevidoAno = Number(((remuneracaoBase / 12) * totalAvosAno).toFixed(2));
    const valorProporcionalMes = Number(((remuneracaoBase / 12) * avosAcumuladosMes).toFixed(2));

    // 1ª Parcela (50% do total anual devido, paga entre fevereiro e 30 de novembro - SEM descontos de INSS/IRRF)
    const primeiraParcela = Number((valorDevidoAno * 0.5).toFixed(2));

    // 2ª Parcela Bruta (Quitação final até 20 de dezembro)
    const segundaParcelaBruta = Number((valorDevidoAno - primeiraParcela).toFixed(2));

    // Descontos oficiais de INSS e IRRF sobre o valor total anual do 13º (tributação exclusiva)
    const inssDecimo = (typeof window.calculateINSS === 'function')
        ? window.calculateINSS(valorDevidoAno)
        : 0;

    const irrfInfoDecimo = (typeof window.calculateIRRF === 'function')
        ? window.calculateIRRF(valorDevidoAno, inssDecimo)
        : { valor: 0 };
    const irrfDecimo = irrfInfoDecimo ? (irrfInfoDecimo.valor || 0) : 0;

    // 2ª Parcela Líquida final a receber (deduz adiantamento da 1ª parcela, INSS e IRRF)
    const segundaParcelaLiquida = Math.max(0, Number((segundaParcelaBruta - inssDecimo - irrfDecimo).toFixed(2)));

    // Se consultado em Dezembro, a competência é integral
    const isCompetenciaIntegral = (avosAcumuladosMes === 12);

    return {
        // Avos e valores apurados para a competência consultada (provisão CLT)
        avos: avosAcumuladosMes,
        valor: isCompetenciaIntegral ? valorDevidoAno : valorProporcionalMes,
        valorIntegralAno: valorDevidoAno,
        valorProporcionalMes: valorProporcionalMes,
        avosAcumuladosMes: avosAcumuladosMes,
        totalAvosAno: totalAvosAno,
        isIntegral: (totalAvosAno === 12),
        isCompetenciaIntegral: isCompetenciaIntegral,
        isAdmitidoAnoAtual: isAdmitidoAnoAtual,
        mesesEmpresa: mesesEmpresa,
        admissaoFormatada: admissaoFormatada,
        primeiraParcela: primeiraParcela,
        segundaParcelaBruta: segundaParcelaBruta,
        inssDecimo: inssDecimo,
        irrfDecimo: irrfDecimo,
        segundaParcela: segundaParcelaLiquida,
        remuneracaoBase: remuneracaoBase,
        baseSalary: Number(baseSalary || 0),
        mediaExtras: Number(mediaExtras || 0),
        refMonth: refMonth,
        refYear: refYear
    };
};

/**
 * Calcula o valor das Férias + 1/3 Constitucional de acordo com a CLT (Art. 129 a 145 CLT, Art. 7º, XVII CF/88 e Súmula 151/TST).
 * 
 * Regras Oficiais da CLT:
 * 1. Remuneração Base de Férias (Art. 142 da CLT e Súmula 151 do TST):
 *    - A remuneração base é composta pelo salário base contratual somado à média dos adicionais habituais
 *      (horas extras 50%, horas extras 100%, adicional noturno, etc.) apurados no período aquisitivo.
 *      Remuneração Base = Salário Base + Média de Horas Extras/Adicionais.
 * 
 * 2. Período Aquisitivo e Proporcionalidade de Dias (Art. 130 e Art. 146 da CLT):
 *    - A cada 12 meses de contrato (período aquisitivo), o empregado adquire direito a 30 dias corridos de férias.
 *    - Cada mês trabalhado (ou fração igual ou superior a 15 dias) confere 1/12 avos, o que equivale a 2,5 dias de férias.
 *    - Na competência mensal consultada (ex: mês 10), acumulam-se os avos decorridos do período aquisitivo.
 * 
 * 3. Terço Constitucional (Art. 7º, inciso XVII da CF/88):
 *    - Todo trabalhador tem direito a gozo de férias anuais remuneradas com, pelo menos, um terço a mais do que o salário normal.
 *    - Terço Constitucional = Valor das Férias ÷ 3.
 * 
 * 4. Total Bruto e Descontos Legais (Art. 214 Dec. 3.048/99 e Art. 620 RIR/2018):
 *    - Total Bruto = Valor Férias + Terço Constitucional.
 *    - Sofre incidência exclusiva de INSS e IRRF (tabela progressiva oficial 2026).
 * 
 * @param {number} baseSalary - Salário base mensal
 * @param {string} admissionDateStr - Data de admissão ('YYYY-MM-DD')
 * @param {string} refMonthStr - Mês de referência ('YYYY-MM')
 * @param {number} [mediaExtras=0] - Média de horas extras e adicionais apurados
 * @returns {object} Detalhamento completo do cálculo de férias CLT
 */
window.calculateFerias = function(baseSalary, admissionDateStr, refMonthStr, mediaExtras = 0) {
    const remuneracaoBase = Number((Number(baseSalary || 0) + Number(mediaExtras || 0)).toFixed(2));
    if (remuneracaoBase <= 0) {
        return {
            avos: 0,
            totalAvos: 12,
            diasFerias: 0,
            valorFerias: 0,
            tercoConstitucional: 0,
            totalBruto: 0,
            inssFerias: 0,
            irrfFerias: 0,
            totalLiquido: 0,
            valorIntegralAno: 0,
            feriasIntegral: 0,
            tercoIntegral: 0,
            liquidoIntegral: 0,
            remuneracaoBase: 0,
            baseSalary: 0,
            mediaExtras: 0,
            isIntegral: true,
            isCompetenciaIntegral: false,
            mesesEmpresa: 0,
            admissaoFormatada: '—',
            refMonth: 12,
            refYear: new Date().getFullYear()
        };
    }

    const now = new Date();
    let refYear = now.getFullYear();
    let refMonth = now.getMonth() + 1;

    if (refMonthStr && typeof refMonthStr === 'string' && refMonthStr.includes('-')) {
        const parts = refMonthStr.split('-');
        refYear = parseInt(parts[0], 10) || refYear;
        refMonth = parseInt(parts[1], 10) || refMonth;
    }

    let avosAcumulados = Math.min(12, Math.max(1, refMonth));
    let totalAvos = 12;
    let mesesEmpresa = 0;
    let admissaoFormatada = '—';
    let isAdmitidoAnoAtual = false;

    function _diasNoMes(ano, mes) {
        return new Date(ano, mes, 0).getDate();
    }

    if (admissionDateStr && typeof admissionDateStr === 'string' && admissionDateStr.includes('-')) {
        const parts = admissionDateStr.split('-');
        const admYear = parseInt(parts[0], 10);
        const admMonth = parseInt(parts[1], 10);
        const admDay = parseInt(parts[2], 10);

        admissaoFormatada = String(admDay).padStart(2, '0') + '/' + String(admMonth).padStart(2, '0') + '/' + admYear;

        const diffMonths = ((refYear - admYear) * 12) + (refMonth - admMonth);
        const diasMesAdm = _diasNoMes(admYear, admMonth);
        const diasTrabalhadosAdm = Math.max(0, diasMesAdm - admDay + 1);
        const admMonthValido = (diasTrabalhadosAdm >= 15);

        mesesEmpresa = Math.max(0, diffMonths + (admMonthValido ? 1 : 0));

        if (admYear < refYear) {
            // Se admitido em ano anterior e vínculo >= 12 meses, possui período aquisitivo completo (12/12)
            if (mesesEmpresa >= 12) {
                avosAcumulados = 12;
            } else {
                avosAcumulados = Math.min(12, mesesEmpresa);
            }
            totalAvos = 12;
            isAdmitidoAnoAtual = false;
        } else if (admYear === refYear) {
            isAdmitidoAnoAtual = true;
            const admMonthCount = admMonthValido ? 1 : 0;
            totalAvos = Math.min(12, Math.max(0, (12 - admMonth) + admMonthCount));

            if (refMonth < admMonth) {
                avosAcumulados = 0;
            } else if (refMonth === admMonth) {
                avosAcumulados = admMonthCount;
            } else {
                avosAcumulados = Math.min(totalAvos, Math.max(0, (refMonth - admMonth) + admMonthCount));
            }
        } else {
            avosAcumulados = 0;
            totalAvos = 0;
        }
    } else {
        avosAcumulados = 12;
        totalAvos = 12;
    }

    // Dias de férias proporcionais (30 dias / 12 = 2,5 dias por avo)
    const diasFerias = Math.round((avosAcumulados * 2.5) * 10) / 10;

    // Valor proporcional das férias (remuneração simples)
    const valorFerias = Number(((remuneracaoBase / 12) * avosAcumulados).toFixed(2));

    // Terço constitucional (1/3 sobre o valor das férias)
    const tercoConstitucional = Number((valorFerias / 3).toFixed(2));

    // Total Bruto de Férias a receber
    const totalBruto = Number((valorFerias + tercoConstitucional).toFixed(2));

    // Descontos Legais CLT (INSS e IRRF sobre a remuneração de férias)
    const inssFerias = (typeof window.calculateINSS === 'function')
        ? window.calculateINSS(totalBruto)
        : 0;

    const irrfInfoFerias = (typeof window.calculateIRRF === 'function')
        ? window.calculateIRRF(totalBruto, inssFerias)
        : { valor: 0 };
    const irrfFerias = irrfInfoFerias ? (irrfInfoFerias.valor || 0) : 0;

    const totalLiquido = Math.max(0, Number((totalBruto - inssFerias - irrfFerias).toFixed(2)));

    // Projeção integral de 30 dias (12/12)
    const feriasIntegral = remuneracaoBase;
    const tercoIntegral = Number((remuneracaoBase / 3).toFixed(2));
    const totalBrutoIntegral = Number((feriasIntegral + tercoIntegral).toFixed(2));
    const inssIntegral = (typeof window.calculateINSS === 'function') ? window.calculateINSS(totalBrutoIntegral) : 0;
    const irrfInfoIntegral = (typeof window.calculateIRRF === 'function') ? window.calculateIRRF(totalBrutoIntegral, inssIntegral) : { valor: 0 };
    const irrfIntegral = irrfInfoIntegral ? (irrfInfoIntegral.valor || 0) : 0;
    const liquidoIntegral = Math.max(0, Number((totalBrutoIntegral - inssIntegral - irrfIntegral).toFixed(2)));

    const isIntegral = (avosAcumulados === 12);

    return {
        avos: avosAcumulados,
        totalAvos: totalAvos,
        diasFerias: diasFerias,
        valorFerias: valorFerias,
        tercoConstitucional: tercoConstitucional,
        totalBruto: totalBruto,
        inssFerias: inssFerias,
        irrfFerias: irrfFerias,
        totalLiquido: totalLiquido,
        // Integrais (30 dias)
        valorIntegralAno: totalBrutoIntegral,
        feriasIntegral: feriasIntegral,
        tercoIntegral: tercoIntegral,
        liquidoIntegral: liquidoIntegral,
        // Composição
        remuneracaoBase: remuneracaoBase,
        baseSalary: Number(baseSalary || 0),
        mediaExtras: Number(mediaExtras || 0),
        isIntegral: isIntegral,
        isCompetenciaIntegral: isIntegral,
        isAdmitidoAnoAtual: isAdmitidoAnoAtual,
        mesesEmpresa: mesesEmpresa,
        admissaoFormatada: admissaoFormatada,
        refMonth: refMonth,
        refYear: refYear
    };
};



/**
 * Calcula o desconto do Imposto de Renda Retido na Fonte (IRRF) conforme
 * a Lei nº 15.270/2025 (novas regras de 2026) e Lei nº 15.191/2025 (tabela progressiva).
 * 
 * Regras Oficiais da Receita Federal:
 * 1. Rendimentos até R$ 5.000,00:
 *    - Isenção total garantida por lei (imposto final = R$ 0,00).
 * 2. Rendimentos de R$ 5.000,01 até R$ 7.350,00 (Faixa de Transição):
 *    - Aplica-se a tabela progressiva oficial sobre a base deduzida.
 *    - Aplica-se o Redutor Decrescente da Lei nº 15.270/2025:
 *      Redução = 978,62 - (0,133145 * Remuneração Bruta)
 *    - Aplica-se a opção mais favorável ao trabalhador (dedução legal de INSS ou desconto simplificado de R$ 607,20).
 *    - Imposto Final = max(0, Imposto da Tabela - Redução).
 * 3. Rendimentos acima de R$ 7.350,00:
 *    - Tabela progressiva integral sem redutor adicional.
 * 
 * @param {number} grossSalary - Remuneração bruta total mensal (Salário base + Horas extras + Adicionais)
 * @param {number} [inssDiscount] - Valor da contribuição ao INSS retida no mês
 * @returns {object} Detalhamento completo do cálculo do IRRF 2026
 */
window.calculateIRRF = function(grossSalary, inssDiscount) {
    if (!grossSalary || grossSalary <= 0) {
        return {
            valor: 0,
            baseCalculo: 0,
            salarioBruto: 0,
            inss: 0,
            aliquotaNominal: 0,
            aliquotaEfetiva: 0,
            impostoTabela: 0,
            reducao2026: 0,
            deducaoUtilizada: 0,
            tipoDeducao: 'Nenhuma',
            isIsento: true,
            regra: 'Isento'
        };
    }

    // 1. INSS oficial
    const inssVal = (typeof inssDiscount === 'number' && inssDiscount >= 0)
        ? inssDiscount
        : ((typeof window.calculateINSS === 'function') ? window.calculateINSS(grossSalary) : 0);

    // 2. Isenção total da Lei 15.270/2025 para remuneração de até R$ 5.000,00
    if (grossSalary <= 5000.00) {
        const baseINSS = Math.max(0, grossSalary - inssVal);
        return {
            valor: 0,
            baseCalculo: Number(baseINSS.toFixed(2)),
            salarioBruto: grossSalary,
            inss: inssVal,
            aliquotaNominal: 0,
            aliquotaEfetiva: 0,
            impostoTabela: 0,
            reducao2026: 0,
            deducaoUtilizada: inssVal,
            tipoDeducao: 'Isenção Integral',
            isIsento: true,
            regra: 'Isento até R$ 5.000 (Lei 15.270/26)'
        };
    }

    // 3. Tabela Progressiva Oficial Mensal (Lei nº 15.191/2025)
    function calcImpostoBruto(base) {
        if (base <= 2428.80) return { imposto: 0, aliq: 0, deduc: 0 };
        if (base <= 2826.65) return { imposto: Math.max(0, (base * 0.075) - 182.16), aliq: 7.5, deduc: 182.16 };
        if (base <= 3751.05) return { imposto: Math.max(0, (base * 0.15) - 394.16), aliq: 15.0, deduc: 394.16 };
        if (base <= 4664.68) return { imposto: Math.max(0, (base * 0.225) - 675.49), aliq: 22.5, deduc: 675.49 };
        return { imposto: Math.max(0, (base * 0.275) - 908.73), aliq: 27.5, deduc: 908.73 };
    }

    // 4. Redutor da Lei nº 15.270/2025 para a faixa de transição (R$ 5.000,01 a R$ 7.350,00)
    let reducao2026 = 0;
    let regraDesc = 'Tabela Progressiva 2026';

    if (grossSalary <= 7350.00) {
        reducao2026 = Math.max(0, 978.62 - (0.133145 * grossSalary));
        regraDesc = 'Faixa Transição 2026 (com Redutor)';
    }

    // 5. Comparar deduções legais: INSS real vs Desconto Simplificado (R$ 607,20)
    // A Receita Federal assegura a aplicação do desconto mais vantajoso ao trabalhador
    const baseINSS = Math.max(0, grossSalary - inssVal);
    const impostoINSS = calcImpostoBruto(baseINSS);
    const finalINSS = Math.max(0, impostoINSS.imposto - reducao2026);

    const deducaoSimplificada = 607.20;
    const baseSimp = Math.max(0, grossSalary - deducaoSimplificada);
    const impostoSimp = calcImpostoBruto(baseSimp);
    const finalSimp = Math.max(0, impostoSimp.imposto - reducao2026);

    let baseFinal = baseINSS;
    let deducaoFinal = inssVal;
    let tipoDeducao = 'Dedução INSS';
    let impostoTabela = impostoINSS.imposto;
    let aliquotaNominal = impostoINSS.aliq;
    let impostoFinal = finalINSS;

    if (finalSimp < finalINSS) {
        baseFinal = baseSimp;
        deducaoFinal = deducaoSimplificada;
        tipoDeducao = 'Desconto Simplificado';
        impostoTabela = impostoSimp.imposto;
        aliquotaNominal = impostoSimp.aliq;
        impostoFinal = finalSimp;
    }

    const impostoArredondado = Number(impostoFinal.toFixed(2));

    return {
        valor: impostoArredondado,
        baseCalculo: Number(baseFinal.toFixed(2)),
        salarioBruto: grossSalary,
        inss: inssVal,
        aliquotaNominal: aliquotaNominal,
        aliquotaEfetiva: Number(((impostoArredondado / grossSalary) * 100).toFixed(2)),
        impostoTabela: Number(impostoTabela.toFixed(2)),
        reducao2026: Number(reducao2026.toFixed(2)),
        deducaoUtilizada: Number(deducaoFinal.toFixed(2)),
        tipoDeducao: tipoDeducao,
        isIsento: impostoArredondado <= 0,
        regra: regraDesc
    };
};

// ─────────────────────────────────────────────────────────────────────────────
// GERENCIADOR GLOBAL DE JORNADAS DE TRABALHO EDITÁVEIS
// Permite ao Administrador editar a carga horária (horas e minutos) de cada
// jornada mantendo intactas todas as regras de pausa e horas extras (CLT).
// ─────────────────────────────────────────────────────────────────────────────

const JORNADAS_STORAGE_KEY = 'ponto_jornadas_config';

window.DEFAULT_JORNADAS = {
    '8h': {
        key: '8h',
        hours: 8,
        minutes: 0,
        corrida: false,
        isExtraOnly: false
    },
    '7h20': {
        key: '7h20',
        hours: 7,
        minutes: 20,
        corrida: true,
        isExtraOnly: false
    },
    '7h20flex': {
        key: '7h20flex',
        hours: 7,
        minutes: 20,
        corrida: false,
        flex: true,
        isExtraOnly: false
    },
    '4h': {
        key: '4h',
        hours: 4,
        minutes: 0,
        corrida: true,
        isExtraOnly: false
    },
    'extra': {
        key: 'extra',
        hours: 0,
        minutes: 0,
        corrida: true,
        isExtraOnly: true
    },
    '8h24_2026': {
        key: '8h24_2026',
        hours: 8,
        minutes: 24,
        corrida: false,
        isExtraOnly: false,
        weeklyHours: 42,
        divisor: 210,
        vigencia: '16/12/2026'
    },
    '8h_2027': {
        key: '8h_2027',
        hours: 8,
        minutes: 0,
        corrida: false,
        isExtraOnly: false,
        weeklyHours: 40,
        divisor: 200,
        vigencia: '16/12/2027'
    }
};

function _sanitizeJornadasConfig(raw) {
    const result = {};
    Object.keys(window.DEFAULT_JORNADAS).forEach(key => {
        const def = window.DEFAULT_JORNADAS[key];
        const src = (raw && typeof raw === 'object' && raw[key]) ? raw[key] : def;
        let h = parseInt(src.hours, 10);
        let m = parseInt(src.minutes, 10);
        if (isNaN(h) || h < 0) h = def.hours;
        if (h > 24) h = 24;
        if (isNaN(m) || m < 0) m = def.minutes;
        if (m > 59) m = 59;
        if (h === 24 && m > 0) m = 0;

        const entry = {
            key: key,
            hours: h,
            minutes: m,
            corrida: def.corrida,
            isExtraOnly: def.isExtraOnly
        };

        if (def.flex) entry.flex = true;
        if (def.divisor) entry.divisor = def.divisor;
        if (def.weeklyHours) entry.weeklyHours = def.weeklyHours;
        if (def.vigencia) entry.vigencia = def.vigencia;

        result[key] = entry;
    });
    return result;
}

let _jornadasMemoryCache = null;

window.getJornadasConfigSync = function () {
    if (_jornadasMemoryCache) return _jornadasMemoryCache;
    try {
        const saved = localStorage.getItem(JORNADAS_STORAGE_KEY);
        if (saved) {
            _jornadasMemoryCache = _sanitizeJornadasConfig(JSON.parse(saved));
            return _jornadasMemoryCache;
        }
    } catch (e) {
        console.warn('[Jornadas] Aviso ao ler cache local:', e);
    }
    _jornadasMemoryCache = _sanitizeJornadasConfig(window.DEFAULT_JORNADAS);
    return _jornadasMemoryCache;
};

window.formatJornadaLabel = function (key, hours, minutes) {
    const h = Math.max(0, Math.floor(Number(hours) || 0));
    const m = Math.max(0, Math.min(59, Math.floor(Number(minutes) || 0)));
    const hhmm = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

    if (key === 'extra') {
        if (h === 0 && m === 0) return 'Jornada Horas Extras Corridas';
        if (m === 0) return `Jornada ${h} Horas Extras Corridas`;
        return `Jornada ${hhmm} Horas Extras Corridas`;
    }

    if (key === '7h20flex') {
        if (m === 0) return `Jornada ${h} Horas Flexível`;
        return `Jornada ${h}h${String(m).padStart(2, '0')} Flexível`;
    }

    if (key === '8h24_2026') {
        const timeTxt = m === 0 ? `${h}h` : hhmm;
        return `Jornada ${timeTxt} — 16/12/2026`;
    }

    if (key === '8h_2027') {
        const timeTxt = m === 0 ? `${h}h` : hhmm;
        return `Jornada ${timeTxt} — 16/12/2027`;
    }

    const def = window.DEFAULT_JORNADAS[key];
    const isCorrida = def ? def.corrida : (key === '7h20' || key === '4h');

    if (isCorrida) {
        if (m === 0) return `Jornada ${h} Horas Corridas`;
        return `Jornada ${hhmm} Horas Corridas`;
    }

    // Jornada normal (com intervalo/pausa)
    if (m === 0) return `Jornada ${h} Horas`;
    return `Jornada ${hhmm} Horas`;
};

window.getJornadaLabel = function (key) {
    const cfg = window.getJornadasConfigSync();
    if (cfg[key]) {
        return window.formatJornadaLabel(key, cfg[key].hours, cfg[key].minutes);
    }
    return key || 'Jornada 8 Horas';
};

window.getJornadaTargetMinutes = function (key) {
    const cfg = window.getJornadasConfigSync();
    if (key === 'extra') {
        return 0;
    }
    if (cfg[key]) {
        return (cfg[key].hours * 60) + cfg[key].minutes;
    }
    if (key === '8h') return 8 * 60;
    if (key === '8h24_2026') return (8 * 60) + 24;
    if (key === '8h_2027') return 8 * 60;
    if (key === '7h20' || key === '7h20flex') return (7 * 60) + 20;
    if (key === '4h') return 4 * 60;
    return 0;
};

/**
 * Retorna o divisor mensal para cálculo do salário-hora conforme a jornada.
 * - Novas jornadas (Decreto nº 13.173/2026): 8h24_2026 -> 210 | 8h_2027 -> 200
 * - Jornadas antigas (8h, 7h20, 7h20flex, 4h, extra): preserva 220 (sem alterar cálculos legados).
 */
window.getJornadaDivisor = function (key) {
    const cfg = window.getJornadasConfigSync();
    if (cfg && cfg[key] && cfg[key].divisor > 0) {
        return cfg[key].divisor;
    }
    if (key === '8h24_2026') return 210;
    if (key === '8h_2027') return 200;
    return 220;
};

window.applyJornadaLabelsToDOM = function () {
    if (typeof document === 'undefined') return;
    const selectIds = ['ponto-jornada', 'emp-journey', 'profile-journey'];
    selectIds.forEach(id => {
        const sel = document.getElementById(id);
        if (!sel) return;
        Array.from(sel.options).forEach(opt => {
            if (opt.value) {
                opt.textContent = window.getJornadaLabel(opt.value);
            }
        });
    });

    // Atualiza texto de jornada exibido no perfil caso esteja na tela de perfil
    if (document.getElementById('info-journey-type') && window.currentUser) {
        const effectiveType = window.currentUser.hourType || '8h';
        document.getElementById('info-journey-type').textContent = window.getJornadaLabel(effectiveType);
    }
};

window.loadJornadasConfig = async function () {
    try {
        const { data, error } = await _supabase
            .from('settings')
            .select('reset_tokens')
            .eq('id', 'jornadas_config')
            .maybeSingle();

        if (!error && data && data.reset_tokens) {
            const parsed = JSON.parse(data.reset_tokens);
            _jornadasMemoryCache = _sanitizeJornadasConfig(parsed);
            localStorage.setItem(JORNADAS_STORAGE_KEY, JSON.stringify(_jornadasMemoryCache));
        } else {
            window.getJornadasConfigSync();
        }
    } catch (e) {
        window.getJornadasConfigSync();
    }
    window.applyJornadaLabelsToDOM();
    return _jornadasMemoryCache;
};

window.saveJornadasConfig = async function (newConfig) {
    const clean = _sanitizeJornadasConfig(newConfig);
    _jornadasMemoryCache = clean;
    const serialized = JSON.stringify(clean);
    localStorage.setItem(JORNADAS_STORAGE_KEY, serialized);

    try {
        const { data: updated, error: updErr } = await _supabase
            .from('settings')
            .update({ reset_tokens: serialized })
            .eq('id', 'jornadas_config')
            .select();

        if (updErr) throw updErr;

        if (!updated || updated.length === 0) {
            const { error: insErr } = await _supabase
                .from('settings')
                .insert({ id: 'jornadas_config', reset_tokens: serialized });
            if (insErr) throw insErr;
        }
    } catch (e) {
        console.warn('[Jornadas] Aviso ao sincronizar no Supabase (mantido localmente):', e);
    }

    window.applyJornadaLabelsToDOM();
    return clean;
};

// ─────────────────────────────────────────────────────────────────────────────
// MOTOR CANÔNICO DE CÁLCULO CLT E RECÁLCULO AUTOMÁTICO DE REGISTROS
// Garante que Dashboard, Relatórios, Gráficos, PDF e Excel sempre reflitam
// imediatamente a jornada selecionada e sua carga horária atual.
// ─────────────────────────────────────────────────────────────────────────────

function _cltTimeToMinutes(timeStr) {
    if (!timeStr || typeof timeStr !== 'string' || !timeStr.includes(':')) return 0;
    const [hours, minutes] = timeStr.split(':').map(Number);
    if (isNaN(hours) || isNaN(minutes)) return 0;
    return (hours * 60) + minutes;
}

function _cltMinutesToTime(totalMinutes) {
    const val = Math.round(Number(totalMinutes) || 0);
    const hours = Math.floor(Math.abs(val) / 60);
    const mins  = Math.abs(val) % 60;
    const sign  = val < 0 ? '-' : '';
    return `${sign}${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function _cltExtractPauses(data, includePartial = false) {
    const out = [];
    if (data && Array.isArray(data.pausas) && data.pausas.length > 0) {
        data.pausas.forEach(item => {
            if (!item) return;
            const p = item.pausa ? String(item.pausa).trim() : '';
            const r = item.retorno ? String(item.retorno).trim() : '';
            if (includePartial ? (p || r) : (p && r)) {
                out.push({ pausa: p || null, retorno: r || null });
            }
        });
    } else if (data && (data.pausa || data.retorno)) {
        const p = data.pausa ? String(data.pausa).trim() : '';
        const r = data.retorno ? String(data.retorno).trim() : '';
        if (includePartial ? (p || r) : (p && r)) {
            out.push({ pausa: p || null, retorno: r || null });
        }
    }
    return out;
}

function _cltBuildWorkSegments(entrada, saida, pausesList) {
    if (!entrada || !saida) return [];
    const minEntrada = _cltTimeToMinutes(entrada);
    const minSaidaRaw = _cltTimeToMinutes(saida);

    const validPauses = [];
    let cursor = minEntrada;

    (pausesList || []).forEach(({ pausa, retorno }) => {
        if (!pausa || !retorno) return;
        let minP = _cltTimeToMinutes(pausa);
        while (minP < cursor) minP += 1440;
        let minR = _cltTimeToMinutes(retorno);
        while (minR < minP) minR += 1440;
        if (minR > minP) {
            validPauses.push([minP, minR]);
            cursor = minR;
        }
    });

    let minSaida = minSaidaRaw;
    while (minSaida <= cursor) minSaida += 1440;

    const segments = [];
    let segCursor = minEntrada;
    validPauses.forEach(([pStart, pEnd]) => {
        if (pStart > segCursor) segments.push([segCursor, pStart]);
        if (pEnd > segCursor) segCursor = pEnd;
    });
    if (minSaida > segCursor) segments.push([segCursor, minSaida]);
    return segments;
}

function _cltCalcNocturnalFromSegments(segments) {
    if (!segments || segments.length === 0) return 0;
    const nightWindows = [
        [0, 300],
        [1320, 1740],
        [2760, 3180],
        [4200, 4620]
    ];
    let nocturnal = 0;
    segments.forEach(([segStart, segEnd]) => {
        nightWindows.forEach(([nStart, nEnd]) => {
            const overlapStart = Math.max(segStart, nStart);
            const overlapEnd   = Math.min(segEnd,   nEnd);
            if (overlapEnd > overlapStart) nocturnal += overlapEnd - overlapStart;
        });
    });
    return nocturnal;
}

function _cltZeroCalc(emAndamento = false) {
    return {
        workedMinutes: 0,
        normalMinutes: 0,
        extra50: 0,
        extra100: 0,
        minutosNoturnos: 0,
        horasTrab:     '00:00',
        horasExtra50:  '00:00',
        horasExtra100: '00:00',
        horasNoturnas: '00:00',
        emAndamento:   !!emAndamento
    };
}

/**
 * Formata todas as pausas de um registro para exibição compacta
 * nas colunas "Pausa" e "Retorno" de Relatórios, PDF e Excel.
 * Ex.: { pausaText: "10:00 / 12:00", retornoText: "10:15 / 13:00", count: 2 }
 */
window.formatRecordPausesDisplay = function (record, emptyFallback = '--:--') {
    const list = _cltExtractPauses(record, true);
    if (list.length === 0) {
        return { pausaText: emptyFallback, retornoText: emptyFallback, count: 0 };
    }
    const pausaText   = list.map(p => p.pausa   || emptyFallback).join(' / ');
    const retornoText = list.map(p => p.retorno || emptyFallback).join(' / ');
    return { pausaText, retornoText, count: list.length };
};

window.calculateRecordCLT = function (data, overrideJornada) {
    if (!data || !data.entrada || !data.saida) {
        return _cltZeroCalc(true);
    }

    const jornadaKey = overrideJornada || data.jornada || '8h';
    const pausesList = _cltExtractPauses(data, false);
    const segments   = _cltBuildWorkSegments(data.entrada, data.saida, pausesList);

    let workedMinutes = segments.reduce((acc, [s, e]) => acc + (e - s), 0);
    if (workedMinutes < 0) workedMinutes = 0;

    const targetMinutes = (typeof window.getJornadaTargetMinutes === 'function')
        ? window.getJornadaTargetMinutes(jornadaKey)
        : 0;

    let normalMinutes = 0;
    let extra50  = 0;
    let extra100 = 0;

    if (jornadaKey === 'extra') {
        if (String(data.tipoExtra) === '100') extra100 = workedMinutes;
        else extra50 = workedMinutes;
    } else {
        const overTime = workedMinutes - targetMinutes;
        if (overTime > 10) {
            normalMinutes = targetMinutes;
            if (String(data.tipoExtra) === '100') extra100 = overTime;
            else extra50 = overTime;
        } else {
            normalMinutes = workedMinutes;
        }
    }

    const minutosNoturnos = _cltCalcNocturnalFromSegments(segments);

    return {
        workedMinutes,
        normalMinutes,
        extra50,
        extra100,
        minutosNoturnos,
        horasTrab:     _cltMinutesToTime(workedMinutes),
        horasExtra50:  _cltMinutesToTime(extra50),
        horasExtra100: _cltMinutesToTime(extra100),
        horasNoturnas: _cltMinutesToTime(minutosNoturnos),
        emAndamento:   false
    };
};

window.getEffectiveRecordJornada = function (record, user) {
    if (!record) return (user && user.hourType) ? user.hourType : '8h';
    if (record.jornada === 'extra') return 'extra';
    return record.jornada || (user && user.hourType) || '8h';
};

window.getEffectiveRecordCalc = function (record, user) {
    if (!record) return _cltZeroCalc(false);
    if (record.entrada && record.saida) {
        const effJornada = window.getEffectiveRecordJornada(record, user);
        return window.calculateRecordCLT(record, effJornada);
    }
    return _cltZeroCalc(true);
};

/**
 * Recalcula no Supabase todos os registros não-"extra" de um usuário
 * quando sua jornada de trabalho é alterada no Perfil ou em Funcionários.
 */
window.recalculateRecordsForUser = async function (userId, newJornadaKey) {
    if (!userId || !newJornadaKey) return { updated: 0, total: 0 };
    try {
        const recs = await db.timeRecords.where('userId').equals(String(userId)).toArray();
        let updated = 0;
        for (const r of recs) {
            if (r.jornada === 'extra') continue; // preserva dias exclusivos de hora extra
            const nextCalc = window.calculateRecordCLT(r, newJornadaKey);
            const changed = (r.jornada !== newJornadaKey) || JSON.stringify(r.calc) !== JSON.stringify(nextCalc);
            if (changed) {
                try {
                    await db.timeRecords.put({ ...r, jornada: newJornadaKey, calc: nextCalc });
                    updated++;
                } catch (err) {
                    console.warn('[Jornadas] Falha ao recalcular registro do usuário:', r.id, err);
                }
            }
        }
        return { updated, total: recs.length };
    } catch (e) {
        console.warn('[Jornadas] Erro ao buscar registros para recálculo do usuário:', e);
        return { updated: 0, total: 0 };
    }
};

/**
 * Recalcula no Supabase o campo `calc` de todos os registros existentes
 * quando o Admin altera os valores de horas/minutos no Painel Admin.
 */
window.recalculateAllStoredRecords = async function () {
    try {
        const all = await db.timeRecords.toArray();
        let updated = 0;
        for (const r of all) {
            if (!r.entrada || !r.saida) continue;
            const nextCalc = window.calculateRecordCLT(r, r.jornada || '8h');
            if (JSON.stringify(r.calc) !== JSON.stringify(nextCalc)) {
                try {
                    await db.timeRecords.put({ ...r, calc: nextCalc });
                    updated++;
                } catch (err) {
                    console.warn('[Jornadas] Falha ao recalcular registro:', r.id, err);
                }
            }
        }
        return { updated, total: all.length };
    } catch (e) {
        console.warn('[Jornadas] Erro ao recalcular todos os registros:', e);
        return { updated: 0, total: 0 };
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// GERENCIADOR DE PERMISSÕES DE MENUS POR USUÁRIO (SUPABASE + CACHE LOCAL)
// - Padrão para usuários comuns (novos e existentes sem regra salva):
//   LIBERADOS: Dashboard, Registrar Ponto, Meus Relatórios, Configurações, Perfil
//   BLOQUEADOS: IMC, Calculadora de Horas, FC Finanças, Funcionários
// - Painel Admin (admin.html) permanece SEMPRE exclusivo de administradores.
// - Administradores (role === 'admin') têm acesso irrestrito a todos os menus.
// ─────────────────────────────────────────────────────────────────────────────

const MENU_PERMISSIONS_STORAGE_KEY = 'ponto_menu_permissions_v1';
const MENU_PERMISSIONS_DB_ID = 'menu_permissions';

window.MENU_PERMISSIONS_DEFS = [
    { key: 'dashboard',         href: 'index.html',             label: 'Dashboard',             desc: 'Visão geral e gráficos',             icon: 'fa-chart-pie',   color: '#3b82f6', group: 'default',    defaultEnabled: true  },
    { key: 'registrar_ponto',   href: 'registrar_ponto.html',   label: 'Registrar Ponto',       desc: 'Batidas diárias e pausas',           icon: 'fa-fingerprint', color: '#ec4899', group: 'default',    defaultEnabled: true  },
    { key: 'relatorios',        href: 'relatorios.html',        label: 'Meus Relatórios',       desc: 'Espelho, PDF e Excel',               icon: 'fa-file-invoice',color: '#10b981', group: 'default',    defaultEnabled: true  },
    { key: 'configuracoes',     href: 'configuracoes.html',     label: 'Configurações',         desc: 'Tema, logo e cálculos CLT',          icon: 'fa-gear',        color: '#64748b', group: 'default',    defaultEnabled: true  },
    { key: 'perfil',            href: 'perfil.html',            label: 'Perfil',                desc: 'Dados pessoais e senha',             icon: 'fa-user-pen',    color: '#0ea5e9', group: 'default',    defaultEnabled: true  },
    { key: 'imc',               href: 'imc.html',               label: 'IMC',                   desc: 'Acompanhamento de saúde',            icon: 'fa-weight-scale',color: '#f59e0b', group: 'restricted', defaultEnabled: false },
    { key: 'calculadora_horas', href: 'calculadora_horas.html', label: 'Calculadora de Horas',  desc: 'Simulador CLT, extras e noturno',    icon: 'fa-calculator',  color: '#6366f1', group: 'restricted', defaultEnabled: false },
    { key: 'fc_financas',       href: 'appFinances.html',       label: 'FC Finanças',           desc: 'Gestão financeira e IA',             icon: 'fa-chart-line',  color: '#14b8a6', group: 'restricted', defaultEnabled: false },
    { key: 'funcionarios',      href: 'funcionarios.html',      label: 'Funcionários',          desc: 'Cadastro e gestão da equipe',        icon: 'fa-users',       color: '#8b5cf6', group: 'restricted', defaultEnabled: false }
];

// Controle granular de cards exclusivamente para o menu Configurações
window.CONFIG_CARDS_DEFS = [
    { key: 'name',  panelId: 'config-name-panel',  label: 'Nome do Sistema',             desc: 'Renomear título da marca e sistema', icon: 'fa-signature',     color: '#6366f1', defaultEnabled: false },
    { key: 'photo', panelId: 'config-photo-panel', label: 'Foto de Perfil',              desc: 'Upload e remoção de avatar pessoal', icon: 'fa-camera',        color: '#ec4899', defaultEnabled: true  },
    { key: 'theme', panelId: 'config-theme-panel', label: 'Tema e Cores',                desc: 'Temas claro/escuro e cor principal', icon: 'fa-palette',       color: '#0ea5e9', defaultEnabled: true  },
    { key: 'clt',   panelId: 'config-clt-panel',   label: 'Cálculos Trabalhistas (CLT)', desc: 'INSS, IRRF, Noturno, FGTS, 13º...',  icon: 'fa-scale-balanced',color: '#10b981', defaultEnabled: false }
];

let _menuPermissionsCache = null;

window.getDefaultConfigCardsPermissions = function () {
    const map = {};
    window.CONFIG_CARDS_DEFS.forEach(def => {
        map[def.key] = !!def.defaultEnabled;
    });
    return map;
};

function _sanitizeSingleUserConfigCards(raw) {
    const defaults = window.getDefaultConfigCardsPermissions();
    if (!raw || typeof raw !== 'object') return defaults;
    const clean = {};
    window.CONFIG_CARDS_DEFS.forEach(def => {
        clean[def.key] = typeof raw[def.key] === 'boolean' ? raw[def.key] : !!def.defaultEnabled;
    });
    return clean;
}

window.getDefaultMenuPermissions = function () {
    const map = {};
    window.MENU_PERMISSIONS_DEFS.forEach(def => {
        map[def.key] = !!def.defaultEnabled;
    });
    return map;
};

function _sanitizeSingleUserMenuPerms(raw) {
    const defaults = window.getDefaultMenuPermissions();
    if (!raw || typeof raw !== 'object') {
        return { ...defaults, configCards: window.getDefaultConfigCardsPermissions() };
    }
    const clean = {};
    window.MENU_PERMISSIONS_DEFS.forEach(def => {
        clean[def.key] = typeof raw[def.key] === 'boolean' ? raw[def.key] : !!def.defaultEnabled;
    });
    clean.configCards = _sanitizeSingleUserConfigCards(raw.configCards);
    return clean;
}

function _sanitizeAllMenuPermissions(rawAll) {
    const cleanAll = {};
    if (!rawAll || typeof rawAll !== 'object') return cleanAll;
    Object.keys(rawAll).forEach(uid => {
        if (uid && rawAll[uid] && typeof rawAll[uid] === 'object') {
            cleanAll[String(uid)] = _sanitizeSingleUserMenuPerms(rawAll[uid]);
        }
    });
    return cleanAll;
}

window.getMenuPermissionsMapSync = function () {
    if (_menuPermissionsCache) return _menuPermissionsCache;
    try {
        const saved = localStorage.getItem(MENU_PERMISSIONS_STORAGE_KEY);
        if (saved) {
            _menuPermissionsCache = _sanitizeAllMenuPermissions(JSON.parse(saved));
            return _menuPermissionsCache;
        }
    } catch (e) {
        console.warn('[Permissões] Aviso ao ler cache local:', e);
    }
    _menuPermissionsCache = {};
    return _menuPermissionsCache;
};

window.loadMenuPermissions = async function () {
    try {
        const { data, error } = await _supabase
            .from('settings')
            .select('reset_tokens')
            .eq('id', MENU_PERMISSIONS_DB_ID)
            .maybeSingle();

        if (!error && data && data.reset_tokens) {
            const parsed = JSON.parse(data.reset_tokens);
            _menuPermissionsCache = _sanitizeAllMenuPermissions(parsed);
            localStorage.setItem(MENU_PERMISSIONS_STORAGE_KEY, JSON.stringify(_menuPermissionsCache));
        } else {
            window.getMenuPermissionsMapSync();
        }
    } catch (e) {
        console.warn('[Permissões] Usando cache local:', e);
        window.getMenuPermissionsMapSync();
    }
    return _menuPermissionsCache;
};

async function _persistMenuPermissionsMap(cleanAll) {
    _menuPermissionsCache = cleanAll;
    const serialized = JSON.stringify(cleanAll);
    try {
        localStorage.setItem(MENU_PERMISSIONS_STORAGE_KEY, serialized);
    } catch (_) {}

    let syncedRemote = false;
    try {
        const { data: updated, error: updErr } = await _supabase
            .from('settings')
            .update({ reset_tokens: serialized })
            .eq('id', MENU_PERMISSIONS_DB_ID)
            .select();

        if (updErr) throw updErr;

        if (!updated || updated.length === 0) {
            const { error: insErr } = await _supabase
                .from('settings')
                .insert({ id: MENU_PERMISSIONS_DB_ID, reset_tokens: serialized });
            if (insErr) throw insErr;
        }
        syncedRemote = true;
    } catch (e) {
        console.warn('[Permissões] Aviso ao sincronizar no Supabase (mantido localmente):', e);
    }
    return { map: cleanAll, syncedRemote };
}

window.getUserConfigCardsPermissions = function (userOrId) {
    const userObj = (userOrId && typeof userOrId === 'object') ? userOrId : (window.currentUser || null);
    const userId = (typeof userOrId === 'string' || typeof userOrId === 'number')
        ? String(userOrId)
        : (userObj && userObj.id ? String(userObj.id) : null);

    // Administradores têm sempre todos os cards de Configurações liberados
    if (userObj && typeof userOrId === 'object' && userObj.role === 'admin') {
        const all = {};
        window.CONFIG_CARDS_DEFS.forEach(def => { all[def.key] = true; });
        return all;
    }

    const map = window.getMenuPermissionsMapSync();
    if (userId && map[userId] && map[userId].configCards) {
        return _sanitizeSingleUserConfigCards(map[userId].configCards);
    }
    return window.getDefaultConfigCardsPermissions();
};

window.hasAnyAllowedConfigCard = function (userOrId) {
    const cards = window.getUserConfigCardsPermissions(userOrId);
    return window.CONFIG_CARDS_DEFS.some(def => !!cards[def.key]);
};

window.applyConfigCardsPermissionsToDOM = function () {
    if (typeof document === 'undefined') return;
    const u = window.currentUser || null;
    if (!u) return;

    const isAdmin = u.role === 'admin';
    const cardPerms = isAdmin ? null : window.getUserConfigCardsPermissions(u);
    let visibleCount = 0;

    window.CONFIG_CARDS_DEFS.forEach(def => {
        const el = document.getElementById(def.panelId);
        if (!el) return;
        const allowed = isAdmin ? true : !!cardPerms[def.key];
        el.style.display = allowed ? '' : 'none';
        if (allowed) visibleCount++;
    });

    // Também oculta botão global de salvar se nenhum card estiver visível
    const saveWrap = document.getElementById('btn-save-config')?.closest('.form-actions, .config-save-bar, .panel-footer');
    const existingNotice = document.getElementById('config-cards-restricted-notice');
    if (!isAdmin && visibleCount === 0 && document.getElementById('config-name-panel')) {
        if (saveWrap) saveWrap.style.display = 'none';
        if (!existingNotice) {
            const container = document.getElementById('config-name-panel').parentElement;
            if (container) {
                const notice = document.createElement('div');
                notice.id = 'config-cards-restricted-notice';
                notice.className = 'panel';
                notice.style.cssText = 'padding: 28px; text-align: center; border-radius: 16px; margin-top: 12px;';
                notice.innerHTML = '<i class="fa-solid fa-lock" style="font-size: 2rem; color: #f59e0b; margin-bottom: 10px; display: block;"></i><h3 style="margin: 0 0 6px;">Acesso Restrito</h3><p style="margin: 0; color: var(--text-muted);">Nenhum card de Configuração foi liberado para sua conta pelo administrador.</p>';
                container.insertBefore(notice, document.getElementById('config-name-panel'));
            }
        }
    } else {
        if (saveWrap) saveWrap.style.display = '';
        if (existingNotice) existingNotice.remove();
    }
};

window.getUserMenuPermissions = function (userOrId) {
    const userObj = (userOrId && typeof userOrId === 'object') ? userOrId : (window.currentUser || null);
    const userId = (typeof userOrId === 'string' || typeof userOrId === 'number')
        ? String(userOrId)
        : (userObj && userObj.id ? String(userObj.id) : null);

    // Administradores têm sempre todos os menus liberados
    if (userObj && typeof userOrId === 'object' && userObj.role === 'admin') {
        const all = {};
        window.MENU_PERMISSIONS_DEFS.forEach(def => { all[def.key] = true; });
        return all;
    }

    const map = window.getMenuPermissionsMapSync();
    if (userId && map[userId]) {
        const sanitized = _sanitizeSingleUserMenuPerms(map[userId]);
        delete sanitized.configCards; // mantém compatibilidade: retorno contém apenas chaves booleanas de menu
        return sanitized;
    }
    return window.getDefaultMenuPermissions();
};

window.canAccessMenu = function (menuKey, user) {
    const u = user || (typeof window !== 'undefined' ? window.currentUser : null);
    if (!u) return false;
    if (u.role === 'admin') return true;
    if (menuKey === 'admin') return false;
    const perms = window.getUserMenuPermissions(u);
    if (menuKey === 'configuracoes' && perms.configuracoes && !window.hasAnyAllowedConfigCard(u)) {
        return false;
    }
    return !!perms[menuKey];
};

window.getFirstAllowedMenuHref = function (user) {
    const u = user || (typeof window !== 'undefined' ? window.currentUser : null);
    if (!u) return 'login.html';
    if (u.role === 'admin') return 'index.html';
    const perms = window.getUserMenuPermissions(u);
    const found = window.MENU_PERMISSIONS_DEFS.find(def => !!perms[def.key]);
    return found ? found.href : 'perfil.html';
};

window.saveUserMenuPermissions = async function (userId, permsMap) {
    if (!userId) throw new Error('Usuário inválido.');
    const currentAll = { ...window.getMenuPermissionsMapSync() };
    currentAll[String(userId)] = _sanitizeSingleUserMenuPerms(permsMap);
    return _persistMenuPermissionsMap(currentAll);
};

window.saveBulkMenuPermissions = async function (userIds, permsMap) {
    if (!Array.isArray(userIds) || userIds.length === 0) return { map: window.getMenuPermissionsMapSync(), syncedRemote: false };
    const cleanPerms = _sanitizeSingleUserMenuPerms(permsMap);
    const currentAll = { ...window.getMenuPermissionsMapSync() };
    userIds.forEach(uid => {
        if (uid) currentAll[String(uid)] = { ...cleanPerms };
    });
    return _persistMenuPermissionsMap(currentAll);
};

window.applyMenuPermissionsToDOM = function () {
    if (typeof document === 'undefined') return;
    const u = window.currentUser || null;
    if (!u) return;

    const defsByHref = {};
    window.MENU_PERMISSIONS_DEFS.forEach(def => {
        defsByHref[def.href.toLowerCase()] = def;
    });

    document.querySelectorAll('.sidebar-nav a.nav-item').forEach(link => {
        const href = (link.getAttribute('href') || '').trim().toLowerCase();
        if (!href || href === '#') return;

        if (href === 'admin.html') {
            link.style.display = (u.role === 'admin') ? 'flex' : 'none';
            return;
        }

        const def = defsByHref[href];
        if (!def) return;

        link.style.display = window.canAccessMenu(def.key, u) ? 'flex' : 'none';
    });
};

window.enforceCurrentPageMenuPermission = function () {
    if (typeof window === 'undefined' || !window.currentUser) return true;
    if (window.currentUser.role === 'admin') return true;

    const path = (window.location.pathname || '').toLowerCase();
    if (path.endsWith('login.html') || path.endsWith('reset-senha.html') || path.endsWith('admin.html')) {
        return true;
    }

    const matched = window.MENU_PERMISSIONS_DEFS.find(def =>
        path.endsWith(def.href.toLowerCase()) || (path === '/' && def.href === 'index.html')
    );

    if (matched && !window.canAccessMenu(matched.key, window.currentUser)) {
        const fallbackHref = window.getFirstAllowedMenuHref(window.currentUser);
        if (typeof window.showToast === 'function') {
            window.showToast(`Acesso ao menu "${matched.label}" não liberado pelo administrador.`, 'error');
        }
        if (!path.endsWith(fallbackHref.toLowerCase())) {
            setTimeout(() => { window.location.href = fallbackHref; }, 600);
        }
        return false;
    }
    return true;
};

// ─────────────────────────────────────────────
// SISTEMA GLOBAL DE FOTOS / AVATARES DE USUÁRIOS
// Compatível com todos os formatos de imagem + Supabase Storage (system-assets/avatars/)
// ─────────────────────────────────────────────
const AVATAR_IMAGE_EXTENSIONS = [
    'png', 'jpg', 'jpeg', 'jfif', 'pjpeg', 'pjp', 'webp', 'gif', 'bmp',
    'svg', 'avif', 'heic', 'heif', 'tif', 'tiff', 'ico', 'raw', 'dng',
    'cr2', 'nef', 'orf', 'sr2', 'arw'
];
const AVATAR_MAX_BYTES = 8 * 1024 * 1024; // 8 MB

function _escapeHtmlAttr(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

window.getUserInitials = function (name) {
    const clean = String(name || '').trim();
    if (!clean) return '?';
    return clean.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
};

window.isValidImageFile = function (file) {
    if (!file) return false;
    if (file.type && String(file.type).toLowerCase().startsWith('image/')) return true;
    const ext = String(file.name || '').split('.').pop().toLowerCase();
    return AVATAR_IMAGE_EXTENSIONS.includes(ext);
};

window.getAvatarInnerHTML = function (user, fallbackMode = 'initials') {
    const initials = window.getUserInitials(user && user.name);
    const fallbackHtml = fallbackMode === 'icon'
        ? '<i class="fa-solid fa-user"></i>'
        : _escapeHtmlAttr(initials);
    const url = user && user.avatarUrl ? String(user.avatarUrl).trim() : '';
    if (!url) return fallbackHtml;

    const safeUrl = _escapeHtmlAttr(url);
    const safeAlt = _escapeHtmlAttr(`Foto de ${(user && user.name) || 'usuário'}`);
    return `<img src="${safeUrl}" alt="${safeAlt}" class="user-avatar-img" loading="lazy" data-avatar-fallback="${_escapeHtmlAttr(initials)}" data-avatar-mode="${_escapeHtmlAttr(fallbackMode)}">`;
};

window.applyAvatarToElement = function (el, user, fallbackMode = 'initials') {
    if (!el) return;
    el.innerHTML = window.getAvatarInnerHTML(user, fallbackMode);
    if (user && user.avatarUrl) {
        el.style.overflow = 'hidden';
        el.classList.add('has-photo');
    } else {
        el.classList.remove('has-photo');
    }
};

// Sincroniza a foto do último usuário logado para exibição na tela de login
window.syncLastUserAvatar = function (user) {
    try {
        if (user && user.avatarUrl && String(user.avatarUrl).trim() !== '') {
            localStorage.setItem('last_user_avatar_url', String(user.avatarUrl).trim());
        } else if (user) {
            localStorage.removeItem('last_user_avatar_url');
        }
    } catch (_) {}
};

// Aplica a foto do perfil do usuário logado/último logado na tela de login (sem depender de settings.logo_url)
window.applyLoginLogoAvatar = function (user) {
    if (typeof document === 'undefined') return;
    const loginLogoImg = document.getElementById('login-logo');
    const defaultIcon = document.querySelector('.login-default-icon');
    if (!loginLogoImg) return;

    let avatarUrl = '';
    if (user && user.avatarUrl && String(user.avatarUrl).trim() !== '') {
        avatarUrl = String(user.avatarUrl).trim();
    } else {
        try { avatarUrl = localStorage.getItem('last_user_avatar_url') || ''; } catch (_) {}
    }

    if (avatarUrl) {
        loginLogoImg.src = avatarUrl;
        loginLogoImg.style.display = 'block';
        if (defaultIcon) defaultIcon.style.display = 'none';
    } else {
        loginLogoImg.src = '';
        loginLogoImg.style.display = 'none';
        if (defaultIcon) defaultIcon.style.display = 'block';
    }
};

// Listener global (fase de captura) para fallback automático caso alguma foto falhe ao carregar/decodificar
if (typeof document !== 'undefined' && !window.__avatarErrorListenerBound) {
    window.__avatarErrorListenerBound = true;
    document.addEventListener('error', function (ev) {
        const target = ev.target;
        if (!target || target.tagName !== 'IMG') return;
        if (target.id === 'login-logo') {
            target.style.display = 'none';
            const defaultIcon = document.querySelector('.login-default-icon');
            if (defaultIcon) defaultIcon.style.display = 'block';
            return;
        }
        if (!target.classList.contains('user-avatar-img')) return;
        const parent = target.parentElement;
        if (!parent) return;
        const mode = target.getAttribute('data-avatar-mode') || 'initials';
        const initials = target.getAttribute('data-avatar-fallback') || '?';
        parent.classList.remove('has-photo');
        parent.innerHTML = mode === 'icon'
            ? '<i class="fa-solid fa-user"></i>'
            : _escapeHtmlAttr(initials);
    }, true);
}

function _inferImageMime(file) {
    if (file.type && String(file.type).startsWith('image/')) return file.type;
    const ext = String(file.name || '').split('.').pop().toLowerCase();
    const map = {
        jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg',
        png: 'image/png', webp: 'image/webp', gif: 'image/gif',
        bmp: 'image/bmp', svg: 'image/svg+xml', avif: 'image/avif',
        heic: 'image/heic', heif: 'image/heif', tif: 'image/tiff',
        tiff: 'image/tiff', ico: 'image/x-icon'
    };
    return map[ext] || 'application/octet-stream';
}

function _readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error || new Error('Falha ao ler imagem'));
        reader.readAsDataURL(file);
    });
}

window.uploadUserAvatar = async function (userId, file) {
    if (!userId) throw new Error('ID de usuário inválido para envio da foto.');
    if (!window.isValidImageFile(file)) {
        throw new Error('Selecione um arquivo de imagem válido (PNG, JPG, WEBP, GIF, SVG, AVIF, HEIC, BMP, TIFF, etc.).');
    }
    if (file.size > AVATAR_MAX_BYTES) {
        throw new Error('A imagem deve ter no máximo 8 MB.');
    }

    const rawExt = (String(file.name || '').includes('.') ? file.name.split('.').pop() : '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const ext = rawExt || (file.type && file.type.split('/')[1] ? file.type.split('/')[1].replace(/[^a-z0-9]/g, '') : 'png') || 'png';
    const filePath = `avatars/${userId}_${Date.now()}.${ext}`;
    const mimeType = _inferImageMime(file);

    try {
        // Remove fotos antigas deste usuário no bucket system-assets/avatars
        try {
            const { data: existingFiles } = await _supabase.storage
                .from('system-assets')
                .list('avatars', { search: String(userId) });
            if (Array.isArray(existingFiles) && existingFiles.length > 0) {
                const toRemove = existingFiles
                    .filter(f => f && f.name && f.name.startsWith(`${userId}`))
                    .map(f => `avatars/${f.name}`);
                if (toRemove.length > 0) {
                    await _supabase.storage.from('system-assets').remove(toRemove).catch(() => {});
                }
            }
        } catch (_) {}

        let uploadRes = await _supabase.storage
            .from('system-assets')
            .upload(filePath, file, {
                cacheControl: '3600',
                upsert: true,
                contentType: mimeType
            });

        // Se o bucket restringir algum MIME raro (ex.: heic/tiff/svg), tenta novamente como octet-stream
        if (uploadRes.error && /mime|content[- ]type/i.test(uploadRes.error.message || '')) {
            uploadRes = await _supabase.storage
                .from('system-assets')
                .upload(filePath, file, {
                    cacheControl: '3600',
                    upsert: true,
                    contentType: 'application/octet-stream'
                });
        }

        if (uploadRes.error) throw uploadRes.error;

        const { data: urlData } = _supabase.storage
            .from('system-assets')
            .getPublicUrl(filePath);

        const publicUrl = `${urlData.publicUrl}?t=${Date.now()}`;
        await db.users.update(userId, { avatarUrl: publicUrl });
        if (typeof window.currentUser !== 'undefined' && window.currentUser && String(window.currentUser.id) === String(userId)) {
            window.currentUser.avatarUrl = publicUrl;
            window.syncLastUserAvatar(window.currentUser);
        }
        return { url: publicUrl, storage: 'supabase' };
    } catch (storageErr) {
        console.warn('[Avatar] Falha no Supabase Storage:', storageErr);
        // Fallback local seguro apenas para imagens até 1.5 MB (para não estourar cota do localStorage)
        if (file.size <= 1.5 * 1024 * 1024) {
            const dataUrl = await _readFileAsDataUrl(file);
            await db.users.update(userId, { avatarUrl: dataUrl });
            if (typeof window.currentUser !== 'undefined' && window.currentUser && String(window.currentUser.id) === String(userId)) {
                window.currentUser.avatarUrl = dataUrl;
                window.syncLastUserAvatar(window.currentUser);
            }
            return { url: dataUrl, storage: 'local', warning: storageErr.message || String(storageErr) };
        }
        throw storageErr;
    }
};

window.removeUserAvatar = async function (userId) {
    if (!userId) return;
    try {
        const { data: existingFiles } = await _supabase.storage
            .from('system-assets')
            .list('avatars', { search: String(userId) });
        if (Array.isArray(existingFiles) && existingFiles.length > 0) {
            const toRemove = existingFiles
                .filter(f => f && f.name && f.name.startsWith(`${userId}`))
                .map(f => `avatars/${f.name}`);
            if (toRemove.length > 0) {
                await _supabase.storage.from('system-assets').remove(toRemove).catch(() => {});
            }
        }
    } catch (_) {}
    await db.users.update(userId, { avatarUrl: null });
    if (typeof window.currentUser !== 'undefined' && window.currentUser && String(window.currentUser.id) === String(userId)) {
        window.currentUser.avatarUrl = null;
        window.syncLastUserAvatar(window.currentUser);
    }
};

// ─────────────────────────────────────────────
// SISTEMA GLOBAL DE DROPDOWNS EXECUTIVOS (.ponto-select)
// Substitui o menu nativo do navegador/OS por um modal organizado (Nome em cima + E-mail/detalhe abaixo)
// ─────────────────────────────────────────────
(function initGlobalPontoCustomSelects() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (window.__pontoCustomSelectsReady) return;
    window.__pontoCustomSelectsReady = true;

    const nativeValueDesc = typeof HTMLSelectElement !== 'undefined'
        ? Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')
        : null;
    const nativeIndexDesc = typeof HTMLSelectElement !== 'undefined'
        ? Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex')
        : null;

    let activeInstance = null;

    const CHEVRON_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';
    const CHECK_SVG   = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
    const SEARCH_SVG  = '<svg class="ponto-select-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>';
    const USERS_SVG   = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>';

    function parseOptionMeta(opt) {
        if (!opt) return { title: 'Selecione...', subtitle: '', badge: '', isUser: false, isAllUsers: false, avatarUrl: '', avatarColor: '' };
        const ds = opt.dataset || {};
        if (ds.title) {
            return {
                title: ds.title,
                subtitle: ds.subtitle || '',
                badge: ds.badge || '',
                isUser: ds.isUser === '1',
                isAllUsers: ds.isAllUsers === '1',
                avatarUrl: ds.avatarUrl || '',
                avatarColor: ds.avatarColor || '#0066cc'
            };
        }

        const raw = String(opt.textContent || '').replace(/\s+/g, ' ').trim();
        if (!raw) return { title: '—', subtitle: '', badge: '', isUser: false, isAllUsers: false, avatarUrl: '', avatarColor: '' };

        // Caso 1: "Todos (Visão Global)" ou "Todos"
        if (/^todos\b/i.test(raw) && opt.value === 'all') {
            const m = raw.match(/^(.+?)\s*\((.+)\)$/);
            return {
                title: m ? 'Todos os Funcionários' : 'Todos os Funcionários',
                subtitle: m ? m[2] : 'Visão global consolidada',
                badge: '',
                isUser: false,
                isAllUsers: true,
                avatarUrl: '',
                avatarColor: ''
            };
        }

        // Caso 2: "Nome Sobrenome (email@dominio.com)" -> Nome em cima + E-mail abaixo
        const emailMatch = raw.match(/^(.+?)\s*\(([^()]+\@[^()]+)\)$/);
        if (emailMatch) {
            return {
                title: emailMatch[1].trim(),
                subtitle: emailMatch[2].trim(),
                badge: '',
                isUser: true,
                isAllUsers: false,
                avatarUrl: '',
                avatarColor: '#6366f1'
            };
        }

        // Caso 3: "Nome Sobrenome (Mat: 1234)"
        const matMatch = raw.match(/^(.+?)\s*\(Mat:\s*([^()]+)\)$/i);
        if (matMatch) {
            const matVal = matMatch[2].trim();
            return {
                title: matMatch[1].trim(),
                subtitle: matVal && matVal !== '-' && matVal !== 'undefined' ? `Matrícula ${matVal}` : 'Colaborador',
                badge: matVal && matVal !== '-' && matVal !== 'undefined' ? `#${matVal}` : '',
                isUser: true,
                isAllUsers: false,
                avatarUrl: '',
                avatarColor: '#0066cc'
            };
        }

        // Caso 4: "Escala 5×2 — 42h semanais (08:24/dia • Vig. 16/12/2026)"
        const parenMatch = raw.match(/^(.+?)\s*\(([^()]+)\)$/);
        if (parenMatch) {
            return {
                title: parenMatch[1].trim(),
                subtitle: parenMatch[2].trim(),
                badge: '',
                isUser: false,
                isAllUsers: false,
                avatarUrl: '',
                avatarColor: ''
            };
        }

        // Caso 5: "Jornada 08:24 — 16/12/2026"
        const dashDateMatch = raw.match(/^(.+?)\s+[—–-]\s+(\d{2}\/\d{2}\/\d{4}.*)$/);
        if (dashDateMatch) {
            return {
                title: dashDateMatch[1].trim(),
                subtitle: `Vigência: ${dashDateMatch[2].trim()}`,
                badge: '',
                isUser: false,
                isAllUsers: false,
                avatarUrl: '',
                avatarColor: ''
            };
        }

        return { title: raw, subtitle: '', badge: '', isUser: false, isAllUsers: false, avatarUrl: '', avatarColor: '' };
    }

    function buildAvatarBoxHtml(meta, clsName) {
        if (meta.isAllUsers) {
            return `<span class="${clsName} is-all">${USERS_SVG}</span>`;
        }
        if (!meta.isUser) return '';
        const color = _escapeHtmlAttr(meta.avatarColor || '#0066cc');
        const inner = window.getAvatarInnerHTML(
            { name: meta.title, avatarUrl: meta.avatarUrl || null },
            'initials'
        );
        return `<span class="${clsName}${meta.avatarUrl ? ' has-photo' : ''}" style="background:${color};">${inner}</span>`;
    }

    function closeActiveDropdown() {
        if (!activeInstance) return;
        const inst = activeInstance;
        activeInstance = null;
        inst.wrapper.classList.remove('is-open');
        inst.trigger.setAttribute('aria-expanded', 'false');
        if (inst.portal && inst.portal.parentNode) {
            inst.portal.parentNode.removeChild(inst.portal);
        }
        inst.portal = null;
        if (inst.backdrop && inst.backdrop.parentNode) {
            inst.backdrop.parentNode.removeChild(inst.backdrop);
        }
        inst.backdrop = null;
    }

    function positionPortal(triggerEl, portalEl) {
        if (!triggerEl || !portalEl) return;
        const rect = triggerEl.getBoundingClientRect();
        const vw = window.innerWidth || document.documentElement.clientWidth || 360;
        const vh = window.innerHeight || document.documentElement.clientHeight || 640;

        const minWidth = Math.min(Math.max(rect.width, 280), vw - 20);
        const maxWidth = Math.min(Math.max(rect.width, 360), vw - 20);
        portalEl.style.minWidth = `${Math.round(minWidth)}px`;
        portalEl.style.maxWidth = `${Math.round(maxWidth)}px`;
        portalEl.style.width    = `${Math.round(Math.max(rect.width, Math.min(340, vw - 20)))}px`;

        const portalWidth = portalEl.offsetWidth || minWidth;
        let left = rect.left;
        if (left + portalWidth > vw - 10) left = vw - portalWidth - 10;
        if (left < 10) left = 10;
        portalEl.style.left = `${Math.round(left)}px`;

        const spaceBelow = vh - rect.bottom - 12;
        const spaceAbove = rect.top - 12;
        const listEl = portalEl.querySelector('.ponto-select-list');

        if (spaceBelow >= 220 || spaceBelow >= spaceAbove) {
            portalEl.style.top    = `${Math.round(rect.bottom + 6)}px`;
            portalEl.style.bottom = 'auto';
            if (listEl) listEl.style.maxHeight = `${Math.max(150, Math.min(292, spaceBelow - 56))}px`;
        } else {
            portalEl.style.top    = 'auto';
            portalEl.style.bottom = `${Math.round(vh - rect.top + 6)}px`;
            if (listEl) listEl.style.maxHeight = `${Math.max(150, Math.min(292, spaceAbove - 56))}px`;
        }
    }

    function enhanceSelectElement(selectEl) {
        if (!selectEl || selectEl.__pontoSelectInstance) return;
        if (selectEl.multiple || (selectEl.size && selectEl.size > 1)) return;
        if (selectEl.dataset && selectEl.dataset.noCustomSelect === 'true') return;
        if (!selectEl.parentNode) return;

        selectEl.classList.add('ponto-native-select-hidden');
        selectEl.setAttribute('tabindex', '-1');

        const wrapper = document.createElement('div');
        wrapper.className = 'ponto-select';
        if (selectEl.id) wrapper.dataset.forSelect = selectEl.id;

        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'ponto-select-trigger';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');

        wrapper.appendChild(trigger);
        selectEl.insertAdjacentElement('afterend', wrapper);

        const inst = {
            select: selectEl,
            wrapper,
            trigger,
            portal: null,
            sync() {
                const isDisabled = !!selectEl.disabled;
                trigger.disabled = isDisabled;
                wrapper.classList.toggle('is-disabled', isDisabled);

                const hideStyle = selectEl.style && selectEl.style.display === 'none';
                wrapper.style.display = hideStyle ? 'none' : '';

                const selectedOpt = selectEl.options[selectEl.selectedIndex] || selectEl.options[0] || null;
                const meta = parseOptionMeta(selectedOpt);
                // Em #perms-user-select já existe o avatar circular ao lado esquerdo, evita duplicar avatar no botão fechado
                const showTriggerAvatar = (meta.isUser || meta.isAllUsers) && selectEl.id !== 'perms-user-select';
                const avatarHtml = showTriggerAvatar ? buildAvatarBoxHtml(meta, 'ponto-trigger-avatar') : '';
                const subHtml = meta.subtitle
                    ? `<span class="ponto-trigger-sub">${_escapeHtmlAttr(meta.subtitle)}</span>`
                    : '';

                trigger.innerHTML = `
                    ${avatarHtml}
                    <span class="ponto-trigger-text">
                        <span class="ponto-trigger-title">${_escapeHtmlAttr(meta.title)}</span>
                        ${subHtml}
                    </span>
                    <span class="ponto-select-chevron">${CHEVRON_SVG}</span>
                `;

                if (inst.portal) {
                    inst.renderPortalOptions(inst.searchInput ? inst.searchInput.value : '');
                }
            },
            renderPortalOptions(filterTerm = '') {
                if (!inst.listEl) return;
                const term = String(filterTerm || '').trim().toLowerCase();
                inst.listEl.innerHTML = '';
                let visibleCount = 0;

                const appendOptButton = (opt) => {
                    const meta = parseOptionMeta(opt);
                    if (term) {
                        const hay = `${meta.title} ${meta.subtitle} ${meta.badge}`.toLowerCase();
                        if (!hay.includes(term)) return;
                    }
                    visibleCount++;

                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'ponto-select-option' + (opt.selected ? ' is-selected' : '');
                    btn.setAttribute('role', 'option');
                    btn.setAttribute('aria-selected', opt.selected ? 'true' : 'false');
                    btn.disabled = !!opt.disabled;

                    const avatarHtml = (meta.isUser || meta.isAllUsers) ? buildAvatarBoxHtml(meta, 'ponto-opt-avatar') : '';
                    const subHtml = meta.subtitle
                        ? `<span class="ponto-opt-sub">${_escapeHtmlAttr(meta.subtitle)}</span>`
                        : '';
                    const badgeHtml = meta.badge
                        ? `<span class="ponto-opt-badge">${_escapeHtmlAttr(meta.badge)}</span>`
                        : '';

                    btn.innerHTML = `
                        ${avatarHtml}
                        <span class="ponto-opt-text">
                            <span class="ponto-opt-title">${_escapeHtmlAttr(meta.title)}</span>
                            ${subHtml}
                        </span>
                        ${badgeHtml}
                        <span class="ponto-opt-check">${CHECK_SVG}</span>
                    `;

                    btn.addEventListener('click', (ev) => {
                        ev.preventDefault();
                        ev.stopPropagation();
                        if (opt.disabled) return;
                        const prevVal = selectEl.value;
                        Array.from(selectEl.options || []).forEach(o => { o.selected = (o === opt); });
                        if (nativeValueDesc && nativeValueDesc.set) {
                            nativeValueDesc.set.call(selectEl, opt.value);
                        } else {
                            selectEl.value = opt.value;
                        }
                        inst.sync();
                        closeActiveDropdown();
                        trigger.focus();

                        if (prevVal !== opt.value || true) {
                            let changeEv;
                            try {
                                changeEv = new CustomEvent('change', { bubbles: true, detail: { userInitiated: true } });
                            } catch (_) {
                                changeEv = new Event('change', { bubbles: true });
                                changeEv.detail = { userInitiated: true };
                            }
                            selectEl.dispatchEvent(changeEv);
                        }
                    });

                    inst.listEl.appendChild(btn);
                };

                Array.from(selectEl.children).forEach(child => {
                    if (!child) return;
                    const tag = (child.tagName || '').toUpperCase();
                    if (tag === 'OPTGROUP') {
                        const groupOpts = Array.from(child.querySelectorAll('option'));
                        const matching = term
                            ? groupOpts.filter(o => {
                                const m = parseOptionMeta(o);
                                return `${m.title} ${m.subtitle} ${m.badge}`.toLowerCase().includes(term);
                            })
                            : groupOpts;
                        if (matching.length > 0) {
                            const lbl = document.createElement('div');
                            lbl.className = 'ponto-select-group-label';
                            lbl.textContent = child.label || 'Grupo';
                            inst.listEl.appendChild(lbl);
                            groupOpts.forEach(appendOptButton);
                        }
                    } else if (tag === 'OPTION') {
                        appendOptButton(child);
                    }
                });

                if (visibleCount === 0) {
                    const empty = document.createElement('div');
                    empty.className = 'ponto-select-empty';
                    empty.textContent = 'Nenhuma opção encontrada.';
                    inst.listEl.appendChild(empty);
                }
            },
            open() {
                if (selectEl.disabled) return;
                if (activeInstance === inst) {
                    closeActiveDropdown();
                    return;
                }
                closeActiveDropdown();

                const portal = document.createElement('div');
                portal.className = 'ponto-select-portal';
                portal.setAttribute('role', 'listbox');

                const totalOptions = selectEl.options ? selectEl.options.length : 0;
                inst.searchInput = null;
                if (totalOptions > 6) {
                    const searchWrap = document.createElement('div');
                    searchWrap.className = 'ponto-select-search-wrap';
                    searchWrap.innerHTML = `${SEARCH_SVG}<input type="text" class="ponto-select-search" placeholder="Pesquisar opção..." autocomplete="off">`;
                    inst.searchInput = searchWrap.querySelector('input');
                    inst.searchInput.addEventListener('input', () => {
                        inst.renderPortalOptions(inst.searchInput.value);
                    });
                    inst.searchInput.addEventListener('click', (e) => e.stopPropagation());
                    portal.appendChild(searchWrap);
                }

                const listEl = document.createElement('div');
                listEl.className = 'ponto-select-list';
                portal.appendChild(listEl);

                const backdrop = document.createElement('div');
                backdrop.className = 'ponto-select-backdrop';
                backdrop.setAttribute('aria-hidden', 'true');
                backdrop.addEventListener('click', (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    closeActiveDropdown();
                });

                inst.backdrop = backdrop;
                inst.portal = portal;
                inst.listEl = listEl;
                inst.renderPortalOptions('');

                document.body.appendChild(backdrop);
                document.body.appendChild(portal);
                positionPortal(trigger, portal);

                wrapper.classList.add('is-open');
                trigger.setAttribute('aria-expanded', 'true');
                activeInstance = inst;

                const selectedBtn = listEl.querySelector('.ponto-select-option.is-selected');
                if (selectedBtn && typeof selectedBtn.scrollIntoView === 'function') {
                    selectedBtn.scrollIntoView({ block: 'nearest' });
                }
                if (inst.searchInput && window.innerWidth > 640) {
                    setTimeout(() => { if (inst.searchInput) inst.searchInput.focus(); }, 20);
                }
            }
        };

        selectEl.__pontoSelectInstance = inst;

        // Intercepta select.value = ... e select.selectedIndex = ... programáticos
        if (nativeValueDesc && nativeValueDesc.get && nativeValueDesc.set) {
            try {
                Object.defineProperty(selectEl, 'value', {
                    configurable: true,
                    get() { return nativeValueDesc.get.call(this); },
                    set(v) {
                        nativeValueDesc.set.call(this, v);
                        inst.sync();
                    }
                });
            } catch (_) {}
        }
        if (nativeIndexDesc && nativeIndexDesc.get && nativeIndexDesc.set) {
            try {
                Object.defineProperty(selectEl, 'selectedIndex', {
                    configurable: true,
                    get() { return nativeIndexDesc.get.call(this); },
                    set(idx) {
                        nativeIndexDesc.set.call(this, idx);
                        inst.sync();
                    }
                });
            } catch (_) {}
        }

        selectEl.addEventListener('change', () => inst.sync());

        trigger.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            inst.open();
        });

        trigger.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowDown') {
                ev.preventDefault();
                inst.open();
            } else if (ev.key === 'Escape') {
                closeActiveDropdown();
            }
        });

        if (typeof MutationObserver !== 'undefined') {
            const mo = new MutationObserver(() => inst.sync());
            mo.observe(selectEl, {
                childList: true,
                subtree: true,
                attributes: true,
                characterData: true
            });
            inst.observer = mo;
        }

        inst.sync();
    }

    window.refreshPontoCustomSelects = function (root = document) {
        if (!root || typeof root.querySelectorAll !== 'function') return;
        root.querySelectorAll('select').forEach(sel => {
            if (sel.__pontoSelectInstance) sel.__pontoSelectInstance.sync();
            else enhanceSelectElement(sel);
        });
    };

    window.closePontoCustomSelect = closeActiveDropdown;

    document.addEventListener('click', (ev) => {
        if (!activeInstance) return;
        const t = ev.target;
        if (activeInstance.wrapper.contains(t)) return;
        if (activeInstance.portal && activeInstance.portal.contains(t)) return;
        closeActiveDropdown();
    });

    document.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape' && activeInstance) {
            const trig = activeInstance.trigger;
            closeActiveDropdown();
            if (trig) trig.focus();
        }
    });

    document.addEventListener('reset', () => {
        setTimeout(() => window.refreshPontoCustomSelects(document), 0);
    });

    window.addEventListener('resize', () => {
        if (activeInstance && activeInstance.portal) {
            positionPortal(activeInstance.trigger, activeInstance.portal);
        }
    });

    window.addEventListener('scroll', (ev) => {
        if (!activeInstance || !activeInstance.portal) return;
        if (ev.target && activeInstance.portal.contains && activeInstance.portal.contains(ev.target)) return;
        positionPortal(activeInstance.trigger, activeInstance.portal);
    }, true);

    const boot = () => {
        window.refreshPontoCustomSelects(document);
        if (typeof MutationObserver !== 'undefined' && document.body) {
            const bodyMo = new MutationObserver((mutations) => {
                for (const m of mutations) {
                    if (!m.addedNodes) continue;
                    m.addedNodes.forEach(node => {
                        if (!node || node.nodeType !== 1) return;
                        if (node.tagName === 'SELECT') enhanceSelectElement(node);
                        else if (node.querySelectorAll) {
                            node.querySelectorAll('select').forEach(enhanceSelectElement);
                        }
                    });
                }
            });
            bodyMo.observe(document.body, { childList: true, subtree: true });
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();

// ─────────────────────────────────────────────
// SISTEMA GLOBAL DE CALENDÁRIO (date) E RELÓGIO (time) TEMATIZADOS
// Substitui 100% os popups nativos dos navegadores em todo o sistema
// (herda todos os 24 temas, incluindo os 4 temas Vidro) sem quebrar lógica
// ─────────────────────────────────────────────
(function initGlobalPontoDateTimePickers() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (window.__pontoDateTimePickersReady) return;
    window.__pontoDateTimePickersReady = true;

    const CAL_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';
    const CLK_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><polyline points="12 7 12 12 15.5 14"></polyline></svg>';
    const PREV_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';
    const NEXT_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>';
    const CHEV_DOWN_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';

    const MONTHS_PT = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
    const MONTHS_SHORT_PT = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    const WEEKDAYS_PT = ['D','S','T','Q','Q','S','S'];

    const nativeValueDesc = (typeof HTMLInputElement !== 'undefined' && HTMLInputElement.prototype)
        ? Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')
        : null;
    const nativeValueAsDateDesc = (typeof HTMLInputElement !== 'undefined' && HTMLInputElement.prototype)
        ? Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'valueAsDate')
        : null;

    let activePicker = null;

    function pad2(n) { return String(n).padStart(2, '0'); }

    function formatDisplayValue(type, rawVal) {
        const v = String(rawVal || '').trim();
        if (!v) return '';
        if (type === 'date') {
            const m = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
            if (m) return `${m[3]}/${m[2]}/${m[1]}`;
            return v;
        }
        const m = v.match(/^(\d{2}):(\d{2})/);
        if (m) return `${m[1]}:${m[2]}`;
        return v;
    }

    function getNativeValue(input) {
        if (nativeValueDesc && typeof nativeValueDesc.get === 'function') {
            return nativeValueDesc.get.call(input);
        }
        return input.value;
    }

    function setNativeValue(input, nextVal) {
        if (nativeValueDesc && typeof nativeValueDesc.set === 'function') {
            nativeValueDesc.set.call(input, nextVal);
        } else {
            input.value = nextVal;
        }
        if (typeof input.__pontoSyncDisplay === 'function') {
            input.__pontoSyncDisplay();
        }
    }

    function getPickerRole(input) {
        const id = String(input.id || '');
        if (id === 'ponto-entrada') return 'entrada';
        if (id === 'ponto-pausa' || id.startsWith('flex-pausa-') || id.startsWith('simple-pausa-')) return 'pausa';
        if (id === 'ponto-retorno' || id.startsWith('flex-retorno-') || id.startsWith('simple-retorno-')) return 'retorno';
        if (id === 'ponto-saida') return 'saida';
        return '';
    }

    function closeActivePicker() {
        if (!activePicker) return;
        const p = activePicker;
        activePicker = null;
        if (p.displayEl) p.displayEl.classList.remove('is-picker-open');
        if (p.backdrop && p.backdrop.parentNode) p.backdrop.parentNode.removeChild(p.backdrop);
        if (p.modal && p.modal.parentNode) p.modal.parentNode.removeChild(p.modal);
    }

    function dispatchValueEvents(input, triggerBlur) {
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        if (triggerBlur) {
            input.dispatchEvent(new FocusEvent('blur', { bubbles: false }));
        }
    }

    function positionModal(anchorEl, modalEl) {
        const vw = window.innerWidth || document.documentElement.clientWidth || 360;
        const vh = window.innerHeight || document.documentElement.clientHeight || 640;
        const rect = anchorEl.getBoundingClientRect();
        const mw = modalEl.offsetWidth || 310;
        const mh = modalEl.offsetHeight || 360;

        if (vw <= 540) {
            modalEl.style.left = `${Math.max(12, Math.round((vw - mw) / 2))}px`;
            modalEl.style.top = `${Math.max(12, Math.round((vh - mh) / 2))}px`;
            return;
        }

        let left = rect.left;
        if (left + mw > vw - 12) left = vw - mw - 12;
        if (left < 12) left = 12;

        const spaceBelow = vh - rect.bottom - 12;
        const top = (spaceBelow >= mh || spaceBelow >= rect.top)
            ? Math.min(vh - mh - 12, rect.bottom + 8)
            : Math.max(12, rect.top - mh - 8);

        modalEl.style.left = `${Math.round(left)}px`;
        modalEl.style.top = `${Math.round(Math.max(12, top))}px`;
    }

    function openDatePicker(input, anchorEl, displayEl) {
        closeActivePicker();

        const today = new Date();
        const todayStr = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;
        const rawCur = String(getNativeValue(input) || '');
        const selectedStr = /^\d{4}-\d{2}-\d{2}$/.test(rawCur) ? rawCur : '';
        let viewYear = selectedStr ? parseInt(selectedStr.slice(0, 4), 10) : today.getFullYear();
        let viewMonth = selectedStr ? parseInt(selectedStr.slice(5, 7), 10) - 1 : today.getMonth();
        let mode = 'days'; // 'days' | 'ym'

        const backdrop = document.createElement('div');
        backdrop.className = 'ponto-picker-backdrop';
        backdrop.addEventListener('click', closeActivePicker);

        const modal = document.createElement('div');
        modal.className = 'ponto-picker-modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-label', 'Selecionar data');

        function commitDate(val) {
            setNativeValue(input, val);
            dispatchValueEvents(input, false);
            closeActivePicker();
        }

        function render() {
            if (mode === 'ym') {
                modal.innerHTML = `
                    <div class="ponto-picker-header">
                        <button type="button" class="ponto-picker-title-btn" data-act="toggle-ym" title="Voltar aos dias">
                            ${MONTHS_PT[viewMonth]} de ${viewYear} ${CHEV_DOWN_SVG}
                        </button>
                        <button type="button" class="ponto-picker-nav-btn" data-act="close" title="Fechar">&times;</button>
                    </div>
                    <div class="ponto-cal-ym-panel">
                        <div class="ponto-cal-year-row">
                            <button type="button" class="ponto-picker-nav-btn" data-act="prev-year" title="Ano anterior">${PREV_SVG}</button>
                            <span class="ponto-cal-year-label">${viewYear}</span>
                            <button type="button" class="ponto-picker-nav-btn" data-act="next-year" title="Próximo ano">${NEXT_SVG}</button>
                        </div>
                        <div class="ponto-cal-months-grid">
                            ${MONTHS_SHORT_PT.map((label, idx) =>
                                `<button type="button" class="ponto-cal-month-btn${idx === viewMonth ? ' is-selected' : ''}" data-month="${idx}">${label}</button>`
                            ).join('')}
                        </div>
                    </div>
                    <div class="ponto-picker-footer">
                        <button type="button" class="ponto-picker-foot-btn" data-act="clear">Limpar</button>
                        <button type="button" class="ponto-picker-foot-btn is-primary" data-act="today">Hoje</button>
                    </div>
                `;

                modal.querySelector('[data-act="toggle-ym"]').addEventListener('click', () => { mode = 'days'; render(); });
                modal.querySelector('[data-act="close"]').addEventListener('click', closeActivePicker);
                modal.querySelector('[data-act="prev-year"]').addEventListener('click', () => { viewYear--; render(); });
                modal.querySelector('[data-act="next-year"]').addEventListener('click', () => { viewYear++; render(); });
                modal.querySelector('[data-act="clear"]').addEventListener('click', () => commitDate(''));
                modal.querySelector('[data-act="today"]').addEventListener('click', () => commitDate(todayStr));
                modal.querySelectorAll('[data-month]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        viewMonth = Number(btn.getAttribute('data-month'));
                        mode = 'days';
                        render();
                    });
                });
                return;
            }

            const firstDay = new Date(viewYear, viewMonth, 1).getDay();
            const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
            const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

            const cells = [];
            for (let i = firstDay - 1; i >= 0; i--) {
                const d = prevMonthDays - i;
                const dt = new Date(viewYear, viewMonth - 1, d);
                const val = `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
                cells.push(`<button type="button" class="ponto-cal-day is-outside" data-date="${val}">${d}</button>`);
            }
            for (let d = 1; d <= daysInMonth; d++) {
                const val = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(d)}`;
                const cls = ['ponto-cal-day'];
                if (val === todayStr) cls.push('is-today');
                if (val === selectedStr) cls.push('is-selected');
                cells.push(`<button type="button" class="${cls.join(' ')}" data-date="${val}">${d}</button>`);
            }
            const totalCells = Math.ceil(cells.length / 7) * 7;
            for (let d = 1; cells.length < totalCells; d++) {
                const dt = new Date(viewYear, viewMonth + 1, d);
                const val = `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
                cells.push(`<button type="button" class="ponto-cal-day is-outside" data-date="${val}">${d}</button>`);
            }

            modal.innerHTML = `
                <div class="ponto-picker-header">
                    <button type="button" class="ponto-picker-title-btn" data-act="toggle-ym" title="Selecionar mês e ano">
                        ${MONTHS_PT[viewMonth]} de ${viewYear} ${CHEV_DOWN_SVG}
                    </button>
                    <div class="ponto-picker-nav">
                        <button type="button" class="ponto-picker-nav-btn" data-act="prev" title="Mês anterior">${PREV_SVG}</button>
                        <button type="button" class="ponto-picker-nav-btn" data-act="next" title="Próximo mês">${NEXT_SVG}</button>
                    </div>
                </div>
                <div class="ponto-cal-body">
                    <div class="ponto-cal-weekdays">${WEEKDAYS_PT.map(w => `<span>${w}</span>`).join('')}</div>
                    <div class="ponto-cal-grid">${cells.join('')}</div>
                </div>
                <div class="ponto-picker-footer">
                    <button type="button" class="ponto-picker-foot-btn" data-act="clear">Limpar</button>
                    <button type="button" class="ponto-picker-foot-btn is-primary" data-act="today">Hoje</button>
                </div>
            `;

            modal.querySelector('[data-act="toggle-ym"]').addEventListener('click', () => { mode = 'ym'; render(); });
            modal.querySelector('[data-act="prev"]').addEventListener('click', () => {
                viewMonth--;
                if (viewMonth < 0) { viewMonth = 11; viewYear--; }
                render();
            });
            modal.querySelector('[data-act="next"]').addEventListener('click', () => {
                viewMonth++;
                if (viewMonth > 11) { viewMonth = 0; viewYear++; }
                render();
            });
            modal.querySelector('[data-act="clear"]').addEventListener('click', () => commitDate(''));
            modal.querySelector('[data-act="today"]').addEventListener('click', () => commitDate(todayStr));
            modal.querySelectorAll('.ponto-cal-day').forEach(btn => {
                btn.addEventListener('click', () => commitDate(btn.getAttribute('data-date')));
            });
        }

        if (displayEl) displayEl.classList.add('is-picker-open');
        document.body.appendChild(backdrop);
        document.body.appendChild(modal);
        render();
        positionModal(anchorEl, modal);
        activePicker = { backdrop, modal, anchorEl, displayEl };
    }

    function openTimePicker(input, anchorEl, displayEl) {
        closeActivePicker();

        const now = new Date();
        let selH = now.getHours();
        let selM = now.getMinutes();
        const rawCur = String(getNativeValue(input) || '');
        if (/^\d{2}:\d{2}/.test(rawCur)) {
            const parts = rawCur.split(':');
            selH = parseInt(parts[0], 10);
            selM = parseInt(parts[1], 10);
        }

        const backdrop = document.createElement('div');
        backdrop.className = 'ponto-picker-backdrop';
        backdrop.addEventListener('click', closeActivePicker);

        const modal = document.createElement('div');
        modal.className = 'ponto-picker-modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-label', 'Selecionar horário');

        const hoursHtml = Array.from({ length: 24 }, (_, h) =>
            `<button type="button" class="ponto-time-item${h === selH ? ' is-selected' : ''}" data-h="${h}">${pad2(h)}</button>`
        ).join('');
        const minsHtml = Array.from({ length: 60 }, (_, m) =>
            `<button type="button" class="ponto-time-item${m === selM ? ' is-selected' : ''}" data-m="${m}">${pad2(m)}</button>`
        ).join('');

        modal.innerHTML = `
            <div class="ponto-picker-header">
                <span class="ponto-picker-title">Selecionar Horário</span>
                <button type="button" class="ponto-picker-nav-btn" data-act="close" title="Fechar">&times;</button>
            </div>
            <div class="ponto-time-display">
                <span id="ptp-h">${pad2(selH)}</span><span class="sep">:</span><span id="ptp-m">${pad2(selM)}</span>
            </div>
            <input type="text" id="ptp-manual" class="ponto-time-manual-input" inputmode="numeric" maxlength="5" placeholder="HH:MM" value="${pad2(selH)}:${pad2(selM)}" aria-label="Digitar horário">
            <div class="ponto-time-cols">
                <div class="ponto-time-col-wrap">
                    <span class="ponto-time-col-label">Hora</span>
                    <div class="ponto-time-col" id="ptp-col-h">${hoursHtml}</div>
                </div>
                <div class="ponto-time-col-wrap">
                    <span class="ponto-time-col-label">Minuto</span>
                    <div class="ponto-time-col" id="ptp-col-m">${minsHtml}</div>
                </div>
            </div>
            <div class="ponto-time-quick">
                <button type="button" class="ponto-picker-foot-btn" data-act="now">Agora</button>
                <button type="button" class="ponto-picker-foot-btn" data-act="plus15">+15 min</button>
            </div>
            <div class="ponto-picker-footer">
                <button type="button" class="ponto-picker-foot-btn" data-act="clear">Limpar</button>
                <button type="button" class="ponto-picker-foot-btn is-primary" data-act="ok">Confirmar</button>
            </div>
        `;

        const manualInput = modal.querySelector('#ptp-manual');

        const syncUI = (scrollToSel, skipManual) => {
            const hEl = modal.querySelector('#ptp-h');
            const mEl = modal.querySelector('#ptp-m');
            if (hEl) hEl.textContent = pad2(selH);
            if (mEl) mEl.textContent = pad2(selM);
            if (!skipManual && manualInput) {
                manualInput.value = `${pad2(selH)}:${pad2(selM)}`;
            }
            modal.querySelectorAll('[data-h]').forEach(b => b.classList.toggle('is-selected', Number(b.getAttribute('data-h')) === selH));
            modal.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('is-selected', Number(b.getAttribute('data-m')) === selM));
            if (scrollToSel) {
                const activeH = modal.querySelector('[data-h].is-selected');
                const activeM = modal.querySelector('[data-m].is-selected');
                if (activeH && activeH.scrollIntoView) activeH.scrollIntoView({ block: 'center' });
                if (activeM && activeM.scrollIntoView) activeM.scrollIntoView({ block: 'center' });
            }
        };

        const commitTime = (val, isConfirm) => {
            setNativeValue(input, val);
            dispatchValueEvents(input, isConfirm && input.id === 'ponto-saida');
            closeActivePicker();
        };

        if (manualInput) {
            manualInput.addEventListener('input', () => {
                const digits = manualInput.value.replace(/\D/g, '').slice(0, 4);
                const formatted = digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
                manualInput.value = formatted;
                if (digits.length === 4) {
                    const h = parseInt(digits.slice(0, 2), 10);
                    const m = parseInt(digits.slice(2, 4), 10);
                    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
                        selH = h;
                        selM = m;
                        syncUI(true, true);
                    }
                }
            });
            manualInput.addEventListener('keydown', (ev) => {
                if (ev.key === 'Enter') {
                    ev.preventDefault();
                    commitTime(`${pad2(selH)}:${pad2(selM)}`, true);
                }
            });
        }

        modal.querySelectorAll('[data-h]').forEach(b => {
            b.addEventListener('click', () => { selH = Number(b.getAttribute('data-h')); syncUI(false, false); });
        });
        modal.querySelectorAll('[data-m]').forEach(b => {
            b.addEventListener('click', () => { selM = Number(b.getAttribute('data-m')); syncUI(false, false); });
        });
        modal.querySelector('[data-act="now"]').addEventListener('click', () => {
            const n = new Date(); selH = n.getHours(); selM = n.getMinutes(); syncUI(true, false);
        });
        modal.querySelector('[data-act="plus15"]').addEventListener('click', () => {
            const tot = (selH * 60 + selM + 15) % 1440;
            selH = Math.floor(tot / 60); selM = tot % 60; syncUI(true, false);
        });
        modal.querySelector('[data-act="close"]').addEventListener('click', closeActivePicker);
        modal.querySelector('[data-act="clear"]').addEventListener('click', () => commitTime('', false));
        modal.querySelector('[data-act="ok"]').addEventListener('click', () => commitTime(`${pad2(selH)}:${pad2(selM)}`, true));

        if (displayEl) displayEl.classList.add('is-picker-open');
        document.body.appendChild(backdrop);
        document.body.appendChild(modal);
        positionModal(anchorEl, modal);
        syncUI(true, false);
        activePicker = { backdrop, modal, anchorEl, displayEl };
    }

    function enhanceDateOrTimeInput(input) {
        if (!input || input.__pontoPickerReady) return;
        const type = input.type;
        if (type !== 'date' && type !== 'time') return;
        if (!input.parentNode) return;
        input.__pontoPickerReady = true;

        const wrap = document.createElement('div');
        wrap.className = 'ponto-picker-wrap';
        input.parentNode.insertBefore(wrap, input);
        wrap.appendChild(input);

        // Oculta completamente o input nativo para impedir popups do navegador
        input.classList.add('ponto-picker-native');
        input.setAttribute('tabindex', '-1');
        input.setAttribute('aria-hidden', 'true');

        // Campo visual espelhado que mantém o exato layout do sistema
        const display = document.createElement('input');
        display.type = 'text';
        display.readOnly = true;
        display.autocomplete = 'off';
        display.placeholder = type === 'date' ? 'dd/mm/aaaa' : '--:--';
        display.setAttribute('aria-label', type === 'date' ? 'Selecionar data' : 'Selecionar horário');
        display.className = `${input.className.replace(/\bponto-picker-native\b/g, '').trim()} ponto-picker-display`.trim();
        const role = getPickerRole(input);
        if (role) display.setAttribute('data-picker-role', role);
        if (input.style && input.style.width) display.style.width = input.style.width;
        display.disabled = !!input.disabled;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ponto-picker-btn';
        btn.setAttribute('tabindex', '-1');
        btn.setAttribute('aria-label', type === 'date' ? 'Abrir calendário' : 'Abrir seletor de horário');
        btn.innerHTML = type === 'date' ? CAL_SVG : CLK_SVG;
        btn.disabled = !!input.disabled;

        wrap.appendChild(display);
        wrap.appendChild(btn);

        const syncDisplay = () => {
            display.value = formatDisplayValue(type, getNativeValue(input));
            display.disabled = !!input.disabled;
            btn.disabled = !!input.disabled;
        };
        input.__pontoSyncDisplay = syncDisplay;
        syncDisplay();

        // Intercepta qualquer atribuição direta `input.value = ...` feita por outros scripts
        if (nativeValueDesc && nativeValueDesc.get && nativeValueDesc.set) {
            try {
                Object.defineProperty(input, 'value', {
                    configurable: true,
                    enumerable: true,
                    get() { return nativeValueDesc.get.call(this); },
                    set(v) {
                        nativeValueDesc.set.call(this, v);
                        syncDisplay();
                    }
                });
            } catch (e) {
                // fallback caso o runtime não permita redefinir a propriedade
            }
        }

        // Intercepta também `input.valueAsDate = ...` em campos de data
        if (type === 'date' && nativeValueAsDateDesc && nativeValueAsDateDesc.get && nativeValueAsDateDesc.set) {
            try {
                Object.defineProperty(input, 'valueAsDate', {
                    configurable: true,
                    enumerable: true,
                    get() { return nativeValueAsDateDesc.get.call(this); },
                    set(v) {
                        nativeValueAsDateDesc.set.call(this, v);
                        syncDisplay();
                    }
                });
            } catch (e) {
                // fallback caso o runtime não permita redefinir a propriedade
            }
        }

        const open = (ev) => {
            if (ev) {
                ev.preventDefault();
                ev.stopPropagation();
            }
            if (input.disabled) return;
            if (type === 'date') openDatePicker(input, wrap, display);
            else openTimePicker(input, wrap, display);
        };

        // Sobrescreve showPicker() nativo
        try {
            input.showPicker = () => open();
        } catch (e) {}

        display.addEventListener('click', open);
        display.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') open(ev);
        });
        btn.addEventListener('click', open);

        // Mantém sincronizado em eventos externos (ex.: reset de formulário ou listeners)
        input.addEventListener('change', syncDisplay);
        input.addEventListener('input', syncDisplay);
        input.addEventListener('invalid', () => {
            if (display && display.focus) display.focus();
            open();
        });

        // Sincroniza estado disabled dinâmico
        if (typeof MutationObserver !== 'undefined') {
            new MutationObserver(() => {
                display.disabled = !!input.disabled;
                btn.disabled = !!input.disabled;
            }).observe(input, { attributes: true, attributeFilter: ['disabled'] });
        }
    }

    function scan(root = document) {
        if (!root || !root.querySelectorAll) return;
        root.querySelectorAll('input[type="date"], input[type="time"]').forEach(enhanceDateOrTimeInput);
    }

    document.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape' && activePicker) closeActivePicker();
    });

    window.addEventListener('resize', () => {
        if (activePicker) positionModal(activePicker.anchorEl, activePicker.modal);
    });

    const boot = () => {
        scan(document);
        if (typeof MutationObserver !== 'undefined' && document.body) {
            new MutationObserver((mutations) => {
                for (const m of mutations) {
                    if (!m.addedNodes) continue;
                    m.addedNodes.forEach(node => {
                        if (!node || node.nodeType !== 1) return;
                        if (node.tagName === 'INPUT' && (node.type === 'date' || node.type === 'time')) {
                            enhanceDateOrTimeInput(node);
                        } else if (node.querySelectorAll) {
                            scan(node);
                        }
                    });
                }
            }).observe(document.body, { childList: true, subtree: true });
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();




