# Correção do erro `expo: command not found`

Esse erro acontece quando o `npm install` não termina. O pacote Expo fica ausente em `node_modules/.bin/expo`, então o build não encontra o comando.

## Rodar localmente

```bash
rm -rf node_modules
npm cache verify
npm install
npm run dev
```

Ou:

```bash
npm run web
```

## Build

```bash
npm run build
```

## Netlify

Build command:

```bash
npm run build
```

Publish directory:

```bash
dist
```

Variáveis obrigatórias:

```text
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY
```
