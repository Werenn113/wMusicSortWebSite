import User from "#models/user";
import { HttpContext } from "@adonisjs/core/http";
import vine from "@vinejs/vine";
import env from "#start/env";
import youtubeApi from "#services/youtube_api_service";
import { safeEqual } from "@adonisjs/core/helpers";
import { destroyUserSessions } from "#services/user_sessions_service";

/** Mot de passe actuel, demandé avant une action sensible */
const currentPasswordValidator = vine.compile(
    vine.object({ currentPassword: vine.string() })
)

/** Nom d'utilisateur et email, avec les mêmes règles qu'à l'inscription */
const profileValidator = vine.withMetaData<{ userId: number }>().compile(
    vine.object({
        username: vine.string().trim().minLength(3).maxLength(50),
        email: vine.string().trim().toLowerCase().email().maxLength(254).unique(async (db, value, field) => {
            const user = await db.from('users')
                .where('email', value)
                .whereNot('id', field.meta.userId)
                .first()
            return !user
        })
    })
)

/** Changement de mot de passe */
const passwordValidator = vine.compile(
    vine.object({
        currentPassword: vine.string(),
        newPassword: vine.string().minLength(8).maxLength(255)
    })
)

/**
 * Contrôleur responsable de l'authentification et de la gestion des utilisateurs
 * @class AuthController
 */
export default class AuthController {
    /**
     * Enregistre un nouvel utilisateur et le connecte automatiquement
     * @param {HttpContext} context - Contexte HTTP contenant request, response et auth
     * @returns {Promise<void>} JSON avec message de succès et données utilisateur
     * @throws {ValidationException} Si les données fournies sont invalides
     */
    async register({ request, response, auth, session }: HttpContext) {
        const validator = vine.compile(
            vine.object({
                username: vine.string().trim().minLength(3).maxLength(50),
                email: vine.string().trim().toLowerCase().email().maxLength(254).unique(async (db, value) => {
                    const user = await db.from('users').where('email', value).first()
                    return !user // returns true if email is available
                }),
                password: vine.string().minLength(8).maxLength(255)
            })
        )

        const inviteCode = env.get('INVITE_CODE')
        if (inviteCode && !safeEqual(String(request.input('inviteCode', '')).trim(), inviteCode)) {
            return response.unprocessableEntity({
                errors: [{ field: 'inviteCode', rule: 'inviteCode', message: "Code d'invitation incorrect" }]
            })
        }

        const payload = await request.validateUsing(validator)
        const user = await User.create(payload)

        await auth.use('web').login(user)
        // Relie la session au compte, pour pouvoir déconnecter tous ses appareils
        if (session.supportsTagging()) await session.tag(String(user.id))

        return response.status(201).json({
            message: 'User created and logged in successfully',
            user: {
                id: user.id,
                email: user.email,
                username: user.username
            }
        })
    }

    /**
     * Indique si l'inscription demande un code d'invitation
     * @param {HttpContext} context - Contexte HTTP contenant response
     * @returns {Promise<void>} JSON { inviteRequired: boolean }
     */
    async registration({ response }: HttpContext) {
        return response.status(200).json({ inviteRequired: Boolean(env.get('INVITE_CODE')) })
    }

    /**
     * Authentifie un utilisateur existant avec email et mot de passe
     * @param {HttpContext} context - Contexte HTTP contenant request, response et auth
     * @returns {Promise<void>} JSON avec message de succès et données utilisateur
     * @throws {InvalidCredentialsException} Si les identifiants sont incorrects
     */
    async login({ request, response, auth, session }: HttpContext) {
        const { email, password } = request.only(['email', 'password'])
        
        if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
            return response.badRequest({
                error: 'Email et mot de passe sont requis'
            })
        }
        
        const user = await User.verifyCredentials(email.trim().toLowerCase(), password)
        
        await auth.use('web').login(user)
        // Relie la session au compte, pour pouvoir déconnecter tous ses appareils
        if (session.supportsTagging()) await session.tag(String(user.id))

