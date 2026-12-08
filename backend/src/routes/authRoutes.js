const { Router } = require('express')

const ctrl = require('../controllers/authController')
const validate = require('../middleware/validate')
const { protect, protectPendingDeletion } = require('../middleware/authMiddleware')
const { authLimiter } = require('../middleware/rateLimiter')
const { verifyCaptcha } = require('../middleware/verifyCaptcha')
const {
  changePasswordRules,
  deleteAccountRules,
  emailChangeRules,
  emailChangeVerifyRules,
  registerRules,
  verifyRules,
  resendRules,
  loginRules,
  googleRules,
  forgotRules,
  resetRules,
} = require('../middleware/validation/authValidation')

const router = Router()

router.post('/register', authLimiter, registerRules, validate, verifyCaptcha, ctrl.register)
router.post('/verify-email', authLimiter, verifyRules, validate, ctrl.verifyEmail)
router.post('/resend-code', authLimiter, resendRules, validate, verifyCaptcha, ctrl.resendCode)
router.post('/login', authLimiter, loginRules, validate, verifyCaptcha, ctrl.login)
router.post('/google', authLimiter, googleRules, validate, ctrl.googleLogin)
router.post(
  '/forgot-password',
  authLimiter,
  forgotRules,
  validate,
  verifyCaptcha,
  ctrl.forgotPassword
)
router.post('/reset-password', authLimiter, resetRules, validate, ctrl.resetPassword)
router.post('/refresh', ctrl.refresh)
router.post('/logout', ctrl.logout)
router.get('/me', protectPendingDeletion, ctrl.me)
router.patch('/password', authLimiter, protect, changePasswordRules, validate, ctrl.changePassword)
router.post('/email', authLimiter, protect, emailChangeRules, validate, ctrl.requestEmailChange)
router.post(
  '/email/verify',
  authLimiter,
  protect,
  emailChangeVerifyRules,
  validate,
  ctrl.confirmEmailChange
)
router.post(
  '/account/deletion',
  authLimiter,
  protect,
  deleteAccountRules,
  validate,
  ctrl.requestDeletion
)
router.delete('/account/deletion', protectPendingDeletion, ctrl.cancelDeletion)

module.exports = router
