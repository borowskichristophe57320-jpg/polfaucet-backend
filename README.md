# PolFaucet Backend API

Backend API pour PolFaucet - Plateforme de distribution de tokens POL.

## Installation

```bash
npm install
```

## Configuration

Créez un fichier `.env` basé sur `.env.example` :

```bash
cp .env.example .env
```

Configurez les variables d'environnement :

```env
DATABASE_URL=mysql://user:password@host:3306/polfaucet
JWT_SECRET=your-secret-key-here
PORT=3000
NODE_ENV=production
```

## Développement

```bash
npm run dev
```

## Build

```bash
npm run build
```

## Démarrage

```bash
npm start
```

## Déploiement

### Railway (Recommandé)

1. Poussez votre code sur GitHub
2. Connectez-vous à Railway.app
3. Créez un nouveau projet
4. Sélectionnez votre repo GitHub
5. Configurez les variables d'environnement
6. Déployez !

### Render

1. Connectez-vous à Render.com
2. Créez un nouveau service Web
3. Sélectionnez votre repo GitHub
4. Configurez les variables d'environnement
5. Déployez !

### Docker

```bash
docker build -t polfaucet-api .
docker run -p 3000:3000 --env-file .env polfaucet-api
```

## API Endpoints

- `GET /health` - Health check
- `POST /api/trpc` - tRPC API endpoint

## Base de données

Exécutez les migrations :

```bash
npm run db:push
```

## Licence

MIT
