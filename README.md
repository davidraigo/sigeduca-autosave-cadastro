# SIGEDUCA - AutoSave Cadastro de Aluno

Userscript para Tampermonkey criado por **[@davidraigo](https://github.com/davidraigo)** para evitar perda de dados durante quedas, erros 500, timeouts ou expiração de sessão no cadastro de alunos do **SIGEDUCA-MT**.

## Telas atendidas
- **Tela inicial de pré-cadastro:** Cadastro do Aluno - Validação (reaproveita automaticamente dados salvos da aba Dados Pessoais)
- **Aba 1 — Dados Pessoais:** `hwtmgedaluno.aspx`
- **Aba 2 — Dados Sociais:** `hwtmgedaluno1.aspx`

Cada tela mantém seu próprio rascunho isolado no armazenamento interno do Tampermonkey (`GM_setValue` / `GM_getValue`), sem precisar criar ou selecionar nenhuma pasta no computador. Em telas abertas em modo somente consulta (`DSP`), o script não interfere.

## Instalação rápida no Tampermonkey
1. Instale a extensão **Tampermonkey** no Chrome ou Edge.
2. Clique diretamente no link de instalação abaixo (o Tampermonkey abrirá a tela de instalação automaticamente):
   - **[Instalar SIGEDUCA - AutoSave Cadastro de Aluno](https://raw.githubusercontent.com/davidraigo/sigeduca-autosave-cadastro/main/SIGEDUCA-AutoSave-Cadastro-Aluno.user.js)**
3. *(Alternativa manual)* Abra o Tampermonkey → **Criar novo script...**, cole o conteúdo de [`SIGEDUCA-AutoSave-Cadastro-Aluno.user.js`](./SIGEDUCA-AutoSave-Cadastro-Aluno.user.js) e salve com `Ctrl + S`.

## Como usar no dia a dia
1. Ao abrir o cadastro de um aluno (Validação, Dados Pessoais ou Dados Sociais), o painel flutuante **AutoSave** aparece no canto inferior direito (pode ser arrastado e minimizado).
2. Conforme você digita ou seleciona opções, o script salva automaticamente em segundo plano.
3. **Se o SIGEDUCA cair ou travar:**
   - Recarregue a página ou reabra o cadastro do aluno.
   - O painel preserva o rascunho salvo (nunca sobrescreve com a tela vazia).
   - Clique em **Restaurar Dados**.
   - O script restaura em fases compatíveis com o AJAX do GeneXus (CEP, UF, Nacionalidade, Distribuidora, radios/checkboxes, municípios, textos e consolidação automática pós-AJAX).
4. Ao concluir o cadastro com sucesso, clique em **Limpar** quando quiser iniciar outro aluno sem o rascunho anterior (o script nunca apaga o rascunho automaticamente ao clicar em Confirmar).

## Recursos de segurança
- **Sem pasta local / zero configuração:** usa exclusivamente o armazenamento interno do Tampermonkey no navegador de cada usuário.
- **Backup de emergência (1 nível):** se você começar a digitar um novo aluno numa tela vazia antes de restaurar um rascunho anterior (3+ campos), o rascunho anterior é guardado automaticamente como backup recuperável.
- **Limitação do navegador:** campos de anexo/foto (`input[type="file"]`) não podem ser preenchidos por scripts por restrição de segurança dos navegadores.

## Licença
MIT
