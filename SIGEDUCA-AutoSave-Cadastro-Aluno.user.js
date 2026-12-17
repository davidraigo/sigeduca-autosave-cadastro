// ==UserScript==
// @name         SIGEDUCA - AutoSave Cadastro de Aluno
// @namespace    https://github.com/davidraigo/sigeduca-autosave-cadastro
// @version      1.0.5
// @description  Salva automaticamente os dados do cadastro de aluno no SIGEDUCA (Validação, Dados Pessoais e Dados Sociais) e permite restaurar com 1 clique após quedas do sistema.
// @author       @davidraigo
// @homepageURL  https://github.com/davidraigo/sigeduca-autosave-cadastro
// @supportURL   https://github.com/davidraigo/sigeduca-autosave-cadastro/issues
// @downloadURL  https://raw.githubusercontent.com/davidraigo/sigeduca-autosave-cadastro/main/SIGEDUCA-AutoSave-Cadastro-Aluno.user.js
// @updateURL    https://raw.githubusercontent.com/davidraigo/sigeduca-autosave-cadastro/main/SIGEDUCA-AutoSave-Cadastro-Aluno.user.js
// @license      MIT
// @match        https://sigeduca.seduc.mt.gov.br/ged/*
// @match        http://sigeduca.seduc.mt.gov.br/ged/*
// @match        https://*.sigeduca.seduc.mt.gov.br/ged/*
// @match        http://*.sigeduca.seduc.mt.gov.br/ged/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=gov.br
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @run-at       document-end
// ==/UserScript==

/*
 * Projeto: SIGEDUCA - AutoSave Cadastro de Aluno
 * Repositório: https://github.com/davidraigo/sigeduca-autosave-cadastro
 * Autor: @davidraigo
 * Licença: MIT
 *
 * Funcionalidades:
 * - Salvamento automático em tempo real nas telas de Validação, Dados Pessoais e Dados Sociais
 * - Armazenamento local gerenciado pelo Tampermonkey (GM_setValue/GM_getValue), sem pastas ou arquivos no disco
 * - Restauração em 3 fases compatível com AJAX do GeneXus + consolidação automática pós-AJAX
 * - Proteção contra sobrescrita por tela vazia e backup de emergência de 1 nível
 */

