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
    password: z.string("Le mot de passe est obligatoire")
})

/**
 * Schéma de validation Zod pour le formulaire d'enregistrement.
 * 
 * Valide les données d'inscription d'un nouvel utilisateur.
 * 
 * @property email - Adresse email valide
 * @property username - Nom d'utilisateur (3-50 caractères)
 * @property password - Mot de passe requis
 */
export const registerSchema = z.object({
    email: z.email("Adresse e-mail invalide"),
    username: z.string("Le nom d'utilisateur est obligatoire").min(3, "3 caractères minimum").max(50, "50 caractères maximum"),
    password: z.string("Le mot de passe est obligatoire")
})

/** Type TypeScript inféré du schéma de connexion */
export type LoginSchema = z.infer<typeof loginSchema>

/** Type TypeScript inféré du schéma d'enregistrement */
export type RegisterSchema = z.infer<typeof registerSchema>