# Handoff — SIGEDUCA AutoSave Cadastro de Aluno

## O que foi feito
- Criado o userscript Tampermonkey `SIGEDUCA-AutoSave-Cadastro-Aluno.user.js` (`v1.0.5`) para salvar automaticamente e restaurar em 1 clique os dados de cadastro de alunos no SIGEDUCA-MT após quedas do servidor.
- Suporte implementado para as 3 telas do fluxo de cadastro:
  1. **Cadastro do Aluno - Validação** (tela inicial de pré-cadastro, com reaproveitamento automático dos dados salvos da aba Dados Pessoais).
  2. **Dados Pessoais** (`hwtmgedaluno.aspx`).
  3. **Dados Sociais** (`hwtmgedaluno1.aspx`).
- Implementada restauração em 3 fases compatível com AJAX do GeneXus (CEP, UF, País, Nacionalidade, Distribuidora, radios/checkboxes na Fase 1; textos e selects dependentes na Fase 2; consolidação automática pós-AJAX em até 2 passadas na Fase 3 para evitar resets tardios).
- Interface flutuante compacta, arrastável e minimizável contendo **Restaurar Dados**, **Salvar Agora** e **Limpar** (botão *Ver Campos* removido a pedido do usuário, mantendo o modal acessível apenas pelo link de detalhes pós-restauração).

## Arquivos principais
- `SIGEDUCA-AutoSave-Cadastro-Aluno.user.js` — Userscript completo e autossuficiente (sem dependências externas, CSS embutido, armazenamento via `GM_setValue`/`GM_getValue`).
- `README.md` — Documentação de instalação rápida (incluindo link direto raw do GitHub) e uso no dia a dia.
- `.gitignore` — Proteção contra rastreamento de segredos, dependências e arquivos temporários.
- `.agents/HANDOFF.md` — Este documento de contexto para continuidade em outro computador.

## Decisões técnicas
- **Armazenamento:** `GM_setValue` / `GM_getValue` / `GM_deleteValue` (banco interno do Tampermonkey), garantindo zero configuração de pastas no PC do usuário e resistência a quedas, expiração de sessão e limpeza de cache.
- **Rascunho único por tela:** chaves `sgas_draft_validacao`, `sgas_draft_pessoal` e `sgas_draft_social`, com proteção contra sobrescrita por tela vazia e backup de emergência de 1 nível (`sgas_backup_*`).
- **Nunca limpar ao Confirmar:** o rascunho só é limpo manualmente pelo botão **Limpar**, pois quedas no SIGEDUCA frequentemente ocorrem no momento de confirmar.
- **Ativação (`@match`):** `/ged/*` em HTTP/HTTPS com filtro interno rigoroso por DOM para só montar o painel nas 3 telas editáveis de cadastro (ignorando modo `DSP` somente leitura).
- **Cabeçalho:** padronizado com `@author @davidraigo`, `@license MIT`, `@downloadURL` e `@updateURL` apontando para o repositório público `davidraigo/sigeduca-autosave-cadastro`.

## Próximos passos
- Testar no dia a dia a versão `v1.0.5` em produção com casos variados (especialmente CEP + Unidade Consumidora + Identidade + Aba Social).
- Caso surja algum campo específico do SIGEDUCA que ainda precise de tratamento especial de cascata, adicioná-lo em `isPhase1Field()` ou `KNOWN_LABELS`.

## Como rodar/testar
- **Validação de sintaxe:**
  ```powershell
  node --check "SIGEDUCA-AutoSave-Cadastro-Aluno.user.js"
  ```
- **Uso no navegador:** instalar o `.user.js` no Tampermonkey (Chrome/Edge) e abrir o cadastro de alunos no SIGEDUCA-MT.
