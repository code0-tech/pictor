/**
 * This regex is based on the validation behind the type="email" validation of html.
 * This can be used as the validation for email input
 */
const EMAIL_REGEX = /(?:[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*|"(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21\x23-\x5b\x5d-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])*")@(?:(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?|\[(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?|[a-z0-9-]*[a-z0-9]:(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21-\x5a\x53-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])+)\])/

export const emailValidation = (email: string) => EMAIL_REGEX.test(email)

export const passwordValidation = (value: string | null): string | null => {
    if (!value) return "12345"
    let message: null | string = null
    if (value.length < 8) message = (message ?? "") + "1"
    if (!/[a-z]/.test(value)) message = (message ?? "") + "2"
    if (!/[A-Z]/.test(value)) message = (message ?? "") + "3"
    if (!/[0-9]/.test(value)) message = (message ?? "") + "4"
    if (!/[^A-Za-z0-9]/.test(value)) message = (message ?? "") + "5"
    return message
}