        return response.status(200).json({
            message: "User logged in successfully",
            user: {
                id: user.id,
                email: user.email,
                username: user.username
            }
        })
    }

    /**
     * Déconnecte l'utilisateur actuellement authentifié
     * @param {HttpContext} context - Contexte HTTP contenant response et auth
     * @returns {Promise<void>} JSON avec message de confirmation
     */
    async logout({ response, auth}: HttpContext) {
        await auth.use('web').logout()

        return response.status(200).json({
            message: "Logout successful"
        })
    }

    /**
     * Déconnecte l'utilisateur de tous ses appareils, y compris celui-ci
     * @param {HttpContext} context - Contexte HTTP contenant response et auth
     * @returns {Promise<void>} JSON avec message de confirmation
     */
    async logoutAll({ response, auth }: HttpContext) {
        await destroyUserSessions(auth.user!.id)
        await auth.use('web').logout()

        return response.status(200).json({
            message: "Logged out from all devices"
        })
    }

    /**
     * Supprime le compte de l'utilisateur actuellement authentifié
     * Demande son mot de passe et le déconnecte de tous ses appareils
     * Les comptes musicaux reliés sont supprimés avec lui (CASCADE)
     * @param {HttpContext} context - Contexte HTTP contenant request, response et auth
     * @returns {Promise<void>} JSON avec message de confirmation
     * @throws {ValidationException} Si le mot de passe est absent ou incorrect
     */
    async delete_user({ request, response, auth }: HttpContext) {
        const user = auth.user!
        const { currentPassword } = await request.validateUsing(currentPasswordValidator)
        await user.validatePassword(currentPassword, 'currentPassword')

        const youtubeAccount = await youtubeApi.findAccount(user.id)
        if (youtubeAccount) await youtubeApi.disconnect(youtubeAccount)

        await user.delete()

        await destroyUserSessions(user.id)
        await auth.use('web').logout()

        return response.status(200).json({
            message: "User deleted successfully"
        })
    }

    /**
     * Modifie le nom d'utilisateur et l'email de l'utilisateur authentifié
     * Changer d'email demande le mot de passe, car il sert à se connecter
     * @param {HttpContext} context - Contexte HTTP contenant request, response et auth
     * @returns {Promise<void>} JSON avec les nouvelles données de l'utilisateur
     * @throws {ValidationException} Si les données ou le mot de passe sont invalides
     */
    async updateUserData({ request, response, auth }: HttpContext) {
        const user = auth.user!
        const { username, email } = await request.validateUsing(profileValidator, {
            meta: { userId: user.id }
        })

        if (email !== user.email) {
            const { currentPassword } = await request.validateUsing(currentPasswordValidator)
            await user.validatePassword(currentPassword, 'currentPassword')
        }

        await user.merge({ username, email }).save()

        return response.status(200).json({
            id: user.id,
            username: user.username,
            email: user.email
        })
    }

    /**
     * Change le mot de passe de l'utilisateur authentifié
     * Déconnecte ses autres appareils et garde la session en cours
     * @param {HttpContext} context - Contexte HTTP contenant request, response, auth et session
     * @returns {Promise<void>} JSON avec message de confirmation
     * @throws {ValidationException} Si un des mots de passe est invalide
     */
    async updatePassword({ request, response, auth, session }: HttpContext) {
        const user = auth.user!
        const { currentPassword, newPassword } = await request.validateUsing(passwordValidator)
        await user.validatePassword(currentPassword, 'currentPassword')

        await user.merge({ password: newPassword }).save()
        await destroyUserSessions(user.id, session.sessionId)

        return response.status(200).json({
            message: "Password updated successfully"
        })
    }

    /**
     * Récupère les données de l'utilisateur actuellement authentifié
     * @param {HttpContext} context - Contexte HTTP contenant response et auth
     * @returns {Promise<void>} JSON avec id, username et email de l'utilisateur
     */
    async userData({ response, auth}: HttpContext) {
        const user = auth.user!

        return response.status(200).json({
            id: user.id,
            username: user.username,
            email: user.email
        })
    }
}