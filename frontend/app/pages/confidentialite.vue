<!--
  Page de confidentialité et mentions légales.
  
  Exigée par Google et par les règles de l'API YouTube. Si les données gardées,
  leur durée ou les services utilisés changent, cette page doit changer aussi.
  
  L'adresse de contact et l'hébergeur viennent de la configuration (nuxt.config.ts).
-->
<script setup lang="ts">
const { contactEmail, hostingProvider } = useRuntimeConfig().public;

useHead({ title: "Confidentialité" });
</script>

<template>
  <div class="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
    <h1 class="font-display text-4xl leading-none sm:text-5xl">Confidentialité</h1>
    <p class="mt-4 text-lg">
      wMusicSort garde le minimum pour trier tes playlists. Il n’y a ni publicité,
      ni mesure d’audience, et tes données ne sont pas vendues.
    </p>

    <div class="legal mt-10 space-y-10">
      <section>
        <h2>Ce que le site garde</h2>
        <ul>
          <li>
            <strong>Ton compte</strong> : ton nom d’utilisateur, ton e-mail et ton mot de
            passe, qui est haché, donc illisible. Ils sont gardés jusqu’à la suppression du
            compte.
          </li>
          <li>
            <strong>La liaison avec YouTube</strong> : l’identifiant de ton compte Google et les
            clés d’accès données par Google, chiffrées. Elles sont gardées jusqu’à ce que
            tu déconnectes YouTube Music.
          </li>
          <li>
            <strong>Les titres triés</strong> : le nom, l’artiste et les scores donnés par l’IA,
            sans lien avec ton compte. Ils sont effacés au bout de 30 jours sans nouveau tri.
          </li>
          <li>
            <strong>Des données techniques</strong> : ton adresse IP, le temps de bloquer les
            essais de connexion trop nombreux.
          </li>
          <li>
            <strong>Des sauvegardes</strong> de la base, effacées au bout de 7 jours.
          </li>
        </ul>
      </section>

      <section>
        <h2>YouTube</h2>
        <p>
          wMusicSort utilise les services de l’API YouTube. En reliant ton compte, tu acceptes
          les
          <a href="https://www.youtube.com/t/terms">conditions d’utilisation de YouTube</a>, et
          les
          <a href="https://policies.google.com/privacy">règles de confidentialité de Google</a>
          s’appliquent.
        </p>
        <p>
          Le site lit tes playlists et leurs titres pour les afficher et les trier. Il ne crée des
          playlists que si tu l’autorises, et ne modifie pas celles que tu as déjà.
        </p>
        <p>
          Tu peux retirer cet accès à tout moment, depuis le
          <NuxtLink to="/dashboard">tableau de bord</NuxtLink> ou depuis les
          <a href="https://myaccount.google.com/connections">paramètres de ton compte Google</a>.
        </p>
      </section>

      <section>
        <h2>L’IA</h2>
        <p>
          Pour être triés, le nom des titres, leurs artistes et tes catégories sont envoyés à
          Google Gemini. Ton nom, ton e-mail et ton compte Google ne le sont pas. Les scores
          viennent de l’IA, pas de YouTube.
        </p>
      </section>

      <section>
        <h2>Cookies et navigateur</h2>
        <p>
          Le site utilise seulement les cookies nécessaires à ta connexion. Tes catégories, ton thème et
          une création de playlists inachevée sont gardés dans ton navigateur.
        </p>
      </section>

      <section>
        <h2>Tes droits</h2>
        <p>
          Tu peux corriger tes données ou supprimer ton compte dans les
          <NuxtLink to="/options">options</NuxtLink>. La suppression est immédiate, et prend
          7 jours de plus pour les sauvegardes. Tu peux aussi demander une copie de tes données
          ou poser une question, et t’adresser à la
          <a href="https://www.cnil.fr">CNIL</a> en cas de problème.
        </p>
        <p v-if="contactEmail">
          Contact : <a :href="`mailto:${contactEmail}`">{{ contactEmail }}</a>
        </p>
      </section>

      <section>
        <h2>Mentions légales</h2>
        <p>
          wMusicSort est un projet personnel, sans but commercial. Il n’est affilié ni à YouTube,
          ni à Google.
        </p>
        <p v-if="hostingProvider">Hébergeur : {{ hostingProvider }}</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.legal h2 {
  font-family: var(--font-display);
  font-size: 1.5rem;
}

.legal p,
.legal ul {
  margin-top: 0.75rem;
}

.legal ul {
  list-style: disc;
  padding-left: 1.25rem;
}

.legal li + li {
  margin-top: 0.5rem;
}

.legal a {
  text-decoration: underline;
  text-underline-offset: 4px;
}
</style>
