# 🎵 wMusicSort - Spotify AI Playlist Sorter

<div align="center">

**Classifiez automatiquement votre bibliothèque musicale Spotify par genres avec l'intelligence artificielle**

[![AdonisJS](https://img.shields.io/badge/Backend-AdonisJS-5A45FF?style=flat&logo=adonisjs)](https://adonisjs.com/)
[![Nuxt](https://img.shields.io/badge/Frontend-Nuxt%204-00DC82?style=flat&logo=nuxt.js)](https://nuxt.com/)
[![Spotify](https://img.shields.io/badge/API-Spotify-1DB954?style=flat&logo=spotify)](https://developer.spotify.com/)
[![Google AI](https://img.shields.io/badge/AI-Gemini-4285F4?style=flat&logo=google)](https://ai.google.dev/)

</div>

---

## 📖 Description

**wMusicSort** est une application web full-stack qui permet aux utilisateurs de Spotify de classifier automatiquement leurs morceaux musicaux en utilisant l'intelligence artificielle de Google Gemini. L'application analyse vos playlists et organise vos morceaux en créant de nouvelles playlists par genre musical.

### ✨ Fonctionnalités principales

- 🔐 **Authentification sécurisée** : Système d'inscription/connexion avec gestion des sessions
- 🎧 **Intégration Spotify** : Connexion OAuth avec votre compte Spotify
- 📚 **Gestion des playlists** : Visualisation de vos playlists et morceaux
- 🤖 **Classification IA** : Analyse automatique des genres musicaux via Google Gemini
- 🎶 **Création des playlists** : Une playlist par catégorie dans YouTube Music
- 🎨 **Interface moderne** : UI réactive et intuitive avec Nuxt UI

---

## 🏗️ Architecture

Le projet est structuré en monorepo avec deux applications principales :

```
wMusicSortWebSite/
├── backend/          # API REST (AdonisJS v7)
├── frontend/         # Interface utilisateur (Nuxt 4)
├── bruno_test/       # Collection de tests API (Bruno)
├── deploy/           # Mise en ligne sur un Raspberry Pi (Docker, HTTPS, sauvegardes)
└── .dev/             # Scripts pour setup l'environnement de dev

```

### 🔧 Stack Technique

#### Backend (AdonisJS)

- **Framework** : AdonisJS v7
- **Authentification** : @adonisjs/auth + @adonisjs/ally (OAuth Spotify)
- **Base de données** : PostgreSQL avec Lucid ORM
- **Cache** : Redis
- **IA** : Google Generative AI (Gemini)
- **APIs externes** : Spotify Web API
- **Validation** : VineJS

#### Frontend (Nuxt)

- **Framework** : Nuxt 4 avec TypeScript
- **UI** : Nuxt UI (basé sur Tailwind CSS)
- **State Management** : Pinia
- **Validation** : Zod
- **Icônes** : Lucide Icons

---

## 🚀 Installation

### Prérequis

- Node.js >= 24.x
- Git
- Docker (Docker Desktop sous Windows et macOS), qui fournit PostgreSQL 19 et Redis ; sinon PostgreSQL >= 14 et Redis installés localement
- npm
- Un compte [Spotify Developer](https://developer.spotify.com/)
- Une clé API [Google AI Studio](https://ai.google.dev/)

### 1. Cloner le repository

```bash
git clone <repository-url>
cd wMusicSortWebSite
```

### 2. Configuration initiale

Les mêmes commandes fonctionnent sous Windows (PowerShell ou cmd), Linux et macOS. Docker doit être démarré (sous Windows et macOS : Docker Desktop).

```bash
# À la racine du projet
npm run setup
```

Cette commande :

1. vérifie Node.js, Git et Docker, et indique comment installer ce qui manque (elle n'installe aucun logiciel système) ;
2. installe les dépendances npm (racine, backend, frontend) ;
3. crée `backend/.env` à partir de `backend/.env.example` s'il n'existe pas, et génère `APP_KEY` si elle est vide ;
4. démarre PostgreSQL et Redis avec Docker, puis lance les migrations.

Pour faire uniquement les vérifications, sans rien modifier : `npm run setup -- --check`.

### 3. Variables d'environnement

Au premier lancement, remplissez `GEMINI_API_KEY` dans `backend/.env`, puis relancez `npm run setup` : les migrations ne peuvent pas s'exécuter tant qu'elle est vide.

```env
# Application
PORT=3333
HOST=127.0.0.1
NODE_ENV=development
APP_KEY=<générer-avec-node-ace-generate:key>
SESSION_DRIVER=redis

# Database
DB_HOST=127.0.0.1
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_DATABASE=wmusicsort

# Redis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=

# Spotify OAuth
SPOTIFY_CLIENT_ID=<votre-client-id>
SPOTIFY_CLIENT_SECRET=<votre-client-secret>
SPOTIFY_CALLBACK_URL=http://127.0.0.1:3333/spotify/callback

# YouTube Music (facultatif)
GOOGLE_CLIENT_ID=<votre-client-id-google>
GOOGLE_CLIENT_SECRET=<votre-client-secret-google>
GOOGLE_CALLBACK_URL=http://127.0.0.1:3333/youtube/callback
YOUTUBE_DAILY_WRITES=

# Google Gemini
GEMINI_API_KEY=<votre-clé-api-gemini>
```

Dans le [tableau de bord Spotify](https://developer.spotify.com/dashboard), déclarez exactement cette Redirect URI : `http://127.0.0.1:3333/spotify/callback` (Spotify n'accepte pas `localhost`).

Pour YouTube Music, activez « YouTube Data API v3 » dans un projet [Google Cloud](https://console.cloud.google.com/), créez un client OAuth de type « Application Web » et déclarez cette URI de redirection : `http://127.0.0.1:3333/youtube/callback`.

### 4. Lancement du projet

#### Option A : Lancement automatique (développement)

```bash
# À la racine du projet
npm run dev
```

Cette commande démarre PostgreSQL et Redis avec Docker, puis le backend et le frontend ensemble. Sans Docker, PostgreSQL et Redis doivent déjà tourner.

#### Option B : Lancement séparé

PostgreSQL et Redis doivent déjà tourner.

```bash
# Terminal 1 - Backend
npm run dev:backend

# Terminal 2 - Frontend
npm run dev:frontend
```

L'application sera accessible sur :

- **Frontend** : http://127.0.0.1:3000
- **Backend API** : http://127.0.0.1:3333

Utilisez bien `127.0.0.1` et non `localhost`, sinon les requêtes vers l'API sont bloquées (CORS).

---

## 🌍 Mise en ligne

Le site peut tourner gratuitement sur un Raspberry Pi, chez toi : [deploy/README.md](deploy/README.md)

---

## 📚 Documentation API

### Authentification

#### Endpoints publics

- `GET /auth/registration` - Savoir si l'inscription demande un code d'invitation (`{ inviteRequired }`)
- `POST /auth/register` - Créer un compte (body : `{ username, email, password, inviteCode }`)
- `POST /auth/login` - Se connecter

#### Endpoints protégés

- `GET /auth/user_data` - Récupérer les données de l'utilisateur
- `PUT /auth/user_data` - Modifier son profil (body : `{ username, email, currentPassword }`, mot de passe requis seulement si l'email change)
- `PUT /auth/password` - Changer de mot de passe et déconnecter ses autres appareils (body : `{ currentPassword, newPassword }`)
- `POST /auth/logout` - Se déconnecter
- `POST /auth/logout_all` - Se déconnecter de tous ses appareils
- `DELETE /auth/delete_user` - Supprimer son compte (body : `{ currentPassword }`)

### Intégration Spotify

Tous les endpoints nécessitent une authentification :

- `GET /spotify/link` - Initier la connexion OAuth Spotify
- `GET /spotify/callback` - Callback OAuth Spotify
- `GET /spotify/status` - Vérifier le statut de la connexion
- `POST /spotify/logout` - Déconnecter Spotify
- `GET /spotify/playlists` - Récupérer les playlists de l'utilisateur
- `GET /spotify/tracks/:playlistId` - Récupérer les morceaux d'une playlist

### Intégration YouTube Music

Mêmes endpoints que Spotify, avec le préfixe `/youtube` (`/youtube/link`, `/youtube/playlists`, etc.). La connexion se fait en lecture seule ; `GET /youtube/link?acces=creation` demande en plus le droit de créer des playlists.

- `GET /youtube/quota` - Nombre d'ajouts encore possibles aujourd'hui (`{ remaining, resetAt }`)
- `POST /youtube/playlists` - Créer une playlist privée (body : `{ name }`)
- `POST /youtube/playlists/:playlistId/tracks` - Ranger jusqu'à 10 morceaux dans une playlist (body : `{ trackIds }`)

L'API YouTube accorde 10 000 unités par jour à l'application, tous utilisateurs réunis, et chaque playlist créée ou morceau ajouté en coûte 50. L'application s'arrête donc à 190 ajouts par jour, et la création reprend après la remise à zéro (minuit en Californie). Si Google relève votre quota, augmentez `YOUTUBE_DAILY_WRITES` dans `backend/.env`.

### Intelligence Artificielle

- `POST /ai/class` - Classer des morceaux dans des catégories avec Gemini (body : `{ tracks, categories }`, 50 morceaux au plus)

---

## 🧪 Tests

Les tests du backend utilisent de vrais PostgreSQL et Redis (ceux de `npm run dev`), et de faux services Google. Ils créent leur propre base, `wmusicsort_test`, et ne touchent pas à la vôtre :

```bash
npm test
```

GitHub les relance à chaque push sur `main` et `dev`, avec la vérification des types et les builds (`.github/workflows/ci.yml`).

Le projet inclut aussi une collection de tests API avec Bruno :

```bash
# Les tests sont disponibles dans le dossier bruno_test/
# Utilisez Bruno CLI ou l'application Bruno pour les exécuter
```

Collections disponibles :

- Authentication (Register, Login, Logout, User data)
- Spotify (Link, Callback, Status, Playlists, Tracks)
- AI (Test Gemini)

---

## 🔐 Sécurité

- Les mots de passe sont hachés avec scrypt (8 caractères minimum)
- Les sessions sont stockées dans Redis ; le navigateur ne garde que leur identifiant, dans un cookie HTTP-only
- Les tokens OAuth sont chiffrés en base avec `APP_KEY` ; ceux de Google sont révoqués à la déconnexion
- Les requêtes sont limitées (`backend/start/limiter.ts`) : connexion, inscription, mot de passe, tri par l'IA et YouTube. Au-delà, la réponse est 429
- Les appels à Gemini sont limités à 500 par jour pour tout le site (`GEMINI_DAILY_REQUESTS`)
- L'inscription peut demander un code d'invitation (`INVITE_CODE`)
- Les titres et leurs scores sont effacés après 30 jours sans nouveau tri, comme l'exige YouTube (`data_retention_service.ts`)
- CORS configuré pour autoriser uniquement le frontend
- Middleware d'authentification sur toutes les routes sensibles

---

## 🤝 Contribution

Les contributions sont les bienvenues ! N'hésitez pas à :

1. Fork le projet
2. Créer une branche (`git checkout -b feature/AmazingFeature`)
3. Commit vos changements (`git commit -m 'Add some AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

---

## 📝 Scripts disponibles

### Racine du projet

```bash
npm run setup          # Configuration initiale du projet
npm run dev            # Lancer backend + frontend en parallèle
npm run dev:backend    # Lancer uniquement le backend
npm run dev:frontend   # Lancer uniquement le frontend
npm test               # Lancer les tests du backend
npm run db:refresh     # Réinitialiser la base de données
```

### Backend

```bash
npm run dev           # Mode développement avec HMR
npm run build         # Build pour production
npm start             # Démarrer en production
npm test              # Lancer les tests
npm run lint          # Vérifier le code
npm run format        # Formatter le code
npm run typecheck     # Vérifier les types TypeScript
```

### Frontend

```bash
pnpm dev              # Mode développement
pnpm build            # Build pour production
pnpm preview          # Prévisualiser le build
pnpm lint             # Vérifier le code
pnpm typecheck        # Vérifier les types TypeScript
```

---

## 📄 Licence

Ce projet est un projet personnel éducatif.

---

## 👤 Auteur

**Werenn**

---

## 🙏 Remerciements

- [AdonisJS](https://adonisjs.com/) pour le framework backend
- [Nuxt](https://nuxt.com/) pour le framework frontend
- [Spotify](https://developer.spotify.com/) pour leur API Web
- [Google](https://ai.google.dev/) pour l'API Gemini
- [Nuxt UI](https://ui.nuxt.com/) pour les composants UI

---

<div align="center">

**Fait avec ❤️ pour organiser votre musique**

</div>
