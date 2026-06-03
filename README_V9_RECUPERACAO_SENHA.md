# VR-VENDAS v9 - Recuperação e troca de senha

Esta versão adiciona o fluxo completo de senha no VR-VENDAS.

## O que entrou

- Link **Esqueci minha senha** na tela de login.
- Envio de e-mail de recuperação pelo Supabase Auth.
- Redirecionamento para o próprio app web após clicar no link do e-mail.
- Tela para criar a nova senha após recuperação.
- Nova aba **Conta**.
- Opção **Trocar minha senha** para usuário logado.
- Opção de reenviar recuperação para o e-mail do usuário logado.

## Configuração importante no Supabase

No painel do Supabase, vá em:

```text
Authentication > URL Configuration
```

Configure:

```text
Site URL: https://SEU-SITE.netlify.app
```

E em **Additional Redirect URLs**, adicione também:

```text
https://SEU-SITE.netlify.app
http://localhost:8081
http://localhost:19006
```

Use a URL real do seu Netlify. O localhost serve apenas para testes locais.

## Netlify

As configurações continuam iguais:

```text
Build command: npm run build
Publish directory: dist
```

Variáveis necessárias:

```text
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY
```

## Banco de dados

Não precisa rodar SQL novo para esta versão. A melhoria usa somente o Supabase Auth.