(function () {
    'use strict';

    // =========================================================================
    // 1. CONFIGURAÇÃO E RÓTULOS CONHECIDOS DO SIGEDUCA
    // =========================================================================
    const CONFIG = {
        version: 1,
        debounceMs: 400,
        ajaxWaitStartMs: 120,
        ajaxPollMs: 100,
        ajaxTimeoutMs: 2500,
        minBackupFields: 3,
        panelRootId: 'sgas-root',
        modalId: 'sgas-modal-backdrop',
        styleId: 'sgas-styles',
        ignoredFieldPattern: /^(GXState|__VIEWSTATE|__EVENT|sCallerURL|GX_FocusControl|hsh|gx_|MPW0010)/i,
        ignoredInputTypes: new Set(['hidden', 'submit', 'button', 'image', 'reset', 'file'])
    };

    const KNOWN_LABELS = {
        CTLGEDALUIDINEP: 'Nº INEP',
        CTLGERPESNOM: 'Nome do Aluno',
        CTLGERPESNOMSOC: 'Nome Social',
        CTLGERPESCPF: 'CPF do Aluno',
        CTLGERPESRG: 'RG do Aluno',
        CTLGERORGEMICOD: 'Órgão Expedidor',
        CTLGERPESUFEXP: 'UF Expedição RG',
        CTLGERPESDTAEXP: 'Data Expedição RG',
        CTLGERPESSEXO: 'Sexo',
        CTLGERPESDTANASC: 'Data de Nascimento',
        CTLGERPESNATDSC: 'Naturalidade',
        CTLGERPESNATUF: 'UF Naturalidade',
        CTLGERPESNOMMAE: 'Filiação 1 (Mãe)',
        CTLGERPESNOMPAI: 'Filiação 2 (Pai)',
        CTLGERPESNOMRESP: 'Responsável 1 - Nome',
        CTLGERPESRESPCPF: 'Responsável 1 - CPF',
        CTLGERPESTELRESDDDRESP: 'Resp. 1 - DDD Tel. Residencial',
        CTLGERPESTELRESRESP: 'Resp. 1 - Tel. Residencial',
        CTLGERPESTELCELDDDRESP: 'Resp. 1 - DDD Celular',
        CTLGERPESTELCELRESP: 'Resp. 1 - Celular',
        CTLGERPESTELCOMDDDRESP: 'Resp. 1 - DDD Tel. Comercial',
        CTLGERPESTELCOMRESP: 'Resp. 1 - Tel. Comercial',
        CTLGERPESTELCONDDDRESP: 'Resp. 1 - DDD Tel. Contato',
        CTLGERPESTELCONRESP: 'Resp. 1 - Tel. Contato',
        CTLGERPESEMAILRESP: 'Responsável 1 - E-mail',
        CTLGERPESNOMRESP2: 'Responsável 2 - Nome',
        CTLGERPESRESPCPF2: 'Responsável 2 - CPF',
        CTLGERPESTELRESDDDRESP2: 'Resp. 2 - DDD Tel. Residencial',
        CTLGERPESTELRESRESP2: 'Resp. 2 - Tel. Residencial',
        CTLGERPESTELCELDDDRESP2: 'Resp. 2 - DDD Celular',
        CTLGERPESTELCELRESP2: 'Resp. 2 - Celular',
        CTLGERPESTELCOMDDDRESP2: 'Resp. 2 - DDD Tel. Comercial',
        CTLGERPESTELCOMRESP2: 'Resp. 2 - Tel. Comercial',
        CTLGERPESTELCONDDDRESP2: 'Resp. 2 - DDD Tel. Contato',
        CTLGERPESTELCONRESP2: 'Resp. 2 - Tel. Contato',
        CTLGERPESEMAILRESP2: 'Responsável 2 - E-mail',
        CTLGERPESTELRESDDD: 'Aluno - DDD Tel. Residencial',
        CTLGERPESTELRES: 'Aluno - Tel. Residencial',
        CTLGERPESTELCELDDD: 'Aluno - DDD Celular',
        CTLGERPESTELCEL: 'Aluno - Celular',
        CTLGERPESTELCOMDDD: 'Aluno - DDD Tel. Comercial',
        CTLGERPESTELCOM: 'Aluno - Tel. Comercial',
        CTLGERPESTELCONDDD: 'Aluno - DDD Tel. Contato',
        CTLGERPESTELCON: 'Aluno - Tel. Contato',
        CTLGERPESCEP: 'CEP',
        CTLGERPESEND: 'Logradouro / Rua',
        CTLGERPESNMRLOG: 'Número',
        CTLGERPESCMPLOG: 'Complemento',
        CTLGERPESBAIRRO: 'Bairro',
        CTLGERPESENDCIDCOD: 'Município (Endereço)',
        CTLGERPESENDUF: 'UF (Endereço)',
        CTLGERPESDISTCOD: 'Distribuidora de Energia',
        CTLGERPESUC: 'Unidade Consumidora',
        CTLGERPESLOCRES: 'Zona (Urbano/Rural)',
        CTLGERPESNUMCARTAOSUS: 'Cartão SUS',
        CTLGERPESNIS: 'Número NIS',
        CTLGEDALUTIPOSANGUINEO: 'Tipo Sanguíneo',
        CTLGEDALURECATEEDUESP: 'Atendimento Educacional Especializado',
        CTLGERPESBENPCAS: 'Recebe BPC',
        CTLGEDALUPASSELIVRE: 'Utiliza Passe Livre',
        CTLGEDALUINFADICIONAIS: 'Informações Adicionais',
        vSELECAONECNUT_0001: 'Necessidade Nutricional: Não Declarado',
        vSELECAONECNUT_0002: 'Necessidade Nutricional: Diabetes',
        vSELECAONECNUT_0003: 'Necessidade Nutricional: Hipertensão',
        vSELECAONECNUT_0004: 'Necessidade Nutricional: Anemias',
        vSELECAONECNUT_0005: 'Necessidade Nutricional: Alergias',
        vSELECAONECNUT_0006: 'Necessidade Nutricional: Intolerâncias Alimentares',
        vSELECAONECNUT_0007: 'Necessidade Nutricional: Doença Celíaca',
        vSELECAONECNUT_0008: 'Necessidade Nutricional: Outras'
    };

    function isValidacaoScreen() {
        const bodyText = normalizeText((document.body && document.body.textContent) || '');
        if (bodyText.includes('cadastro do aluno - validacao')) {
            return true;
        }
        const pathname = (window.location && window.location.pathname) || '';
        return /val.*aluno|alunoval/i.test(pathname);
    }

    function getTabContext() {
        const pathname = (window.location && window.location.pathname) || '';
        const hasSocialField = Boolean(
            document.getElementById('CTLGERPESNUMCARTAOSUS') ||
            document.getElementById('CTLGERPESNIS') ||
            document.getElementById('CTLGEDALUTIPOSANGUINEO') ||
            document.getElementById('vSELECAONECNUT_0001') ||
            document.getElementById('vSELECAONECNUT_0002')
        );
        const hasPessoalField = Boolean(
            document.getElementById('CTLGERPESNOM') ||
            document.getElementById('CTLGERPESCPF') ||
            document.getElementById('CTLGERPESDTANASC') ||
            document.getElementById('CTLGERPESNOMMAE')
        );
        const hasValidacao = !hasSocialField && !hasPessoalField && isValidacaoScreen();

        if (hasValidacao) {
            return {
                tabKey: 'validacao',
                tabLabel: 'Validação',
                hasCadastroForm: true
            };
        }

        const isSocial = hasSocialField || (/hwtmgedaluno1\.aspx/i.test(pathname) && !hasPessoalField);
        const isCadastroUrl = /hwtmgedaluno1?\.aspx/i.test(pathname);
        return {
            tabKey: isSocial ? 'social' : 'pessoal',
            tabLabel: isSocial ? 'Dados Sociais' : 'Dados Pessoais',
            hasCadastroForm: hasSocialField || hasPessoalField || isCadastroUrl
        };
    }

    function normalizeText(value) {
        return String(value ?? '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatTime(isoString) {
        if (!isoString) return '';
        const dt = new Date(isoString);
        if (Number.isNaN(dt.getTime())) return '';
        return dt.toLocaleTimeString('pt-BR', { hour12: false });
    }

    function sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    // =========================================================================
    // 2. ARMAZENAMENTO PERSISTENTE (GM_* com fallback para localStorage)
    // =========================================================================
    const StorageManager = {
        getRaw(key, defaultValue = null) {
            try {
                if (typeof GM_getValue === 'function') {
                    return GM_getValue(key, defaultValue);
                }
                const raw = window.localStorage.getItem(key);
                return raw === null ? defaultValue : JSON.parse(raw);
            } catch (err) {
                console.warn('[SGAS] Erro ao ler storage:', key, err);
                return defaultValue;
            }
        },

        setRaw(key, value) {
            try {
                if (typeof GM_setValue === 'function') {
                    GM_setValue(key, value);
                    return true;
                }
                window.localStorage.setItem(key, JSON.stringify(value));
                return true;
            } catch (err) {
                console.warn('[SGAS] Erro ao gravar storage:', key, err);
                return false;
            }
        },

        deleteRaw(key) {
            try {
                if (typeof GM_deleteValue === 'function') {
                    GM_deleteValue(key);
                    return true;
                }
                window.localStorage.removeItem(key);
                return true;
            } catch (err) {
                console.warn('[SGAS] Erro ao remover storage:', key, err);
                return false;
            }
        },

        draftKey(tabKey) {
            return `sgas_draft_${tabKey}`;
        },

        backupKey(tabKey) {
            return `sgas_backup_${tabKey}`;
        },

        loadDraft(tabKey) {
            const data = this.getRaw(this.draftKey(tabKey), null);
            return data && Array.isArray(data.fields) ? data : null;
        },

        saveDraft(tabKey, snapshot) {
            return this.setRaw(this.draftKey(tabKey), snapshot);
        },

        clearDraft(tabKey) {
            return this.deleteRaw(this.draftKey(tabKey));
        },

        loadBackup(tabKey) {
            const data = this.getRaw(this.backupKey(tabKey), null);
            return data && Array.isArray(data.fields) ? data : null;
        },

        saveBackup(tabKey, snapshot) {
            return this.setRaw(this.backupKey(tabKey), snapshot);
        },

        clearBackup(tabKey) {
            return this.deleteRaw(this.backupKey(tabKey));
        },

        loadUiPrefs() {
            return this.getRaw('sgas_ui_prefs', { minimized: false, top: null, left: null }) || {
                minimized: false,
                top: null,
                left: null
            };
        },

        saveUiPrefs(prefs) {
            return this.setRaw('sgas_ui_prefs', prefs);
        }
    };

    // =========================================================================
    // 3. PONTE GENEXUS (AJAX & EVENTOS)
    // =========================================================================
    const GeneXusBridge = {
        isEmptyOrMask(value) {
            if (value === null || value === undefined) return true;
            const text = String(value).trim();
            if (!text) return true;
            const stripped = text.replace(/[\/_.\-()\s]/g, '');
            return stripped.length === 0;
        },

        isNotificationHidden() {
            const notification = document.getElementById('gx_ajax_notification');
            if (!notification) return true;
            try {
                const display = window.getComputedStyle(notification).getPropertyValue('display');
                return display === 'none';
            } catch (_) {
                return notification.style.display === 'none';
            }
        },

        async waitForAjax(wasHiddenBefore = true, timeoutMs = CONFIG.ajaxTimeoutMs) {
            // Se o spinner já estava preso/visível antes da ação, usa apenas uma pausa curta
            if (!wasHiddenBefore) {
                await sleep(250);
                return;
            }
            await sleep(CONFIG.ajaxWaitStartMs);
            // Só aguarda se o AJAX realmente disparou (spinner ficou visível)
            if (this.isNotificationHidden()) {
                return;
            }
            const deadline = Date.now() + timeoutMs;
            while (!this.isNotificationHidden() && Date.now() < deadline) {
                await sleep(CONFIG.ajaxPollMs);
            }
            await sleep(60);
        },

        dispatchFieldEvents(el, includeFocusBlur = false) {
            if (!el) return;
            const eventNames = includeFocusBlur
                ? ['focus', 'input', 'change', 'blur']
                : ['input', 'change'];
            for (const evtName of eventNames) {
                try {
                    const evt = new Event(evtName, { bubbles: true, cancelable: true });
                    el.dispatchEvent(evt);
                } catch (_) {
                    if (typeof el[`on${evtName}`] === 'function') {
                        try { el[`on${evtName}`](); } catch (__) {}
                    }
                }
            }
        }
    };

    // =========================================================================
    // 4. CAPTURA DE CAMPOS DO FORMULÁRIO
    // =========================================================================
    const FormCapture = {
        getFormRoot() {
            return document.getElementById('MAINFORM') || document.forms[0] || document.body;
        },

        isElementInsidePanel(el) {
            const panel = document.getElementById(CONFIG.panelRootId);
            const modal = document.getElementById(CONFIG.modalId);
            return Boolean((panel && panel.contains(el)) || (modal && modal.contains(el)));
        },

        isTrackableField(el) {
            if (!el || this.isElementInsidePanel(el)) return false;
            const tag = (el.tagName || '').toLowerCase();
            if (!['input', 'select', 'textarea'].includes(tag)) return false;

            const type = (el.type || '').toLowerCase();
            if (tag === 'input' && CONFIG.ignoredInputTypes.has(type)) return false;

            const id = el.id || '';
            const name = el.name || '';
            if (!id && !name) return false;

            if (CONFIG.ignoredFieldPattern.test(id) || CONFIG.ignoredFieldPattern.test(name)) {
                return false;
            }

            if (el.disabled) return false;
            if ((tag === 'input' || tag === 'textarea') && el.readOnly) return false;

            return true;
        },

        getTrackableElements() {
            const root = this.getFormRoot();
            if (!root) return [];
            return Array.from(root.querySelectorAll('input, select, textarea')).filter((el) =>
                this.isTrackableField(el)
            );
        },

        isReadOnlyDisplayMode() {
            const search = (window.location && window.location.search) || '';
            const tabCtx = getTabContext();

            // Só ativa nas 3 telas do fluxo de cadastro (Validação, Dados Pessoais e Dados Sociais)
            if (!tabCtx.hasCadastroForm) {
                return true;
            }

            if (/,DSP,/i.test(search) && this.getTrackableElements().length < 2) {
                return true;
            }

            return this.getTrackableElements().length < 2;
        },

        resolveLabel(el) {
            const id = el.id || '';
            const name = el.name || '';
            if (KNOWN_LABELS[id]) return KNOWN_LABELS[id];
            if (KNOWN_LABELS[name]) return KNOWN_LABELS[name];

            if (id) {
                try {
                    const explicitLabel = document.querySelector(`label[for="${CSS.escape ? CSS.escape(id) : id}"]`);
                    if (explicitLabel && explicitLabel.textContent.trim()) {
                        return explicitLabel.textContent.replace(/[:*]+$/g, '').trim();
                    }
                } catch (_) {}
            }

            const td = el.closest ? el.closest('td') : null;
            if (td && td.previousElementSibling) {
                const prevText = td.previousElementSibling.textContent.replace(/\s+/g, ' ').replace(/[:*]+$/g, '').trim();
                if (prevText && prevText.length <= 60) {
                    return prevText;
                }
            }

            const fallback = el.getAttribute('title') || el.getAttribute('placeholder') || id || name;
            return String(fallback).trim();
        },

        extractMetadata() {
            const nomeEl =
                document.getElementById('CTLGERPESNOM') ||
                document.getElementById('span_CTLGERPESNOM') ||
                document.getElementById('CTLGERPESNOMSOC') ||
                this.findFieldByLabelPattern(/nome completo do aluno|nome do aluno/i);
            const cpfEl =
                document.getElementById('CTLGERPESCPF') ||
                document.getElementById('span_CTLGERPESCPF');

            const readVal = (el) => {
                if (!el) return '';
                const val = 'value' in el && el.tagName.toLowerCase() !== 'span' ? el.value : el.textContent;
                return GeneXusBridge.isEmptyOrMask(val) ? '' : String(val).trim();
            };

            return {
                alunoNome: readVal(nomeEl),
                alunoCpf: readVal(cpfEl)
            };
        },

        findFieldByLabelPattern(regex) {
            const elements = this.getTrackableElements();
            for (const el of elements) {
                const lbl = normalizeText(this.resolveLabel(el));
                if (regex.test(lbl)) return el;
            }
            return null;
        },

        buildValidacaoDraftFromPessoal(pessoalDraft) {
            if (!pessoalDraft || !Array.isArray(pessoalDraft.fields) || pessoalDraft.fields.length === 0) {
                return null;
            }
            const byId = new Map();
            const byLabel = new Map();
            for (const f of pessoalDraft.fields) {
                if (f.id) byId.set(f.id.toUpperCase(), f);
                if (f.label) byLabel.set(normalizeText(f.label), f);
            }

            const getFromPessoal = (ids, labelRegex) => {
                for (const id of ids) {
                    if (byId.has(id)) return byId.get(id);
                }
                for (const [lbl, f] of byLabel.entries()) {
                    if (labelRegex.test(lbl)) return f;
                }
                return null;
            };

            const mappings = [
                {
                    targetRegex: /nome completo|nome do aluno/,
                    source: getFromPessoal(['CTLGERPESNOM'], /^nome do aluno|^nome$/)
                },
                {
                    targetRegex: /data de nascimento|nascimento/,
                    source: getFromPessoal(['CTLGERPESDTANASC'], /data de nascimento/)
                },
                {
                    targetRegex: /^sexo/,
                    source: getFromPessoal(['CTLGERPESSEXO'], /^sexo/)
                },
                {
                    targetRegex: /^filiacao$/,
                    source: getFromPessoal(['CTLGERPESFILIACAO', 'vGERPESFILIACAO'], /^filiacao$/)
                },
                {
                    targetRegex: /filiacoes|filiacao 1|mae/,
                    source: getFromPessoal(['CTLGERPESNOMMAE'], /filiacao 1|mae/)
                },
                {
                    targetRegex: /inep/,
                    source: getFromPessoal(['CTLGEDALUIDINEP'], /inep/)
                }
            ];

            const fields = [];
            const elements = this.getTrackableElements();
            const usedKeys = new Set();

            for (const el of elements) {
                const lblNorm = normalizeText(this.resolveLabel(el));
                const tag = el.tagName.toLowerCase();
                const type = tag === 'select' ? 'select' : tag === 'textarea' ? 'textarea' : (el.type || 'text').toLowerCase();
                const key = el.id || el.name;
                if (!key || usedKeys.has(key)) continue;

                for (const map of mappings) {
                    if (!map.source) continue;
                    if (map.targetRegex.test(lblNorm)) {
                        usedKeys.add(key);
                        fields.push({
                            key,
                            id: el.id || '',
                            name: el.name || '',
                            tag,
                            type,
                            value: map.source.value,
                            selectedText: map.source.selectedText || '',
                            label: this.resolveLabel(el)
                        });
                        break;
                    }
                }
            }

            if (fields.length === 0) return null;
            return {
                version: CONFIG.version,
                tabKey: 'validacao',
                tabLabel: 'Validação (via Dados Pessoais)',
                savedAt: pessoalDraft.savedAt,
                alunoNome: pessoalDraft.alunoNome,
                alunoCpf: pessoalDraft.alunoCpf,
                fieldCount: fields.length,
                url: (window.location && window.location.pathname) || '',
                fields
            };
        },

        captureSnapshot(tabContext) {
            const elements = this.getTrackableElements();
            const fields = [];
            const seenKeys = new Set();

            for (const el of elements) {
                const tag = el.tagName.toLowerCase();
                const type = tag === 'select' ? 'select' : tag === 'textarea' ? 'textarea' : (el.type || 'text').toLowerCase();
                const id = el.id || '';
                const name = el.name || '';

                if (type === 'radio') {
                    if (!el.checked) continue;
                    const key = `radio:${name || id}`;
                    if (seenKeys.has(key)) continue;
                    seenKeys.add(key);
                    fields.push({
                        key,
                        id,
                        name,
                        tag,
                        type,
                        value: el.value,
                        checked: true,
                        label: this.resolveLabel(el)
                    });
                    continue;
                }

                if (type === 'checkbox') {
                    if (!el.checked) continue;
                    const key = id || name;
                    if (seenKeys.has(key)) continue;
                    seenKeys.add(key);
                    fields.push({
                        key,
                        id,
                        name,
                        tag,
                        type,
                        value: el.value,
                        checked: true,
                        label: this.resolveLabel(el)
                    });
                    continue;
                }

                if (tag === 'select') {
                    const val = el.value;
                    const selectedOption = el.options && el.selectedIndex >= 0 ? el.options[el.selectedIndex] : null;
                    const selectedText = selectedOption ? selectedOption.textContent.replace(/\s+/g, ' ').trim() : '';
                    if (val === '' || (val === '0' && /^(selecione|n[aã]o informado|\s*)$/i.test(selectedText))) {
                        continue;
                    }
                    const key = id || name;
                    if (seenKeys.has(key)) continue;
                    seenKeys.add(key);
                    fields.push({
                        key,
                        id,
                        name,
                        tag,
                        type: 'select',
                        value: val,
                        selectedText,
                        label: this.resolveLabel(el)
                    });
                    continue;
                }

                if (GeneXusBridge.isEmptyOrMask(el.value)) continue;
                const key = id || name;
                if (seenKeys.has(key)) continue;
                seenKeys.add(key);
                fields.push({
                    key,
                    id,
                    name,
                    tag,
                    type,
                    value: el.value,
                    label: this.resolveLabel(el)
                });
            }

            const meta = this.extractMetadata();
            return {
                version: CONFIG.version,
                tabKey: tabContext.tabKey,
                tabLabel: tabContext.tabLabel,
                savedAt: new Date().toISOString(),
                alunoNome: meta.alunoNome,
                alunoCpf: meta.alunoCpf,
                fieldCount: fields.length,
                url: (window.location && window.location.pathname) || '',
                fields
            };
        }
    };

    // =========================================================================
    // 5. RESTAURAÇÃO INTELIGENTE EM 3 FASES
    // =========================================================================
    const FormRestorer = {
        findElement(field) {
            const root = FormCapture.getFormRoot() || document;
            if (field.type === 'radio') {
                if (field.name) {
                    const radios = root.querySelectorAll(`input[type="radio"][name="${field.name}"]`);
                    for (const radio of radios) {
                        if (radio.value === field.value) return radio;
                    }
                }
                if (field.id) {
                    return document.getElementById(field.id);
                }
                return null;
            }

            if (field.id) {
                const byId = document.getElementById(field.id);
                if (byId) return byId;
            }
            if (field.name) {
                return root.querySelector(`[name="${field.name}"]`);
            }
            return null;
        },

        isPhase1Field(field) {
            const ref = `${field.id || ''} ${field.name || ''}`;
            if (/CEP/i.test(ref)) return true;
            if (/(PAIS|NAC|UF|EST|FILIACAO|GEMEO|DISTCOD)/i.test(ref)) return true;
            if (field.type === 'radio' || field.type === 'checkbox') return true;
            return false;
        },

        applySelectValue(el, field) {
            const options = Array.from(el.options || []);
            const exactMatch = options.find((opt) => opt.value === field.value);
            if (exactMatch) {
                if (el.value === exactMatch.value) return { applied: true, changed: false };
                el.value = exactMatch.value;
                return { applied: true, changed: true };
            }

            if (field.selectedText) {
                const targetNorm = normalizeText(field.selectedText);
                const textMatch = options.find((opt) => normalizeText(opt.textContent) === targetNorm);
                if (textMatch) {
                    if (el.value === textMatch.value) return { applied: true, changed: false };
                    el.value = textMatch.value;
                    return { applied: true, changed: true };
                }
            }

            return { applied: false, changed: false, reason: 'Opção não encontrada no select' };
        },

        applyFieldValue(el, field) {
            if (!el) return { applied: false, changed: false, reason: 'Elemento não encontrado na tela' };
            if (el.disabled) return { applied: false, changed: false, reason: 'Campo desabilitado' };

            if (field.type === 'checkbox' || field.type === 'radio') {
                const desired = field.checked !== false;
                if (el.checked === desired) {
                    return { applied: true, changed: false };
                }
                el.checked = desired;
                return { applied: true, changed: true };
            }

            if (field.tag === 'select') {
                return this.applySelectValue(el, field);
            }

            if (el.readOnly) return { applied: false, changed: false, reason: 'Campo somente leitura' };
            const desiredVal = String(field.value ?? '');
            if (el.value === desiredVal) {
                return { applied: true, changed: false };
            }
            el.value = desiredVal;
            return { applied: true, changed: true };
        },

        matchesDomValue(el, field) {
            if (!el) return false;
            if (field.type === 'checkbox' || field.type === 'radio') {
                return el.checked === (field.checked !== false);
            }
            if (field.tag === 'select') {
                if (el.value === field.value) return true;
                if (field.selectedText && el.options && el.selectedIndex >= 0) {
                    const currentText = normalizeText(el.options[el.selectedIndex].textContent);
                    return currentText === normalizeText(field.selectedText);
                }
                return false;
            }
            return el.value === String(field.value ?? '');
        },

        async restore(snapshot, onProgress) {
            const fields = Array.isArray(snapshot?.fields) ? snapshot.fields : [];
            const total = fields.length;
            if (total === 0) {
                return { total: 0, restored: 0, pending: [], restoredKeys: new Set() };
            }

            const phase1 = [];
            const phase2 = [];
            for (const field of fields) {
                if (this.isPhase1Field(field)) phase1.push(field);
                else phase2.push(field);
            }

            let processed = 0;
            const reportStep = (phaseLabel, field) => {
                processed++;
                if (typeof onProgress === 'function') {
                    onProgress(Math.min(processed, total * 2), total * 2, `${phaseLabel}: ${field.label || field.key}`);
                }
            };

            // Fase 1: Campos estruturais / disparadores de cascata (CEP, UF, País, radios/checkboxes)
            for (const field of phase1) {
                const el = this.findElement(field);
                const res = this.applyFieldValue(el, field);
                if (res.applied && res.changed) {
                    const wasHidden = GeneXusBridge.isNotificationHidden();
                    GeneXusBridge.dispatchFieldEvents(el, true);
                    await GeneXusBridge.waitForAjax(wasHidden);
                }
                reportStep('Fase 1/3', field);
            }

            // Fase 2: Campos dependentes e textos livres (preenchimento rápido, sem travar em AJAX por campo)
            for (const field of phase2) {
                const el = this.findElement(field);
                const res = this.applyFieldValue(el, field);
                if (res.applied && res.changed) {
                    GeneXusBridge.dispatchFieldEvents(el, false);
                }
                reportStep('Fase 2/3', field);
            }

            // Pequena pausa para respostas AJAX tardias do GeneXus estabilizarem
            await sleep(550);
            if (!GeneXusBridge.isNotificationHidden()) {
                await GeneXusBridge.waitForAjax(true);
            }

            // Fase 3: Consolidação automática (até 2 passadas de correção caso o AJAX tenha resetado algum campo)
            for (let pass = 1; pass <= 2; pass++) {
                let fixedInPass = 0;
                for (const field of fields) {
                    const el = this.findElement(field);
                    if (!this.matchesDomValue(el, field)) {
                        const retry = this.applyFieldValue(el, field);
                        if (retry.applied && retry.changed) {
                            fixedInPass++;
                            const isCascata = this.isPhase1Field(field);
                            GeneXusBridge.dispatchFieldEvents(el, isCascata);
                        }
                    }
                }
                if (fixedInPass === 0) break;
                if (typeof onProgress === 'function') {
                    onProgress(total * 2 - 1, total * 2, `Consolidando ${fixedInPass} campo(s)...`);
                }
                await sleep(350);
                if (!GeneXusBridge.isNotificationHidden()) {
                    await GeneXusBridge.waitForAjax(true);
                }
            }

            // Verificação final para montar relatório
            const pending = [];
            const restoredKeys = new Set();

            for (const field of fields) {
                const el = this.findElement(field);
                if (this.matchesDomValue(el, field)) {
                    restoredKeys.add(field.key);
                } else {
                    const fallbackAttempt = this.applyFieldValue(el, field);
                    pending.push({
                        key: field.key,
                        label: field.label || field.key,
                        savedValue: field.selectedText ? `${field.selectedText} (${field.value})` : String(field.value ?? ''),
                        reason: fallbackAttempt.reason || 'Valor divergente após preenchimento'
                    });
                }
            }

            if (typeof onProgress === 'function') {
                onProgress(total * 2, total * 2, 'Concluído');
            }

            return {
                total,
                restored: restoredKeys.size,
                pending,
                restoredKeys
            };
        }
    };

    // =========================================================================
    // 6. INTERFACE FLUTUANTE E MODAL DE INSPEÇÃO
    // =========================================================================
    const UI = {
        elements: {},
        lastReport: null,

        injectStyles() {
            if (document.getElementById(CONFIG.styleId)) return;
            const style = document.createElement('style');
            style.id = CONFIG.styleId;
            style.textContent = `
                #${CONFIG.panelRootId} {
                    position: fixed;
                    bottom: 16px;
                    right: 16px;
                    width: 300px;
                    background: #ffffff;
                    border: 2px solid #065195;
                    border-radius: 10px;
                    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
                    font-family: 'Segoe UI', Arial, sans-serif;
                    font-size: 12px;
                    color: #1f2937;
                    z-index: 99999;
                    overflow: hidden;
                    user-select: none;
                }
                #${CONFIG.panelRootId}.sgas-minimized {
                    width: auto;
                    border-radius: 999px;
                }
                .sgas-header {
                    background: #065195;
                    color: #ffffff;
                    padding: 8px 10px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 6px;
                    cursor: move;
                }
                .sgas-title-wrap {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-weight: 700;
                    font-size: 12px;
                }
                .sgas-badge {
                    background: rgba(255, 255, 255, 0.2);
                    color: #ffffff;
                    padding: 2px 6px;
                    border-radius: 4px;
                    font-size: 10px;
                    font-weight: 600;
                }
                .sgas-icon-btn {
                    background: rgba(255, 255, 255, 0.18);
                    color: #ffffff;
                    border: none;
                    border-radius: 4px;
                    width: 22px;
                    height: 22px;
                    cursor: pointer;
                    font-weight: bold;
                    line-height: 1;
                }
                .sgas-icon-btn:hover { background: rgba(255, 255, 255, 0.32); }
                .sgas-body { padding: 10px; display: flex; flex-direction: column; gap: 8px; }
                .sgas-status-box {
                    background: #f3f6fa;
                    border: 1px solid #d9e2ec;
                    border-radius: 6px;
                    padding: 8px;
                    display: flex;
                    flex-direction: column;
                    gap: 3px;
                }
                .sgas-status-line { display: flex; align-items: center; gap: 6px; font-weight: 600; }
                .sgas-dot {
                    width: 9px;
                    height: 9px;
                    border-radius: 50%;
                    display: inline-block;
                    flex-shrink: 0;
                    background: #9ca3af;
                }
                .sgas-dot.saved { background: #1e7e34; }
                .sgas-dot.busy { background: #065195; }
                .sgas-dot.warn { background: #d97706; }
                .sgas-meta { font-size: 11px; color: #4b5563; word-break: break-word; }
                .sgas-progress-wrap {
                    display: none;
                    flex-direction: column;
                    gap: 4px;
                }
                .sgas-progress-wrap.active { display: flex; }
                .sgas-progress-bar {
                    width: 100%;
                    height: 6px;
                    background: #e5e7eb;
                    border-radius: 999px;
                    overflow: hidden;
                }
                .sgas-progress-fill {
                    height: 100%;
                    width: 0%;
                    background: #065195;
                    transition: width 0.15s ease;
                }
                .sgas-btn-primary {
                    width: 100%;
                    padding: 9px 10px;
                    background: #1e7e34;
                    color: #ffffff;
                    border: none;
                    border-radius: 6px;
                    font-weight: 700;
                    font-size: 12px;
                    cursor: pointer;
                }
                .sgas-btn-primary:hover:not(:disabled) { background: #166528; }
                .sgas-btn-primary:disabled { background: #9ca3af; cursor: not-allowed; }
                .sgas-actions-row {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 6px;
                }
                .sgas-btn-sec {
                    padding: 6px 4px;
                    background: #eef2f7;
                    color: #1f2937;
                    border: 1px solid #cbd5e1;
                    border-radius: 5px;
                    font-size: 11px;
                    font-weight: 600;
                    cursor: pointer;
                }
                .sgas-btn-sec:hover:not(:disabled) { background: #e2e8f0; }
                .sgas-btn-sec.danger { color: #c82333; border-color: #f5c2c7; background: #fff5f5; }
                .sgas-btn-sec.danger:hover:not(:disabled) { background: #ffe3e6; }
                .sgas-btn-sec:disabled { opacity: 0.5; cursor: not-allowed; }
                .sgas-feedback {
                    font-size: 11px;
                    padding: 6px 8px;
                    border-radius: 5px;
                    display: none;
                }
                .sgas-feedback.ok { display: block; background: #ecfdf3; color: #166534; border: 1px solid #bbf7d0; }
                .sgas-feedback.warn { display: block; background: #fffbeb; color: #92400e; border: 1px solid #fde68a; }
                .sgas-feedback.err { display: block; background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
                .sgas-feedback-link {
                    text-decoration: underline;
                    cursor: pointer;
                    font-weight: 700;
                    margin-left: 4px;
                }
                .sgas-pill {
                    display: none;
                    align-items: center;
                    gap: 8px;
                    padding: 7px 12px;
                    background: #065195;
                    color: #ffffff;
                    cursor: pointer;
                    font-weight: 700;
                }
                #${CONFIG.panelRootId}.sgas-minimized .sgas-header,
                #${CONFIG.panelRootId}.sgas-minimized .sgas-body { display: none; }
                #${CONFIG.panelRootId}.sgas-minimized .sgas-pill { display: flex; }

                #${CONFIG.modalId} {
                    position: fixed;
                    inset: 0;
                    background: rgba(15, 23, 42, 0.55);
                    z-index: 100000;
                    display: none;
                    align-items: center;
                    justify-content: center;
                    font-family: 'Segoe UI', Arial, sans-serif;
                    font-size: 12px;
                }
                #${CONFIG.modalId}.open { display: flex; }
                .sgas-modal-card {
                    width: min(680px, 94vw);
                    max-height: 85vh;
                    background: #ffffff;
                    border-radius: 10px;
                    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.35);
                    display: flex;
                    flex-direction: column;
                    overflow: hidden;
                }
                .sgas-modal-header {
                    background: #065195;
                    color: #ffffff;
                    padding: 12px 16px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    font-weight: 700;
                    font-size: 14px;
                }
                .sgas-modal-body {
                    padding: 14px 16px;
                    overflow-y: auto;
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                }
                .sgas-backup-banner {
                    background: #fffbeb;
                    border: 1px solid #f59e0b;
                    border-radius: 6px;
                    padding: 10px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 10px;
                }
                .sgas-table {
                    width: 100%;
                    border-collapse: collapse;
                }
                .sgas-table th, .sgas-table td {
                    border-bottom: 1px solid #e5e7eb;
                    padding: 6px 8px;
                    text-align: left;
                    vertical-align: middle;
                }
                .sgas-table th {
                    background: #f8fafc;
                    color: #334155;
                    font-weight: 700;
                }
                .sgas-tag-ok {
                    background: #dcfce7;
                    color: #166534;
                    padding: 2px 6px;
                    border-radius: 4px;
                    font-size: 10px;
                    font-weight: 700;
                }
                .sgas-tag-warn {
                    background: #fef3c7;
                    color: #92400e;
                    padding: 2px 6px;
                    border-radius: 4px;
                    font-size: 10px;
                    font-weight: 700;
                }
                .sgas-copy-btn {
                    padding: 3px 8px;
                    background: #eff6ff;
                    color: #1d4ed8;
                    border: 1px solid #bfdbfe;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 11px;
                }
                .sgas-copy-btn:hover { background: #dbeafe; }
            `;
            document.head.appendChild(style);
        },

        mount(tabContext, handlers) {
            this.injectStyles();
            const prefs = StorageManager.loadUiPrefs();

            const root = document.createElement('div');
            root.id = CONFIG.panelRootId;
            if (prefs.minimized) root.classList.add('sgas-minimized');
            if (typeof prefs.top === 'number' && typeof prefs.left === 'number') {
                root.style.top = `${prefs.top}px`;
                root.style.left = `${prefs.left}px`;
                root.style.right = 'auto';
                root.style.bottom = 'auto';
            }

            root.innerHTML = `
                <div class="sgas-pill" id="sgas-pill" title="Expandir AutoSave">
                    <span class="sgas-dot" id="sgas-pill-dot"></span>
                    <span id="sgas-pill-text">AutoSave</span>
                </div>
                <div class="sgas-header" id="sgas-drag-handle">
                    <div class="sgas-title-wrap">
                        <span>AutoSave</span>
                        <span class="sgas-badge">${escapeHtml(tabContext.tabLabel)}</span>
                    </div>
                    <button type="button" class="sgas-icon-btn" id="sgas-btn-minimize" title="Minimizar">_</button>
                </div>
                <div class="sgas-body">
                    <div class="sgas-status-box">
                        <div class="sgas-status-line">
                            <span class="sgas-dot" id="sgas-status-dot"></span>
                            <span id="sgas-status-text">Aguardando preenchimento</span>
                        </div>
                        <div class="sgas-meta" id="sgas-meta-aluno">Nenhum rascunho salvo</div>
                        <div class="sgas-meta" id="sgas-meta-count"></div>
                    </div>
                    <div class="sgas-progress-wrap" id="sgas-progress-wrap">
                        <div class="sgas-meta" id="sgas-progress-label">Restaurando...</div>
                        <div class="sgas-progress-bar"><div class="sgas-progress-fill" id="sgas-progress-fill"></div></div>
                    </div>
                    <button type="button" class="sgas-btn-primary" id="sgas-btn-restore" disabled>Restaurar Dados</button>
                    <div class="sgas-actions-row">
                        <button type="button" class="sgas-btn-sec" id="sgas-btn-save">Salvar Agora</button>
                        <button type="button" class="sgas-btn-sec danger" id="sgas-btn-clear">Limpar</button>
                    </div>
                    <div class="sgas-feedback" id="sgas-feedback"></div>
                </div>
            `;
            document.body.appendChild(root);

            const modal = document.createElement('div');
            modal.id = CONFIG.modalId;
            modal.innerHTML = `
                <div class="sgas-modal-card">
                    <div class="sgas-modal-header">
                        <span id="sgas-modal-title">Campos Salvos</span>
                        <button type="button" class="sgas-icon-btn" id="sgas-modal-close">X</button>
                    </div>
                    <div class="sgas-modal-body" id="sgas-modal-body"></div>
                </div>
            `;
            document.body.appendChild(modal);

            this.elements = {
                root,
                modal,
                modalTitle: modal.querySelector('#sgas-modal-title'),
                modalBody: modal.querySelector('#sgas-modal-body'),
                pill: root.querySelector('#sgas-pill'),
                pillDot: root.querySelector('#sgas-pill-dot'),
                pillText: root.querySelector('#sgas-pill-text'),
                dragHandle: root.querySelector('#sgas-drag-handle'),
                btnMinimize: root.querySelector('#sgas-btn-minimize'),
                statusDot: root.querySelector('#sgas-status-dot'),
                statusText: root.querySelector('#sgas-status-text'),
                metaAluno: root.querySelector('#sgas-meta-aluno'),
                metaCount: root.querySelector('#sgas-meta-count'),
                progressWrap: root.querySelector('#sgas-progress-wrap'),
                progressLabel: root.querySelector('#sgas-progress-label'),
                progressFill: root.querySelector('#sgas-progress-fill'),
                btnRestore: root.querySelector('#sgas-btn-restore'),
                btnSave: root.querySelector('#sgas-btn-save'),
                btnClear: root.querySelector('#sgas-btn-clear'),
                feedback: root.querySelector('#sgas-feedback')
            };

            this.bindEvents(handlers);
        },

        bindEvents(handlers) {
            const el = this.elements;

            el.btnMinimize.addEventListener('click', () => {
                el.root.classList.add('sgas-minimized');
                const prefs = StorageManager.loadUiPrefs();
                prefs.minimized = true;
                StorageManager.saveUiPrefs(prefs);
            });

            el.pill.addEventListener('click', () => {
                el.root.classList.remove('sgas-minimized');
                const prefs = StorageManager.loadUiPrefs();
                prefs.minimized = false;
                StorageManager.saveUiPrefs(prefs);
            });

            el.btnRestore.addEventListener('click', handlers.onRestore);
            el.btnSave.addEventListener('click', handlers.onSaveNow);
            el.btnClear.addEventListener('click', handlers.onClear);

            el.modal.querySelector('#sgas-modal-close').addEventListener('click', () => this.closeModal());
            el.modal.addEventListener('click', (evt) => {
                if (evt.target === el.modal) this.closeModal();
            });

            // Arrastar painel pelo cabeçalho
            let dragging = false;
            let offsetX = 0;
            let offsetY = 0;

            el.dragHandle.addEventListener('mousedown', (evt) => {
                if (evt.target === el.btnMinimize) return;
                dragging = true;
                const rect = el.root.getBoundingClientRect();
                offsetX = evt.clientX - rect.left;
                offsetY = evt.clientY - rect.top;
                el.root.style.right = 'auto';
                el.root.style.bottom = 'auto';
            });

            document.addEventListener('mousemove', (evt) => {
                if (!dragging) return;
                const maxLeft = Math.max(0, window.innerWidth - el.root.offsetWidth);
                const maxTop = Math.max(0, window.innerHeight - el.root.offsetHeight);
                const left = Math.min(Math.max(0, evt.clientX - offsetX), maxLeft);
                const top = Math.min(Math.max(0, evt.clientY - offsetY), maxTop);
                el.root.style.left = `${left}px`;
                el.root.style.top = `${top}px`;
            });

            document.addEventListener('mouseup', () => {
                if (!dragging) return;
                dragging = false;
                const rect = el.root.getBoundingClientRect();
                const prefs = StorageManager.loadUiPrefs();
                prefs.top = Math.round(rect.top);
                prefs.left = Math.round(rect.left);
                StorageManager.saveUiPrefs(prefs);
            });
        },

        updateStatus(draft, state = 'idle') {
            const el = this.elements;
            if (!el.root) return;

            const count = draft?.fieldCount || 0;
            el.btnRestore.disabled = count === 0 || state === 'restoring';
            el.btnRestore.textContent = count > 0 ? `Restaurar Dados (${count})` : 'Restaurar Dados';
            el.btnClear.disabled = count === 0 || state === 'restoring';

            el.statusDot.className = 'sgas-dot';
            el.pillDot.className = 'sgas-dot';

            if (state === 'restoring') {
                el.statusDot.classList.add('busy');
                el.pillDot.classList.add('busy');
                el.statusText.textContent = 'Restaurando dados...';
                el.pillText.textContent = 'Restaurando...';
                return;
            }

            if (count > 0) {
                el.statusDot.classList.add('saved');
                el.pillDot.classList.add('saved');
                const timeStr = formatTime(draft.savedAt);
                el.statusText.textContent = timeStr ? `Salvo às ${timeStr}` : 'Rascunho salvo';
                el.pillText.textContent = `AutoSave (${count})`;
                el.metaAluno.textContent = draft.alunoNome
                    ? `Aluno: ${draft.alunoNome}${draft.alunoCpf ? ` (${draft.alunoCpf})` : ''}`
                    : 'Aluno: (nome ainda não preenchido)';
                el.metaCount.textContent = `${count} campo(s) pronto(s) para restaurar`;
            } else {
                el.statusText.textContent = 'Aguardando preenchimento';
                el.pillText.textContent = 'AutoSave (0)';
                el.metaAluno.textContent = 'Nenhum rascunho salvo nesta aba';
                el.metaCount.textContent = '';
            }
        },

        setProgress(active, current = 0, total = 1, label = '') {
            const el = this.elements;
            if (!el.progressWrap) return;
            if (!active) {
                el.progressWrap.classList.remove('active');
                el.progressFill.style.width = '0%';
                return;
            }
            el.progressWrap.classList.add('active');
            const pct = total > 0 ? Math.round((current / total) * 100) : 0;
            el.progressFill.style.width = `${pct}%`;
            el.progressLabel.textContent = label || `Processando (${pct}%)...`;
        },

        showFeedback(kind, message, withReportLink = false, onOpenReport = null) {
            const fb = this.elements.feedback;
            if (!fb) return;
            fb.className = `sgas-feedback ${kind}`;
            fb.innerHTML = escapeHtml(message);
            if (withReportLink && typeof onOpenReport === 'function') {
                const link = document.createElement('span');
                link.className = 'sgas-feedback-link';
                link.textContent = 'Ver detalhes';
                link.addEventListener('click', onOpenReport);
                fb.appendChild(link);
            }
        },

        clearFeedback() {
            const fb = this.elements.feedback;
            if (!fb) return;
            fb.className = 'sgas-feedback';
            fb.textContent = '';
        },

        openModal(draft, backup, report, onRecoverBackup) {
            const el = this.elements;
            el.modalTitle.textContent = report
                ? `Relatório e Campos Salvos (${report.restored}/${report.total})`
                : `Campos Salvos (${draft?.fieldCount || 0})`;

            const body = el.modalBody;
            body.innerHTML = '';

            if (backup && backup.fieldCount > 0) {
                const banner = document.createElement('div');
                banner.className = 'sgas-backup-banner';
                banner.innerHTML = `
                    <div>
                        <strong>Backup de emergência disponível:</strong>
                        ${escapeHtml(backup.alunoNome || 'Sem nome')} (${backup.fieldCount} campos, salvo às ${escapeHtml(formatTime(backup.savedAt))})
                    </div>
                `;
                const btnRecover = document.createElement('button');
                btnRecover.type = 'button';
                btnRecover.className = 'sgas-btn-sec';
                btnRecover.textContent = 'Recuperar backup anterior';
                btnRecover.addEventListener('click', () => {
                    onRecoverBackup();
                });
                banner.appendChild(btnRecover);
                body.appendChild(banner);
            }

            if (!draft || !draft.fields || draft.fields.length === 0) {
                const emptyMsg = document.createElement('p');
                emptyMsg.textContent = 'Não há campos salvos no rascunho atual desta aba.';
                body.appendChild(emptyMsg);
                el.modal.classList.add('open');
                return;
            }

            const pendingMap = new Map();
            if (report && Array.isArray(report.pending)) {
                for (const p of report.pending) {
                    pendingMap.set(p.key, p);
                }
            }

            const table = document.createElement('table');
            table.className = 'sgas-table';
            table.innerHTML = `
                <thead>
                    <tr>
                        <th>Campo</th>
                        <th>Valor Salvo</th>
                        ${report ? '<th>Status</th>' : ''}
                        <th>Ação</th>
                    </tr>
                </thead>
                <tbody></tbody>
            `;
            const tbody = table.querySelector('tbody');

            for (const field of draft.fields) {
                const tr = document.createElement('tr');
                const displayValue = field.type === 'checkbox'
                    ? 'Marcado'
                    : field.selectedText
                        ? `${field.selectedText} [${field.value}]`
                        : String(field.value ?? '');

                const pendingInfo = pendingMap.get(field.key);
                const statusTd = report
                    ? `<td>${
                          pendingInfo
                              ? `<span class="sgas-tag-warn" title="${escapeHtml(pendingInfo.reason)}">Pendente</span>`
                              : `<span class="sgas-tag-ok">Restaurado</span>`
                      }</td>`
                    : '';

                tr.innerHTML = `
                    <td><strong>${escapeHtml(field.label || field.key)}</strong><br><span style="color:#64748b;font-size:10px">${escapeHtml(field.id || field.name)}</span></td>
                    <td>${escapeHtml(displayValue)}</td>
                    ${statusTd}
                    <td></td>
                `;

                const copyBtn = document.createElement('button');
                copyBtn.type = 'button';
                copyBtn.className = 'sgas-copy-btn';
                copyBtn.textContent = 'Copiar';
                copyBtn.addEventListener('click', async () => {
                    const textToCopy = field.selectedText || String(field.value ?? '');
                    try {
                        if (navigator.clipboard && navigator.clipboard.writeText) {
                            await navigator.clipboard.writeText(textToCopy);
                        }
                        copyBtn.textContent = 'Copiado!';
                        setTimeout(() => { copyBtn.textContent = 'Copiar'; }, 1200);
                    } catch (_) {
                        copyBtn.textContent = 'Erro';
                    }
                });
                tr.lastElementChild.appendChild(copyBtn);
                tbody.appendChild(tr);
            }

            body.appendChild(table);
            el.modal.classList.add('open');
        },

        closeModal() {
            if (this.elements.modal) {
                this.elements.modal.classList.remove('open');
            }
        }
    };

    // =========================================================================
    // 7. CONTROLADOR PRINCIPAL (AUTO-SAVE SEGURO + ORQUESTRAÇÃO)
    // =========================================================================
    function createController() {
        const tabContext = getTabContext();
        const state = {
            isRestoring: false,
            hasRestoredInSession: false,
            hasUserEdited: false,
            backupCreatedThisSession: false,
            debounceTimer: null,
            lastReport: null
        };

        function persistNow() {
            if (state.isRestoring) return null;
            const snapshot = FormCapture.captureSnapshot(tabContext);
            if (snapshot.fields.length === 0) {
                // Proteção absoluta: nunca sobrescrever rascunho existente com tela vazia
                return StorageManager.loadDraft(tabContext.tabKey);
            }

            if (!state.hasRestoredInSession && !state.backupCreatedThisSession) {
                const existing = StorageManager.loadDraft(tabContext.tabKey);
                if (existing && existing.fieldCount >= CONFIG.minBackupFields) {
                    StorageManager.saveBackup(tabContext.tabKey, existing);
                }
                state.backupCreatedThisSession = true;
            }

            StorageManager.saveDraft(tabContext.tabKey, snapshot);
            UI.updateStatus(snapshot, 'idle');
            return snapshot;
        }

        function scheduleSave() {
            if (state.isRestoring) return;
            state.hasUserEdited = true;
            if (state.debounceTimer) clearTimeout(state.debounceTimer);
            state.debounceTimer = setTimeout(() => {
                state.debounceTimer = null;
                persistNow();
            }, CONFIG.debounceMs);
        }

        function handleFormInteraction(evt) {
            if (state.isRestoring) return;
            const target = evt.target;
            if (!FormCapture.isTrackableField(target)) return;
            scheduleSave();
        }

        function flushBeforeLeave() {
            if (state.hasUserEdited && !state.isRestoring) {
                if (state.debounceTimer) {
                    clearTimeout(state.debounceTimer);
                    state.debounceTimer = null;
                }
                persistNow();
            }
        }

        function getActiveDraftForTab() {
            const ownDraft = StorageManager.loadDraft(tabContext.tabKey);
            if (tabContext.tabKey !== 'validacao') {
                return ownDraft;
            }
            const pessoalDraft = StorageManager.loadDraft('pessoal');
            const derived = FormCapture.buildValidacaoDraftFromPessoal(pessoalDraft);
            if (!ownDraft) return derived;
            if (!derived) return ownDraft;
            const ownTime = new Date(ownDraft.savedAt || 0).getTime();
            const pessoalTime = new Date(pessoalDraft.savedAt || 0).getTime();
            return pessoalTime > ownTime ? derived : ownDraft;
        }

        async function handleRestore() {
            const draft = getActiveDraftForTab();
            if (!draft || draft.fieldCount === 0) return;

            state.isRestoring = true;
            UI.clearFeedback();
            UI.updateStatus(draft, 'restoring');
            UI.setProgress(true, 0, draft.fieldCount * 2, 'Iniciando restauração...');

            try {
                const report = await FormRestorer.restore(draft, (cur, tot, msg) => {
                    UI.setProgress(true, cur, tot, msg);
                });
                state.lastReport = report;
                state.hasRestoredInSession = true;
                UI.setProgress(false);
                UI.updateStatus(draft, 'idle');

                if (report.pending.length === 0) {
                    UI.showFeedback('ok', `Restaurado: ${report.restored}/${report.total} campos.`, true, handleInspect);
                } else {
                    UI.showFeedback(
                        'warn',
                        `Restaurado: ${report.restored}/${report.total} (${report.pending.length} pendente(s)).`,
                        true,
                        handleInspect
                    );
                }
            } catch (err) {
                console.error('[SGAS] Erro na restauração:', err);
                UI.setProgress(false);
                UI.updateStatus(draft, 'idle');
                UI.showFeedback('err', 'Erro ao restaurar dados. Veja os campos manualmente.', true, handleInspect);
            } finally {
                state.isRestoring = false;
            }
        }

        function handleSaveNow() {
            const snapshot = FormCapture.captureSnapshot(tabContext);
            if (snapshot.fields.length === 0) {
                UI.showFeedback('warn', 'Nenhum campo preenchido na tela para salvar.');
                return;
            }
            state.hasUserEdited = true;
            const saved = persistNow();
            UI.showFeedback('ok', `Salvo manualmente (${saved.fieldCount} campos).`);
        }

        function handleClear() {
            const draft = StorageManager.loadDraft(tabContext.tabKey);
            if (!draft) return;
            const confirmed = window.confirm(
                `Deseja realmente limpar o rascunho salvo de ${tabContext.tabLabel} (${draft.fieldCount} campos)?`
            );
            if (!confirmed) return;
            StorageManager.clearDraft(tabContext.tabKey);
            state.lastReport = null;
            UI.clearFeedback();
            UI.updateStatus(null, 'idle');
        }

        function handleInspect() {
            const draft = getActiveDraftForTab();
            const backup = StorageManager.loadBackup(tabContext.tabKey);
            UI.openModal(draft, backup, state.lastReport, () => {
                const bkp = StorageManager.loadBackup(tabContext.tabKey);
                if (!bkp) return;
                StorageManager.saveDraft(tabContext.tabKey, bkp);
                StorageManager.clearBackup(tabContext.tabKey);
                state.lastReport = null;
                UI.updateStatus(bkp, 'idle');
                UI.closeModal();
                UI.showFeedback('ok', `Backup recuperado (${bkp.fieldCount} campos). Clique em Restaurar Dados.`);
            });
        }

        function init() {
            if (FormCapture.isReadOnlyDisplayMode()) {
                return false;
            }

            UI.mount(tabContext, {
                onRestore: handleRestore,
                onSaveNow: handleSaveNow,
                onInspect: handleInspect,
                onClear: handleClear
            });

            const existingDraft = getActiveDraftForTab();
            UI.updateStatus(existingDraft, 'idle');

            const formRoot = FormCapture.getFormRoot() || document;
            formRoot.addEventListener('input', handleFormInteraction, true);
            formRoot.addEventListener('change', handleFormInteraction, true);

            window.addEventListener('beforeunload', flushBeforeLeave);
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') flushBeforeLeave();
            });

            return true;
        }

        return {
            init,
            persistNow,
            handleRestore,
            state,
            tabContext
        };
    }

    // Hook exclusivo para testes automatizados em Node.js
    if (typeof window !== 'undefined' && window.__SGAS_TEST_MODE__) {
        window.__SGAS_INTERNALS__ = {
            CONFIG,
            StorageManager,
            GeneXusBridge,
            FormCapture,
            FormRestorer,
            UI,
            createController
        };
        return;
    }

    // Inicialização no navegador (Tampermonkey)
    // Se a página carregar o formulário dinamicamente (ex: dentro de hwmconaluno.aspx),
    // tenta inicializar imediatamente e observa mudanças no DOM até montar.
    function boot() {
        const controller = createController();
        if (controller.init()) return;

        let attempts = 0;
        const timer = setInterval(() => {
            attempts++;
            const retryCtrl = createController();
            if (retryCtrl.init() || attempts >= 60) {
                clearInterval(timer);
            }
        }, 1000);
    }

    boot();
})();
