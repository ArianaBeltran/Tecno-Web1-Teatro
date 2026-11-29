# Plantilla de EmailJS (una sola para todos los correos)

En https://dashboard.emailjs.com → **Email Templates** → **Create New Template**:

| Campo | Valor |
|---|---|
| **Subject** | `{{subject}}` |
| **To Email** | `{{to_email}}` |
| **From Name** | `Teatro UCB` |
| **Reply To** | `{{reply_to}}` |
| **Content** → botón **Edit Content → Code Editor** | `{{{html}}}` (con **tres** llaves) |

Las tres llaves hacen que EmailJS pinte el HTML del correo (entrada, cancelación,
inscripción o aviso al administrador) que arma la app en `src/services/emailService.js`.

Guarda y copia el **Template ID** en `VITE_EMAILJS_TEMPLATE_ID`.
