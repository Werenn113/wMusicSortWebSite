import z from "zod";

/**
 * Schéma de validation Zod pour le formulaire de connexion.
 * 
 * Valide les données d'authentification de l'utilisateur.
 * 
 * @property email - Adresse email valide (validation automatique)
 * @property password - Mot de passe requis
 */
export const loginSchema = z.object({
    email: z.email("Adresse e-mail invalide"),
    password: z.string("Le mot de passe est obligatoire").min(1, "Le mot de passe est obligatoire")
})

/**
 * Schéma de validation Zod pour le formulaire d'enregistrement.
 * 
 * Valide les données d'inscription d'un nouvel utilisateur.
 * 
 * @property email - Adresse email valide
 * @property username - Nom d'utilisateur (3-50 caractères)
 * @property password - Mot de passe (8 caractères minimum)
 * @property confirmPassword - Même mot de passe, saisi une deuxième fois
 * @property inviteCode - Code d'invitation, vérifié par le backend s'il en demande un
 */
export const registerSchema = z.object({
    email: z.email("Adresse e-mail invalide"),
    username: z.string("Le nom d'utilisateur est obligatoire").min(3, "3 caractères minimum").max(50, "50 caractères maximum"),
    password: z.string("Le mot de passe est obligatoire").min(8, "8 caractères minimum"),
    confirmPassword: z.string("Confirme ton mot de passe"),
    inviteCode: z.string().optional()
}).refine((datas) => datas.password === datas.confirmPassword, {
    message: "Les deux mots de passe sont différents",
    path: ["confirmPassword"]
})

/**
 * Schéma de validation Zod pour la modification du profil.
 * 
 * @property username - Nom d'utilisateur (3-50 caractères)
 * @property email - Adresse email valide
 * @property currentPassword - Mot de passe actuel, demandé par le backend si l'email change
 */
export const profileSchema = z.object({
    username: z.string("Le nom d'utilisateur est obligatoire").trim().min(3, "3 caractères minimum").max(50, "50 caractères maximum"),
    email: z.email("Adresse e-mail invalide"),
    currentPassword: z.string().optional()
})

/**
 * Schéma de validation Zod pour le changement de mot de passe.
 * 
 * @property currentPassword - Mot de passe actuel
 * @property newPassword - Nouveau mot de passe (8 caractères minimum)
 * @property confirmPassword - Nouveau mot de passe, saisi une deuxième fois
 */
export const passwordSchema = z.object({
    currentPassword: z.string("Le mot de passe actuel est obligatoire").min(1, "Le mot de passe actuel est obligatoire"),
    newPassword: z.string("Le nouveau mot de passe est obligatoire").min(8, "8 caractères minimum"),
    confirmPassword: z.string("Confirme ton nouveau mot de passe")
}).refine((datas) => datas.newPassword === datas.confirmPassword, {
    message: "Les deux mots de passe sont différents",
    path: ["confirmPassword"]
})

/**
 * Schéma de validation Zod pour la suppression du compte.
 * 
 * @property currentPassword - Mot de passe actuel, pour confirmer
 */
export const deleteAccountSchema = z.object({
    currentPassword: z.string("Le mot de passe est obligatoire").min(1, "Le mot de passe est obligatoire")
})

/** Type TypeScript inféré du schéma de connexion */
export type LoginSchema = z.infer<typeof loginSchema>

/** Type TypeScript inféré du schéma d'enregistrement */
export type RegisterSchema = z.infer<typeof registerSchema>

/** Type TypeScript inféré du schéma de profil */
export type ProfileSchema = z.infer<typeof profileSchema>

/** Type TypeScript inféré du schéma de changement de mot de passe */
export type PasswordSchema = z.infer<typeof passwordSchema>

/** Type TypeScript inféré du schéma de suppression du compte */
export type DeleteAccountSchema = z.infer<typeof deleteAccountSchema>
