# Instruções do projeto

- Explique decisões técnicas em português e mantenha a implementação legível para quem está aprendendo.
- Trabalhe em branches pequenas; abra PR para revisão antes de integrar à main.
- Não altere a identidade visual, tecnologias principais ou escopo de versão sem discutir mudanças relevantes.
- Use APIs atuais do Electron. Mantenha conteúdo remoto em WebContentsView isolada, com sandbox, webSecurity e nodeIntegration desativado.
- Nunca exponha APIs Node ou IPC genérico a páginas externas; valide entradas e remetentes.
- Não inclua credenciais nem dados pessoais no repositório.
- Execute typecheck, testes e build. Relate o que não foi possível testar.
- Não publique instaladores nem modifique permissões do repositório sem autorização.
